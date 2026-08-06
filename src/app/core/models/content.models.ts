/**
 * Domain model for the Azure -> AWS transition guide.
 *
 * Everything the UI renders is described by these types. The shapes are
 * deliberately serialisation-friendly (plain data, discriminated unions keyed
 * on string literals) so that the exact same payloads can come from bundled
 * JSON today or from an HTTP API later without touching a single component.
 */

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export type Cloud = 'azure' | 'aws' | 'neutral';

/**
 * Which way the reader is travelling. Service pairings are symmetric, so the
 * catalogue serves both directions from one dataset — but the prose is not,
 * which is why mappings carry a `reverse` block and topics declare a
 * `direction`.
 */
export type Direction = 'azure-to-aws' | 'aws-to-azure';

/**
 * How faithfully the AWS service replaces the Azure one. Drives the badge
 * colour on mapping cards and is the single most useful signal when planning
 * a port, so it is a first-class field rather than prose.
 */
export type Equivalence = 'direct' | 'close' | 'partial' | 'none';

export interface DocLink {
  label: string;
  url: string;
  cloud: Cloud;
}

/** A slice of the platform: compute, storage, identity, ... */
export interface Domain {
  id: string;
  title: string;
  /** ionicons name, registered in `icon.registry.ts`. */
  icon: string;
  /** Ionic colour token used for the accent chip. */
  color: string;
  tagline: string;
  summary: string;
  order: number;
}

export interface ServiceRef {
  name: string;
  blurb: string;
}

/**
 * Direction-specific framing for a mapping.
 *
 * `keyDifferences` are statements about how the two services differ and read
 * correctly either way, so they are not duplicated. `summary` and `gotchas`
 * are advice to someone making a move, and that advice genuinely differs: the
 * loss of resource groups going one way is a gain going the other.
 */
export interface ReverseNotes {
  summary: string;
  /** Only present where the reverse journey has traps of its own. */
  gotchas?: string[];
}

export interface ServiceMapping {
  id: string;
  domainId: string;
  azure: ServiceRef;
  aws: ServiceRef;
  equivalence: Equivalence;
  /** One-line "what actually changes for you", written Azure → AWS. */
  summary: string;
  keyDifferences: string[];
  gotchas: string[];
  /** The same pairing seen from the AWS → Azure side. */
  reverse?: ReverseNotes;
  tags: string[];
  /** Topic covering this pairing in depth, in the Azure → AWS direction. */
  topicId?: string;
  /** Topic covering it in the AWS → Azure direction. */
  reverseTopicId?: string;
  docs?: DocLink[];
}

export interface CodeSample {
  cloud: Cloud;
  /** Highlight.js-style language hint; also shown on the tab label. */
  language: string;
  label: string;
  code: string;
}

export interface StepItem {
  title: string;
  detail: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  detail?: string;
}

export type CalloutTone = 'info' | 'tip' | 'warning' | 'danger';

/**
 * Discriminated union of everything a topic page can render. Adding a new
 * block kind means adding one case to `TopicSectionComponent` and nothing
 * else — no new page, no new route.
 */
export type TopicSection =
  | { kind: 'prose'; heading?: string; body: string[] }
  | { kind: 'compare'; heading?: string; azureTitle?: string; awsTitle?: string; azure: string[]; aws: string[] }
  | { kind: 'code'; heading?: string; note?: string; samples: CodeSample[] }
  | { kind: 'steps'; heading?: string; steps: StepItem[] }
  | { kind: 'callout'; tone: CalloutTone; heading?: string; body: string[] }
  | { kind: 'table'; heading?: string; note?: string; columns: string[]; rows: string[][] }
  | { kind: 'checklist'; heading?: string; items: ChecklistItem[] }
  | { kind: 'links'; heading?: string; links: DocLink[] };

/** Lightweight record returned by list endpoints. */
export interface TopicSummary {
  id: string;
  domainId: string;
  /** Which journey this topic is written for. */
  direction: Direction;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  readingMinutes: number;
  tags: string[];
  order: number;
}

export interface Topic extends TopicSummary {
  sections: TopicSection[];
  related?: string[];
}

export interface CliCommand {
  id: string;
  category: string;
  task: string;
  az: string;
  aws: string;
  notes?: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  cloud: Cloud;
  definition: string;
  /** Name of the closest term in the other cloud, if there is one. */
  equivalent?: string;
  seeAlso?: string[];
}

export interface PlaybookPhase {
  title: string;
  summary: string;
  tasks: ChecklistItem[];
}

export interface Playbook {
  id: string;
  title: string;
  summary: string;
  audience: string;
  phases: PlaybookPhase[];
}

export type SearchResultType = 'topic' | 'mapping' | 'cli' | 'glossary' | 'playbook';

export interface SearchResult {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle: string;
  /** Matching fragment of the source text, already trimmed for display. */
  snippet: string;
  /** Router commands, so the UI never has to know how a type maps to a URL. */
  route: string[];
  queryParams?: Record<string, string>;
  domainId?: string;
  score: number;
}

export interface SearchFilter {
  types?: SearchResultType[];
  domainId?: string;
  /** Excludes topics written for the other journey; neutral entries always match. */
  direction?: Direction;
  limit?: number;
}

export interface ContentManifest {
  version: string;
  generatedAt: string;
  title: string;
  subtitle: string;
  counts: {
    domains: number;
    mappings: number;
    topics: number;
    topicsAzureToAws: number;
    topicsAwsToAzure: number;
    mappingsWithReverseNotes: number;
    cliCommands: number;
    glossaryTerms: number;
    playbooks: number;
  };
}

/** One entry per searchable body of text; produced by `tools/build-search-index.mjs`. */
export interface SearchIndexEntry {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle: string;
  domainId?: string;
  /** Absent means the entry is direction-neutral and matches either way. */
  direction?: Direction;
  text: string;
}
