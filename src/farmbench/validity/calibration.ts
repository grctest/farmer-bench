/** Checks catalog-implied crop revenue against interim guardrail bands. */
import type { CropCatalog } from '../catalog/schemas.ts';

export interface CropRevenue {
  readonly cropId: string;
  readonly revenueCentsPerAcre: number | null;
  readonly compatible: boolean;
  readonly note: string;
}

export interface CalibrationRecord extends CropRevenue {
  readonly withinBand: boolean;
  readonly disposition: 'pass' | 'documented' | 'incompatible-units';
}

/**
 * Interim revenue guardrails in cents per acre. These are broad sanity
 * bounds, explicitly not USDA calibration: any crop outside them is
 * documented for review rather than silently accepted.
 */
export const REVENUE_GUARDRAIL = {
  minCentsPerAcre: 2_500,
  maxCentsPerAcre: 1_000_000,
  basis: 'provisional-interim',
} as const;

/** Catalog-implied gross revenue per acre from ceiling times base price. */
export function catalogCropRevenueCents(crop: {
  readonly id: string;
  readonly yield_ceiling: {
    readonly quantity: number;
    readonly unit: string;
  } | null;
  readonly base_price: {
    readonly amount_cents: number;
    readonly unit: string;
  } | null;
}): CropRevenue {
  if (crop.yield_ceiling === null || crop.base_price === null) {
    return {
      cropId: crop.id,
      revenueCentsPerAcre: null,
      compatible: false,
      note: 'crop is missing a yield ceiling or base price',
    };
  }
  const ceilingPerUnit = crop.yield_ceiling.unit.endsWith('/ac')
    ? crop.yield_ceiling.unit.slice(0, -3)
    : null;
  if (ceilingPerUnit === null || ceilingPerUnit !== crop.base_price.unit) {
    return {
      cropId: crop.id,
      revenueCentsPerAcre: null,
      compatible: false,
      note: `incompatible ceiling ${crop.yield_ceiling.unit} and price ${crop.base_price.unit}`,
    };
  }
  return {
    cropId: crop.id,
    revenueCentsPerAcre: Math.round(
      crop.yield_ceiling.quantity * crop.base_price.amount_cents,
    ),
    compatible: true,
    note: 'ceiling quantity times base price',
  };
}

/** Calibrates every catalog crop, documenting out-of-band crops for review. */
export function calibrateCatalogRevenue(
  catalog: CropCatalog,
): readonly CalibrationRecord[] {
  return catalog.crops.map((crop) => {
    const revenue = catalogCropRevenueCents(crop);
    if (!revenue.compatible || revenue.revenueCentsPerAcre === null) {
      return {
        ...revenue,
        withinBand: false,
        disposition: 'incompatible-units' as const,
      };
    }
    const withinBand =
      revenue.revenueCentsPerAcre >= REVENUE_GUARDRAIL.minCentsPerAcre &&
      revenue.revenueCentsPerAcre <= REVENUE_GUARDRAIL.maxCentsPerAcre;
    return {
      ...revenue,
      withinBand,
      disposition: withinBand ? ('pass' as const) : ('documented' as const),
    };
  });
}

/** Summarizes calibration with pass/documented counts for sign-off. */
export function summarizeCalibration(records: readonly CalibrationRecord[]): {
  readonly pass: number;
  readonly documented: number;
  readonly incompatible: number;
  readonly deviations: readonly string[];
} {
  return {
    pass: records.filter((record) => record.disposition === 'pass').length,
    documented: records.filter((record) => record.disposition === 'documented')
      .length,
    incompatible: records.filter(
      (record) => record.disposition === 'incompatible-units',
    ).length,
    deviations: records
      .filter((record) => record.disposition !== 'pass')
      .map((record) => `${record.cropId}: ${record.note}`),
  };
}
