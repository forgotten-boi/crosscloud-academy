import {
  Cloud,
  CodeSample,
  Direction,
  DocLink,
  Equivalence,
  ServiceMapping,
  ServiceRef,
} from '../core/models/content.models';

/**
 * A mapping as the reader should see it for their chosen journey: source
 * service first, target second, with the framing written for that direction.
 *
 * Doing this once here means no component contains an `if (direction === …)`
 * around which cloud goes on the left.
 */
export interface OrientedMapping {
  id: string;
  domainId: string;
  equivalence: Equivalence;
  from: ServiceRef;
  to: ServiceRef;
  fromCloud: Cloud;
  toCloud: Cloud;
  summary: string;
  keyDifferences: string[];
  gotchas: string[];
  tags: string[];
  topicId?: string;
  docs?: DocLink[];
  /** True when the reverse framing was authored rather than reused. */
  hasReverseNotes: boolean;
}

export function orient(mapping: ServiceMapping, direction: Direction): OrientedMapping {
  const reversed = direction === 'aws-to-azure';

  return {
    id: mapping.id,
    domainId: mapping.domainId,
    equivalence: mapping.equivalence,
    from: reversed ? mapping.aws : mapping.azure,
    to: reversed ? mapping.azure : mapping.aws,
    fromCloud: reversed ? 'aws' : 'azure',
    toCloud: reversed ? 'azure' : 'aws',
    summary: reversed ? (mapping.reverse?.summary ?? mapping.summary) : mapping.summary,
    // Differences are statements about how the two services differ; they hold
    // whichever side you start from, so they are not duplicated in the data.
    keyDifferences: mapping.keyDifferences,
    gotchas: reversed ? (mapping.reverse?.gotchas ?? mapping.gotchas) : mapping.gotchas,
    tags: mapping.tags,
    topicId: reversed ? mapping.reverseTopicId : mapping.topicId,
    docs: mapping.docs,
    hasReverseNotes: reversed ? mapping.reverse !== undefined : true,
  };
}

/** The name a reader searches by is the one they already know: the source. */
export function sourceName(mapping: ServiceMapping, direction: Direction): string {
  return direction === 'aws-to-azure' ? mapping.aws.name : mapping.azure.name;
}

/**
 * Puts the reader's own cloud first in a set of code samples, so the familiar
 * one is the default tab.
 */
export function orderSamples(samples: CodeSample[], direction: Direction): CodeSample[] {
  const source: Cloud = direction === 'aws-to-azure' ? 'aws' : 'azure';
  const rank = (sample: CodeSample) =>
    sample.cloud === source ? 0 : sample.cloud === 'neutral' ? 2 : 1;

  // Stable sort keeps the authored order within each cloud.
  return [...samples].sort((a, b) => rank(a) - rank(b));
}
