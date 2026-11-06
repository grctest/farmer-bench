/** Derives crop revenue indicators and reports catalog values needing stronger provenance. */
import type { CropDefinition } from './schemas.ts';

const PROVENANCE_FIELDS = [
  'calendar',
  'gdd',
  'seeding',
  'fs25_seed_rate',
  'yield',
  'economics',
  'nitrogen',
] as const;

export type CropProvenanceField = (typeof PROVENANCE_FIELDS)[number];

/** A catalog value still tagged as an estimate or carrying low confidence. */
export interface CropProvenanceGap {
  readonly field: CropProvenanceField;
  readonly source: string;
  readonly confidence: string;
}

/** Returns the gross revenue per acre implied by the catalog yield and base price. */
export function grossRevenueCentsPerAcre(crop: CropDefinition): number | null {
  const yieldCeiling = crop.yield_ceiling;
  const basePrice = crop.base_price;
  if (yieldCeiling === null || basePrice === null) {
    return null;
  }

  if (basePrice.unit === 'acre') {
    return basePrice.amount_cents;
  }

  const yieldUnit = yieldCeiling.unit.split('/')[0];
  if (yieldUnit !== basePrice.unit) {
    return null;
  }

  return Math.round(yieldCeiling.quantity * basePrice.amount_cents);
}

/** Lists catalog provenance rows that still need sourced values. */
export function provenanceGaps(crop: CropDefinition): CropProvenanceGap[] {
  const gaps: CropProvenanceGap[] = [];
  for (const field of PROVENANCE_FIELDS) {
    const entry = crop.provenance[field];
    if (entry.source === 'estimate' || entry.confidence === 'low') {
      gaps.push({
        field,
        source: entry.source,
        confidence: entry.confidence,
      });
    }
  }
  return gaps;
}
