/** Converts catalog fertilizer rates into soil nutrient applications. */
import { poundsPerAcreToKilogramsPerHectare } from '../core/units.ts';
import type { NutrientApplication } from './soil.ts';
import { k2oKgHaToElementalKKgHa, p2o5KgHaToElementalPKgHa } from './soil.ts';

const FERTILIZER_PRODUCTS = {
  'fertilizer-n': 'nitrogen',
  'fertilizer-p2o5': 'phosphorus',
  'fertilizer-k2o': 'potassium',
} as const;

/** Named fertilizer product id variant used across fertilizer. */
export type FertilizerProductId = keyof typeof FERTILIZER_PRODUCTS;

// @lat: [[crops#Crops and soil#Nutrients and fertilizer]]
/** Narrows a product ID to one of the catalogued nutrient-basis fertilizers. */
export function isFertilizerProductId(
  productId: string,
): productId is FertilizerProductId {
  return Object.hasOwn(FERTILIZER_PRODUCTS, productId);
}

/** Identifies fertilizer products whose catalogued nutrient basis is nitrogen. */
export function isNitrogenFertilizerProductId(productId: string): boolean {
  return (
    isFertilizerProductId(productId) &&
    FERTILIZER_PRODUCTS[productId] === 'nitrogen'
  );
}

export function nitrogenRetentionForApplication(input: {
  readonly persistedRetentionFactor?: number;
  readonly splitNitrogenEfficacyFactor?: number;
  readonly ureaIncorporationEfficacyFactor?: number;
}): number {
  const persisted = input.persistedRetentionFactor;
  if (
    persisted !== undefined &&
    Number.isFinite(persisted) &&
    persisted >= 0 &&
    persisted <= 1
  ) {
    return persisted;
  }
  const split = input.splitNitrogenEfficacyFactor ?? 1;
  const incorporation = input.ureaIncorporationEfficacyFactor ?? 1;
  for (const value of [split, incorporation]) {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new RangeError('nitrogen efficacy factors must be within [0, 1]');
    }
  }
  return Math.max(0, Math.min(1, split * incorporation));
}

/** Converts a nutrient-basis rate into a field-average soil application. */
export function fertilizerNutrientApplication(
  productId: FertilizerProductId,
  rateLbPerAcre: number,
  treatedAreaFraction = 1,
  nitrogenRetentionFactor = 1,
): NutrientApplication {
  if (!Number.isFinite(rateLbPerAcre) || rateLbPerAcre <= 0) {
    throw new RangeError('fertilizer rate must be finite and positive');
  }
  if (
    !Number.isFinite(treatedAreaFraction) ||
    treatedAreaFraction <= 0 ||
    treatedAreaFraction > 1
  ) {
    throw new RangeError('treated area fraction must be in (0, 1]');
  }
  if (
    !Number.isFinite(nitrogenRetentionFactor) ||
    nitrogenRetentionFactor < 0 ||
    nitrogenRetentionFactor > 1
  ) {
    throw new RangeError('nitrogen retention factor must be in [0, 1]');
  }

  const rateKgHa = poundsPerAcreToKilogramsPerHectare(
    rateLbPerAcre * treatedAreaFraction,
  );
  switch (FERTILIZER_PRODUCTS[productId]) {
    case 'nitrogen':
      return { nitrogenKgHa: rateKgHa * nitrogenRetentionFactor };
    case 'phosphorus':
      return { phosphorusKgHa: p2o5KgHaToElementalPKgHa(rateKgHa) };
    case 'potassium':
      return { potassiumKgHa: k2oKgHaToElementalKKgHa(rateKgHa) };
  }
}
