#!/usr/bin/env node
/**
 * Generates `search-index.json` and `manifest.json` from the authored content.
 *
 * Search needs full text from inside topic bodies, which the list endpoints
 * deliberately do not carry. Rather than shipping every topic to the client on
 * first search, this flattens the corpus once at build time into one file the
 * repository can fetch and filter. A server-backed implementation replaces it
 * with a query endpoint and nothing else changes.
 *
 * Run with `npm run content:index` (it is also wired into prebuild).
 */

import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const CONTENT = join(here, '..', 'src', 'assets', 'content');

const readJson = async (name) => JSON.parse(await readFile(join(CONTENT, name), 'utf8'));

/** Pulls every string out of a topic's section blocks, whatever their shape. */
function textFromSections(sections) {
  const parts = [];

  for (const section of sections ?? []) {
    if (section.heading) parts.push(section.heading);
    if (section.note) parts.push(section.note);

    switch (section.kind) {
      case 'prose':
      case 'callout':
        parts.push(...section.body);
        break;
      case 'compare':
        parts.push(...section.azure, ...section.aws);
        break;
      case 'code':
        // Code is indexed too: searching for an API name should find the
        // sample that uses it, not only the prose that describes it.
        for (const sample of section.samples) parts.push(sample.label, sample.code);
        break;
      case 'steps':
        for (const step of section.steps) parts.push(step.title, step.detail);
        break;
      case 'table':
        parts.push(...section.columns, ...section.rows.flat());
        break;
      case 'checklist':
        for (const item of section.items) parts.push(item.text, item.detail ?? '');
        break;
      case 'links':
        for (const link of section.links) parts.push(link.label);
        break;
    }
  }

  return parts.filter(Boolean).join(' ');
}

const collapse = (value) => value.replace(/\s+/g, ' ').trim();

async function main() {
  const [domains, mappings, topicsIndex, cli, glossary, playbooks] = await Promise.all([
    readJson('domains.json'),
    readJson('mappings.json'),
    readJson('topics-index.json'),
    readJson('cli.json'),
    readJson('glossary.json'),
    readJson('playbooks.json'),
  ]);

  const entries = [];

  const topicFiles = (await readdir(join(CONTENT, 'topics'))).filter((f) => f.endsWith('.json'));
  const topics = await Promise.all(
    topicFiles.map((file) => readJson(join('topics', file))),
  );

  // Fail loudly on a dangling reference rather than shipping a broken link.
  const topicIds = new Set(topics.map((t) => t.id));
  const indexIds = new Set(topicsIndex.map((t) => t.id));
  const problems = [];

  for (const id of indexIds) {
    if (!topicIds.has(id)) problems.push(`topics-index lists "${id}" but topics/${id}.json is missing`);
  }
  for (const id of topicIds) {
    if (!indexIds.has(id)) problems.push(`topics/${id}.json exists but is not in topics-index.json`);
  }
  const DIRECTIONS = ['azure-to-aws', 'aws-to-azure'];

  for (const mapping of mappings) {
    if (mapping.topicId && !topicIds.has(mapping.topicId)) {
      problems.push(`mapping "${mapping.id}" points at unknown topic "${mapping.topicId}"`);
    }
    if (mapping.reverseTopicId && !topicIds.has(mapping.reverseTopicId)) {
      problems.push(
        `mapping "${mapping.id}" points at unknown reverse topic "${mapping.reverseTopicId}"`,
      );
    }
  }

  // A topic without a direction would silently vanish from both journeys.
  for (const topic of [...topics, ...topicsIndex]) {
    if (!DIRECTIONS.includes(topic.direction)) {
      problems.push(`"${topic.id}" has no valid direction (got ${JSON.stringify(topic.direction)})`);
    }
  }

  // The index summary and the topic file must agree, or lists and detail pages
  // disagree about which journey a topic belongs to.
  const indexById = new Map(topicsIndex.map((topic) => [topic.id, topic]));
  for (const topic of topics) {
    const summary = indexById.get(topic.id);
    if (summary && summary.direction !== topic.direction) {
      problems.push(
        `"${topic.id}" direction differs between topics-index (${summary.direction}) and the topic file (${topic.direction})`,
      );
    }
  }
  for (const topic of topics) {
    for (const related of topic.related ?? []) {
      if (!topicIds.has(related)) {
        problems.push(`topic "${topic.id}" relates to unknown topic "${related}"`);
      }
    }
  }
  const domainIds = new Set(domains.map((d) => d.id));
  for (const item of [...mappings, ...topicsIndex]) {
    if (!domainIds.has(item.domainId)) {
      problems.push(`"${item.id}" references unknown domain "${item.domainId}"`);
    }
  }

  if (problems.length) {
    console.error('Content validation failed:');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }

  for (const topic of topics) {
    entries.push({
      id: topic.id,
      type: 'topic',
      title: topic.title,
      subtitle: topic.subtitle,
      domainId: topic.domainId,
      // Only topics carry a direction; everything else matches both journeys.
      direction: topic.direction,
      text: collapse([topic.tags.join(' '), textFromSections(topic.sections)].join(' ')),
    });
  }

  for (const mapping of mappings) {
    entries.push({
      id: mapping.id,
      type: 'mapping',
      title: `${mapping.azure.name} ↔ ${mapping.aws.name}`,
      subtitle: mapping.summary,
      domainId: mapping.domainId,
      text: collapse(
        [
          mapping.azure.name,
          mapping.azure.blurb,
          mapping.aws.name,
          mapping.aws.blurb,
          mapping.summary,
          mapping.reverse?.summary ?? '',
          ...mapping.keyDifferences,
          ...mapping.gotchas,
          ...(mapping.reverse?.gotchas ?? []),
          ...mapping.tags,
        ].join(' '),
      ),
    });
  }

  for (const command of cli) {
    entries.push({
      id: command.id,
      type: 'cli',
      title: command.task,
      subtitle: command.category,
      text: collapse([command.az, command.aws, command.notes ?? ''].join(' ')),
    });
  }

  for (const term of glossary) {
    entries.push({
      id: term.id,
      type: 'glossary',
      title: term.term,
      subtitle: term.equivalent ? `≈ ${term.equivalent}` : term.cloud.toUpperCase(),
      text: collapse([term.definition, term.equivalent ?? ''].join(' ')),
    });
  }

  for (const playbook of playbooks) {
    const tasks = playbook.phases.flatMap((phase) => [
      phase.title,
      phase.summary,
      ...phase.tasks.flatMap((task) => [task.text, task.detail ?? '']),
    ]);
    entries.push({
      id: playbook.id,
      type: 'playbook',
      title: playbook.title,
      subtitle: playbook.summary,
      text: collapse([playbook.audience, ...tasks].join(' ')),
    });
  }

  const manifest = {
    version: '2.0.0',
    generatedAt: new Date().toISOString(),
    title: 'Azure ↔ AWS',
    subtitle: 'A transition guide for developers, both ways',
    counts: {
      domains: domains.length,
      mappings: mappings.length,
      topics: topics.length,
      topicsAzureToAws: topics.filter((t) => t.direction === 'azure-to-aws').length,
      topicsAwsToAzure: topics.filter((t) => t.direction === 'aws-to-azure').length,
      mappingsWithReverseNotes: mappings.filter((m) => m.reverse).length,
      cliCommands: cli.length,
      glossaryTerms: glossary.length,
      playbooks: playbooks.length,
    },
  };

  await writeFile(join(CONTENT, 'search-index.json'), JSON.stringify(entries), 'utf8');
  await writeFile(join(CONTENT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

  const bytes = JSON.stringify(entries).length;
  console.log(
    `Indexed ${entries.length} entries (${(bytes / 1024).toFixed(0)} kB) — ` +
      `${manifest.counts.topics} topics, ${manifest.counts.mappings} mappings, ` +
      `${manifest.counts.cliCommands} CLI commands, ${manifest.counts.glossaryTerms} terms, ` +
      `${manifest.counts.playbooks} playbooks.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
