import { Equivalence } from '../core/models/content.models';

/**
 * Labels for how faithfully an AWS service replaces the Azure one. Kept
 * central because the same wording appears on cards, detail pages and filters,
 * and inconsistency there would undermine the signal.
 */
export const EQUIVALENCE_LABEL: Record<Equivalence, string> = {
  direct: 'Direct',
  close: 'Close',
  partial: 'Partial',
  none: 'No equivalent',
};

export const EQUIVALENCE_HINT: Record<Equivalence, string> = {
  direct: 'Same concept, minimal rework',
  close: 'Same job, some differences to learn',
  partial: 'Rebuild from more than one service, or accept a gap',
  none: 'Nothing comparable — plan a redesign',
};

export const EQUIVALENCE_ORDER: Equivalence[] = ['direct', 'close', 'partial', 'none'];
