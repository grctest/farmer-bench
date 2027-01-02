/** Variable-rate prescriptions and management zones (split from soil.ts). */

import { compareCodeUnits } from '../core/canonical.ts';
import type { ZoneState } from './state/realism-contracts.ts';
import type {
  FieldState,
  ManagementPrescriptionState,
  ManagementZoneState,
} from './state/types.ts';
/** Weighted prescription rate per acre for one product across zones. */
export function prescriptionRatePerAcre(input: {
  readonly prescriptions:
    | readonly {
        readonly productId: string;
        readonly ratePerAcre: number;
        readonly zoneId: string;
        readonly status: string;
      }[]
    | undefined;
  readonly zones:
    | readonly { readonly id: string; readonly acres: number }[]
    | undefined;
  readonly productId: string;
}): number | null {
  const lines = (input.prescriptions ?? []).filter(
    (line) => line.productId === input.productId && line.status !== 'failed',
  );
  if (lines.length === 0) return null;
  const zones = input.zones ?? [];
  if (zones.length === 0) {
    return (
      lines.reduce((sum, line) => sum + line.ratePerAcre, 0) / lines.length
    );
  }
  let weighted = 0;
  let acres = 0;
  for (const zone of zones) {
    const line = lines.find((candidate) => candidate.zoneId === zone.id);
    if (line === undefined) continue;
    weighted += line.ratePerAcre * zone.acres;
    acres += zone.acres;
  }
  return acres <= 0 ? null : weighted / acres;
}

/** One geo-referenced soil sample used to build management zones. */
export interface SoilSample {
  readonly id?: string;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly organicMatterPct?: number;
  readonly xM?: number;
  readonly yM?: number;
}

/** A contiguous management zone with averaged soil-test values. */
export interface ManagementZone {
  readonly id: string;
  readonly acres: number;
  readonly sampleCount: number;
  readonly phosphorusKgHa: number;
  readonly potassiumKgHa: number;
  readonly ph: number;
  readonly organicMatterPct: number;
}

// @lat: [[precision-agronomy#Precision agronomy#Variable rate]]
/**
 * Builds 1..maxZones management zones by sorting samples on phosphorus and
 * splitting them into equal-acre quantile groups. Zones are deterministic for
 * a given sample set, so prescriptions replay exactly.
 */
export function buildManagementZones(input: {
  readonly acres: number;
  readonly samples: readonly SoilSample[];
  readonly maxZones?: number;
}): readonly ManagementZone[] {
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('zone acres must be finite and positive');
  }
  if (input.samples.length === 0) {
    throw new RangeError('at least one soil sample is required');
  }
  for (const sample of input.samples) {
    for (const [label, value] of [
      ['phosphorus', sample.phosphorusKgHa],
      ['potassium', sample.potassiumKgHa],
      ['pH', sample.ph],
      ['organic matter', sample.organicMatterPct ?? 3],
    ] as const) {
      if (!Number.isFinite(value) || value < 0) {
        throw new RangeError(`sample ${label} must be finite and non-negative`);
      }
    }
  }
  const requested = Math.max(1, Math.min(6, input.maxZones ?? 3));
  const zoneCount = Math.max(1, Math.min(requested, input.samples.length));
  const sorted = [...input.samples].sort(
    (left, right) =>
      left.phosphorusKgHa - right.phosphorusKgHa ||
      left.potassiumKgHa - right.potassiumKgHa ||
      compareCodeUnits(left.id ?? '', right.id ?? ''),
  );
  const zones: ManagementZone[] = [];
  for (let zoneIndex = 0; zoneIndex < zoneCount; zoneIndex += 1) {
    const start = Math.floor((zoneIndex * sorted.length) / zoneCount);
    const end = Math.floor(((zoneIndex + 1) * sorted.length) / zoneCount);
    const group = sorted.slice(start, Math.max(start + 1, end));
    const mean = (pick: (sample: SoilSample) => number) =>
      group.reduce((sum, sample) => sum + pick(sample), 0) / group.length;
    zones.push({
      id: `Z${zoneIndex + 1}`,
      acres: Math.round((input.acres / zoneCount) * 1000) / 1000,
      sampleCount: group.length,
      phosphorusKgHa:
        Math.round(mean((sample) => sample.phosphorusKgHa) * 100) / 100,
      potassiumKgHa:
        Math.round(mean((sample) => sample.potassiumKgHa) * 100) / 100,
      ph: Math.round(mean((sample) => sample.ph) * 100) / 100,
      organicMatterPct:
        Math.round(mean((sample) => sample.organicMatterPct ?? 3) * 100) / 100,
    });
  }
  return zones;
}

/** Named prescription nutrient variant used across soil variable rate. */
export type PrescriptionNutrient = 'nitrogen' | 'phosphorus' | 'potassium';
/** Build-to-sufficiency P rate (kg P2O5-equivalent elemental P) by soil test. */
export function phosphorusRecommendationKgHa(soilTestKgHa: number): number {
  if (!Number.isFinite(soilTestKgHa) || soilTestKgHa < 0) {
    throw new RangeError('soil phosphorus must be finite and non-negative');
  }
  if (soilTestKgHa < 12) return 45;
  if (soilTestKgHa < 20) return 28;
  if (soilTestKgHa < 30) return 14;
  if (soilTestKgHa < 45) return 5;
  return 0;
}
/** Build-to-sufficiency K rate (kg K2O-equivalent elemental K) by soil test. */
export function potassiumRecommendationKgHa(soilTestKgHa: number): number {
  if (!Number.isFinite(soilTestKgHa) || soilTestKgHa < 0) {
    throw new RangeError('soil potassium must be finite and non-negative');
  }
  if (soilTestKgHa < 90) return 70;
  if (soilTestKgHa < 130) return 45;
  if (soilTestKgHa < 170) return 20;
  if (soilTestKgHa < 220) return 8;
  return 0;
}
/** Soil pH agricultural lime moves toward; above it lime is wasted. */
export const LIME_NEUTRAL_PH = 6.8;

/**
 * Lime is priced purchased and spread by the US short ton: the catalog `t`
 * unit is 2,000 lb = 907.18474 kg. This is the single conversion authority for
 * the lime handlers, so an order of `n` tons consumes exactly `n` units of
 * `unit: 't'` inventory and `n × 2000` lb.
 */
export const LIME_TON_LB = 2000;
export const LIME_TON_KG = 907.18474;

/** Published accepted band for a caller-supplied lime `targetPh`. */
export const LIME_TARGET_PH_BAND = { min: 4.5, max: 8.5 } as const;
/** Published accepted band for a caller-supplied `bufferPh`. */
export const LIME_BUFFER_PH_BAND = { min: 0, max: 8 } as const;
/** Rate at which the published pH response saturates (shift 1). */
export const LIME_SATURATION_TONS_PER_ACRE = 2;

/**
 * Published lime pH response: pH moves toward `LIME_NEUTRAL_PH` by
 * `min(1, tonsPerAcre / 2)` (full incorporation credit), capped at pH 8.5.
 * This is the single authority shared by `applyLime`, the recommendation
 * curve and the advisory projection. At or above the neutral target the
 * correction shift is zero: lime is wasted and never acidifies the soil.
 */
export function limePhResponse(ph: number, tonsPerAcre: number): number {
  if (!Number.isFinite(ph) || !Number.isFinite(tonsPerAcre)) {
    throw new RangeError('lime pH inputs must be finite');
  }
  if (ph >= LIME_NEUTRAL_PH) return ph;
  const shift = Math.max(
    0,
    Math.min(1, tonsPerAcre / LIME_SATURATION_TONS_PER_ACRE),
  );
  return Math.min(8.5, ph + (LIME_NEUTRAL_PH - ph) * shift);
}

/**
 * Lime needed to reach `targetPh` using the inverse of the published
 * `limePhResponse` curve. The buffer factor (1..2) scales for buffer capacity,
 * so the recommended rate reaches at least the requested target (capped at the
 * neutral ceiling) instead of stopping partway. The result never exceeds the
 * published saturation rate: tonnage beyond it buys no further pH response.
 */
export function limeRecommendationTonsPerAcre(input: {
  readonly ph: number;
  readonly targetPh: number;
  readonly bufferPh?: number;
}): number {
  if (!Number.isFinite(input.ph) || !Number.isFinite(input.targetPh)) {
    throw new RangeError('pH values must be finite');
  }
  if (input.ph >= input.targetPh) return 0;
  const buffer = Math.max(0, Math.min(1, (input.bufferPh ?? 6.8) / 8));
  const ceiling = Math.max(LIME_NEUTRAL_PH, input.ph);
  if (ceiling <= input.ph) return 0;
  const shift = Math.min(
    1,
    Math.max(
      0,
      (Math.min(input.targetPh, ceiling) - input.ph) / (ceiling - input.ph),
    ),
  );
  const rate = Math.min(
    LIME_SATURATION_TONS_PER_ACRE,
    shift * (1 + buffer) * LIME_SATURATION_TONS_PER_ACRE,
  );
  return Math.round(rate * 100) / 100;
}
export interface ZoneLimeRecommendation {
  readonly zoneId: string;
  readonly acres: number;
  readonly tonsPerAcre: number;
  readonly totalTons: number;
  readonly expectedPh: number;
}

export function limeRecommendationsByZone(input: {
  readonly zones: readonly ManagementZone[];
  readonly targetPh: number;
  readonly bufferPh?: number;
}): {
  readonly zones: readonly ZoneLimeRecommendation[];
  readonly totalTons: number;
} {
  const zones = input.zones.map((zone) => {
    const tonsPerAcre = limeRecommendationTonsPerAcre({
      ph: zone.ph,
      targetPh: input.targetPh,
      ...(input.bufferPh === undefined ? {} : { bufferPh: input.bufferPh }),
    });
    return {
      zoneId: zone.id,
      acres: zone.acres,
      tonsPerAcre,
      totalTons: Math.round(tonsPerAcre * zone.acres * 1000) / 1000,
      expectedPh:
        tonsPerAcre > 0
          ? Math.round(limePhResponse(zone.ph, tonsPerAcre) * 100) / 100
          : zone.ph,
    };
  });
  return {
    zones,
    totalTons:
      Math.round(zones.reduce((sum, zone) => sum + zone.totalTons, 0) * 1000) /
      1000,
  };
}

/** A per-zone variable-rate prescription and its total product. */
export interface VariableRatePrescription {
  readonly nutrient: PrescriptionNutrient;
  readonly zones: readonly {
    readonly zoneId: string;
    readonly acres: number;
    readonly rateKgHa: number;
    readonly totalKg: number;
  }[];
  readonly totalKg: number;
  /** Blanket rate that would apply the same total over the field. */
  readonly uniformRateKgHa: number;
}
/** Builds a variable-rate prescription from management-zone test values. */
export function variableRatePrescription(input: {
  readonly zones: readonly ManagementZone[];
  readonly nutrient: PrescriptionNutrient;
}): VariableRatePrescription {
  if (input.zones.length === 0) {
    throw new RangeError('at least one management zone is required');
  }
  const zones = input.zones.map((zone) => {
    const rateKgHa =
      input.nutrient === 'phosphorus'
        ? phosphorusRecommendationKgHa(zone.phosphorusKgHa)
        : input.nutrient === 'potassium'
          ? potassiumRecommendationKgHa(zone.potassiumKgHa)
          : Math.max(0, 160 - zone.organicMatterPct * 15);
    return {
      zoneId: zone.id,
      acres: zone.acres,
      rateKgHa,
      // rateKgHa is kg per hectare; acres / 2.47105 converts acres to
      // hectares before multiplying.
      totalKg: Math.round(((rateKgHa * zone.acres) / 2.47105) * 1000) / 1000,
    };
  });
  const totalKg = zones.reduce((sum, zone) => sum + zone.totalKg, 0);
  const totalAcres = input.zones.reduce((sum, zone) => sum + zone.acres, 0);
  return {
    nutrient: input.nutrient,
    zones,
    totalKg: Math.round(totalKg * 1000) / 1000,
    uniformRateKgHa:
      totalAcres <= 0
        ? 0
        : Math.round(((totalKg * 2.47105) / totalAcres) * 1000) / 1000,
  };
}
/** Controller/calibration faults that make a prescription miss its target. */
export interface VariableRateController {
  /** Calibrated flow error, percent (positive = over-application). */
  readonly flowErrorPct?: number;
  /** Zone that is plugged and receives no product. */
  readonly cloggedZoneId?: string;
  /** Controller ignores the map and applies this blanket rate instead. */
  readonly fallbackRateKgHa?: number;
  /** Response lag means the first zone gets the previous rate. */
  readonly lagZones?: number;
}
/** Structured variable rate application exchanged between soil variable rate callers. */
export interface VariableRateApplication {
  readonly zones: readonly {
    readonly zoneId: string;
    readonly commandedRateKgHa: number;
    readonly appliedRateKgHa: number;
    readonly applicationFactor: number;
  }[];
  readonly totalAppliedKg: number;
  readonly targetKg: number;
  readonly errorPct: number;
  readonly faults: readonly string[];
}
/**
 * Applies controller faults to a prescription. Over-application burns input and
 * can injure the crop; under-application leaves yield on the table, so the
 * same map can be right agronomically and wrong economically.
 */
export function applyVariableRatePrescription(input: {
  readonly prescription: VariableRatePrescription;
  readonly controller?: VariableRateController;
}): VariableRateApplication {
  const controller = input.controller ?? {};
  const faultList: string[] = [];
  const flowFactor =
    1 + Math.max(-0.5, Math.min(0.5, (controller.flowErrorPct ?? 0) / 100));
  if ((controller.flowErrorPct ?? 0) !== 0) {
    faultList.push('flow_calibration_error');
  }
  if (controller.fallbackRateKgHa !== undefined) {
    faultList.push('controller_fallback_map');
  }
  if (controller.cloggedZoneId !== undefined) {
    faultList.push('clogged_zone');
  }
  if ((controller.lagZones ?? 0) > 0) faultList.push('controller_lag');
  const zones = input.prescription.zones.map((zone, index) => {
    const lagged =
      controller.lagZones !== undefined && index < controller.lagZones
        ? input.prescription.zones[Math.max(0, index - 1)]
        : undefined;
    const commandedRateKgHa =
      controller.fallbackRateKgHa ?? lagged?.rateKgHa ?? zone.rateKgHa;
    const clogged = controller.cloggedZoneId === zone.zoneId;
    const appliedRateKgHa = clogged ? 0 : commandedRateKgHa * flowFactor;
    return {
      zoneId: zone.zoneId,
      commandedRateKgHa,
      appliedRateKgHa: Math.round(appliedRateKgHa * 1000) / 1000,
      applicationFactor:
        zone.rateKgHa <= 0
          ? 1
          : Math.round((appliedRateKgHa / zone.rateKgHa) * 1000) / 1000,
    };
  });
  const totalAppliedKg = zones.reduce(
    (sum, zone) =>
      sum +
      (input.prescription.zones.find(
        (candidate) => candidate.zoneId === zone.zoneId,
      )?.acres ?? 0) *
        2.47105 *
        zone.appliedRateKgHa,
    0,
  );
  const targetKg = input.prescription.totalKg;
  return {
    zones,
    totalAppliedKg: Math.round(totalAppliedKg * 1000) / 1000,
    targetKg,
    errorPct:
      targetKg <= 0
        ? 0
        : Math.round(((totalAppliedKg - targetKg) / targetKg) * 1000) / 10,
    faults: faultList,
  };
}

/**
 * VRA persistence (§A): write `buildManagementZones()` output into live
 * `field.zones` (+ `managementZones` mirror for legacy readers) and key
 * `field.prescriptions` to zones. No tick wiring — pure persist helpers.
 */

/** kg/ha → lb/ac conversion used for prescription lines. */
export const KG_HA_TO_LB_AC = 0.892179;

/** kg/ha rate for one zone from a prescription line set. */
export function kgHaToLbAc(kgHa: number): number {
  if (!Number.isFinite(kgHa) || kgHa < 0) {
    throw new RangeError('kg/ha rate must be finite and non-negative');
  }
  return Math.round(kgHa * KG_HA_TO_LB_AC * 1000) / 1000;
}

/** Canonical zone id for a VRA-persisted zone index (`Z-01` style). */
export function vraZoneIdForIndex(index: number): string {
  if (!Number.isSafeInteger(index) || index < 0) {
    throw new RangeError('zone index must be a non-negative safe integer');
  }
  return `Z-${String(index + 1).padStart(2, '0')}`;
}

/**
 * Per-zone `rateKgHa` from a built prescription, keyed by zone id.
 * `variableRatePrescription` already carries per-zone rates; this is the
 * live-state reader form (§A acceptance: VRA returns per-zone rates).
 */
export function prescriptionRatesByZone(
  prescription: VariableRatePrescription,
): Readonly<Record<string, number>> {
  const rates: Record<string, number> = {};
  for (const zone of prescription.zones) {
    rates[zone.zoneId] = zone.rateKgHa;
  }
  return rates;
}

/**
 * Per-zone planned rates for one product from live `field.prescriptions`,
 * keyed by zone id. Returns null when the field carries no planned lines
 * for the product (caller falls back to a manual rate).
 */
export function fieldPrescriptionRatesByZone(
  field: Pick<FieldState, 'prescriptions'>,
  productId: string,
): Readonly<Record<string, number>> | null {
  const lines = (field.prescriptions ?? []).filter(
    (line) => line.productId === productId && line.status !== 'failed',
  );
  if (lines.length === 0) return null;
  const rates: Record<string, number> = {};
  for (const line of lines) {
    rates[line.zoneId] = line.ratePerAcre;
  }
  return rates;
}

/**
 * Converts built management zones to live `ZoneState` entries with stable
 * `Z-01`-style ids. Acres are equal shares corrected so the sum never
 * exceeds the field (remainder is headland). Inline validation mirrors
 * `assertFieldZones` without importing the zones module (cycle-free).
 */
export function managementZonesToFieldZones(input: {
  readonly fieldAcres: number;
  readonly managementZones: readonly ManagementZone[];
  readonly soilClass?: string;
}): ZoneState[] {
  if (!Number.isFinite(input.fieldAcres) || input.fieldAcres <= 0) {
    throw new RangeError('field acres must be finite and positive');
  }
  const count = input.managementZones.length;
  if (count < 1 || count > 6) {
    throw new TypeError('management zones must list 1..6 zones');
  }
  const share = Math.floor((input.fieldAcres / count) * 1000) / 1000;
  const zones: ZoneState[] = input.managementZones.map((mz, index) => {
    const last = index === count - 1;
    const acres = last
      ? Math.round((input.fieldAcres - share * (count - 1)) * 1000) / 1000
      : share;
    if (!Number.isFinite(acres) || acres <= 0) {
      throw new TypeError('management zone acres must be positive');
    }
    const yieldPotentialPct = Math.round(
      Math.max(70, Math.min(120, 75 + mz.phosphorusKgHa * 0.6)),
    );
    return {
      id: vraZoneIdForIndex(index),
      acres,
      ...(input.soilClass === undefined ? {} : { soilClass: input.soilClass }),
      yieldPotentialPct,
    };
  });
  const total = zones.reduce((sum, zone) => sum + zone.acres, 0);
  if (total > input.fieldAcres + 0.01) {
    throw new TypeError('realism zone acres exceed field acres');
  }
  const ids = new Set(zones.map((zone) => zone.id));
  if (ids.size !== zones.length) {
    throw new TypeError('realism zone ids must be unique');
  }
  return zones;
}

/** Built management zones mirrored to the legacy `managementZones` shape. */
export function managementZonesToLegacy(
  managementZones: readonly ManagementZone[],
  soilClass?: string,
): ManagementZoneState[] {
  return managementZones.map((mz, index) => ({
    id: vraZoneIdForIndex(index),
    name: `${vraZoneIdForIndex(index)} (${mz.sampleCount} samples)`,
    acres: mz.acres,
    ...(soilClass === undefined ? {} : { soilClass }),
    yieldPotentialPct: Math.round(
      Math.max(70, Math.min(120, 75 + mz.phosphorusKgHa * 0.6)),
    ),
    sampleCount: mz.sampleCount,
    phosphorusKgHa: mz.phosphorusKgHa,
    potassiumKgHa: mz.potassiumKgHa,
    ph: mz.ph,
    organicMatterPct: mz.organicMatterPct,
  }));
}

/** One nutrient prescription converted to live prescription lines. */
export function prescriptionToFieldLines(
  prescription: VariableRatePrescription,
  productId: string,
  nutrientTag: 'P' | 'K' | 'N',
): ManagementPrescriptionState[] {
  if (productId.length === 0) {
    throw new RangeError('product id must not be empty');
  }
  return prescription.zones.map((zone) => ({
    id: `RX-${nutrientTag}-${zone.zoneId}`,
    zoneId: zone.zoneId,
    productId,
    ratePerAcre: kgHaToLbAc(zone.rateKgHa),
    unit: 'lb/ac',
    status: 'planned' as const,
  }));
}

/** Structured persist variable rate input exchanged between soil variable rate callers. */
export interface PersistVariableRateInput {
  readonly samples: readonly SoilSample[];
  readonly maxZones?: number;
  readonly nutrients?: readonly PrescriptionNutrient[];
  readonly soilClass?: string;
  readonly limeTargetPh?: number;
  readonly limeBufferPh?: number;
}

/** Structured persist variable rate result exchanged between soil variable rate callers. */
export interface PersistVariableRateResult {
  readonly managementZones: readonly ManagementZone[];
  readonly zones: readonly ZoneState[];
  readonly legacyZones: readonly ManagementZoneState[];
  readonly prescriptions: readonly ManagementPrescriptionState[];
  readonly lime?: {
    readonly zones: readonly ZoneLimeRecommendation[];
    readonly totalTons: number;
  };
  readonly variableRate: Readonly<
    Record<
      string,
      {
        readonly prescription: VariableRatePrescription;
        readonly application: VariableRateApplication;
      }
    >
  >;
}

/**
 * Builds management zones from soil samples and converts them to live
 * field truth: `ZoneState[]` (realism) + prescription lines keyed to those
 * zone ids. Returns the pieces; `applyVariableRateToField` writes them.
 */
export function buildVariableRatePersistence(
  fieldAcres: number,
  input: PersistVariableRateInput,
): PersistVariableRateResult {
  const managementZones = buildManagementZones({
    acres: fieldAcres,
    samples: [...input.samples],
    maxZones: input.maxZones ?? 3,
  });
  // Rebalance to Z-01-style ids so prescriptions key to live zones.
  const rebalanced: ManagementZone[] = managementZones.map((mz, index) => ({
    ...mz,
    id: vraZoneIdForIndex(index),
  }));
  const nutrients = input.nutrients ?? ['phosphorus', 'potassium'];
  if (nutrients.length === 0) {
    throw new RangeError('at least one nutrient is required');
  }
  const zones = managementZonesToFieldZones({
    fieldAcres,
    managementZones: rebalanced,
    ...(input.soilClass === undefined ? {} : { soilClass: input.soilClass }),
  });
  const productFor: Record<PrescriptionNutrient, string> = {
    phosphorus: 'fertilizer-p2o5',
    potassium: 'fertilizer-k2o',
    nitrogen: 'fertilizer-n',
  };
  const tagFor: Record<PrescriptionNutrient, 'P' | 'K' | 'N'> = {
    phosphorus: 'P',
    potassium: 'K',
    nitrogen: 'N',
  };
  const prescriptions: ManagementPrescriptionState[] = [];
  const lime =
    input.limeTargetPh === undefined
      ? undefined
      : limeRecommendationsByZone({
          zones: rebalanced,
          targetPh: input.limeTargetPh,
          ...(input.limeBufferPh === undefined
            ? {}
            : { bufferPh: input.limeBufferPh }),
        });
  if (lime !== undefined) {
    for (const line of lime.zones) {
      if (line.tonsPerAcre <= 0) continue;
      prescriptions.push({
        id: `RX-LIME-${line.zoneId}`,
        zoneId: line.zoneId,
        productId: 'lime',
        ratePerAcre: line.tonsPerAcre,
        unit: 't/ac',
        status: 'planned' as const,
      });
    }
  }
  const variableRate: Record<
    string,
    {
      readonly prescription: VariableRatePrescription;
      readonly application: VariableRateApplication;
    }
  > = {};
  for (const nutrient of nutrients) {
    const prescription = variableRatePrescription({
      zones: rebalanced,
      nutrient,
    });
    // Rewrite zone ids to the persisted Z-01 style (same order, same acres).
    const aligned: VariableRatePrescription = {
      ...prescription,
      zones: prescription.zones.map((line, index) => ({
        ...line,
        zoneId: zones[index]?.id ?? line.zoneId,
      })),
    };
    prescriptions.push(
      ...prescriptionToFieldLines(
        aligned,
        productFor[nutrient],
        tagFor[nutrient],
      ),
    );
    variableRate[nutrient] = {
      prescription: aligned,
      application: applyVariableRatePrescription({ prescription: aligned }),
    };
  }
  return {
    managementZones: rebalanced,
    zones,
    legacyZones: managementZonesToLegacy(rebalanced, input.soilClass),
    prescriptions,
    ...(lime === undefined ? {} : { lime }),
    variableRate,
  };
}

/**
 * Writes built VRA output into a live field. Realism mode sets `zones` +
 * `prescriptions` (plus the `managementZones` mirror for legacy readers);
 * standard mode sets `managementZones` + `prescriptions` only so the
 * `standard` path still emits no `zones` key.
 */
export function applyVariableRateToField(
  field: FieldState,
  persisted: Pick<
    PersistVariableRateResult,
    'zones' | 'legacyZones' | 'prescriptions'
  >,
  mode: 'realism' | 'standard' = 'realism',
): FieldState {
  if (mode === 'standard') {
    return {
      ...field,
      managementZones: persisted.legacyZones.map((zone) => ({ ...zone })),
      prescriptions: persisted.prescriptions.map((line) => ({ ...line })),
    };
  }
  return {
    ...field,
    zones: persisted.zones.map((zone) => ({ ...zone })),
    managementZones: persisted.legacyZones.map((zone) => ({ ...zone })),
    prescriptions: persisted.prescriptions.map((line) => ({ ...line })),
  };
}

/** One approved per-zone VRA rate on a live field. */
export interface VraZoneRate {
  readonly zoneId: string;
  readonly ratePerAcre: number;
}

/** Outcome of persisting non-lime VRA rates to a field. */
export type VraZoneRateApplication =
  | {
      readonly ok: true;
      readonly field: FieldState;
      readonly prescriptions: readonly ManagementPrescriptionState[];
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly enablingTool?: string;
    };

/**
 * Persists approved non-lime per-zone rates through `applyVariableRateToField`.
 * Lime stays on the priced, spreader-gated `apply_lime` work-order path and is
 * redirected with a registered enabling tool instead of a nutrient line.
 */
export function applyVariableRateZoneRatesToField(
  field: FieldState,
  productId: string,
  rates: readonly VraZoneRate[],
  mode: 'realism' | 'standard' = 'realism',
): VraZoneRateApplication {
  if (productId === 'lime' || productId.startsWith('lime:')) {
    return {
      ok: false,
      code: 'UNSUPPORTED_PRODUCT',
      enablingTool: 'apply_lime',
    };
  }
  if (productId.length === 0 || rates.length === 0 || rates.length > 6) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const realismZones = field.zones ?? [];
  const legacyZones: readonly ManagementZoneState[] =
    field.managementZones !== undefined && field.managementZones.length > 0
      ? field.managementZones
      : realismZones.map((zone) => ({
          id: zone.id,
          acres: zone.acres,
          ...(zone.soilClass === undefined
            ? {}
            : { soilClass: zone.soilClass }),
          ...(zone.yieldPotentialPct === undefined
            ? {}
            : { yieldPotentialPct: zone.yieldPotentialPct }),
        }));
  const known = new Set(
    [...realismZones, ...legacyZones].map((zone) => zone.id),
  );
  const prescriptions: ManagementPrescriptionState[] = [];
  for (const rate of rates) {
    if (
      !known.has(rate.zoneId) ||
      !Number.isFinite(rate.ratePerAcre) ||
      rate.ratePerAcre <= 0
    ) {
      return { ok: false, code: 'VALIDATION_ERROR' };
    }
    prescriptions.push({
      id: `RX-VRA-${rate.zoneId}-${productId}`,
      zoneId: rate.zoneId,
      productId,
      ratePerAcre: rate.ratePerAcre,
      unit: 'lb/ac',
      status: 'planned',
    });
  }
  const effectiveMode = realismZones.length === 0 ? 'standard' : mode;
  const nextField = applyVariableRateToField(
    field,
    { zones: realismZones, legacyZones, prescriptions },
    effectiveMode,
  );
  return { ok: true, field: nextField, prescriptions };
}

/**
 * One-shot persist: builds VRA output from samples and writes it to the
 * field. Realism sets zones; standard keeps the legacy management-zone
 * shape with no `zones` key.
 */
export function persistVariableRateToField(
  field: FieldState,
  input: PersistVariableRateInput,
  mode: 'realism' | 'standard' = 'realism',
): {
  readonly field: FieldState;
  readonly variableRate: PersistVariableRateResult['variableRate'];
} {
  const built = buildVariableRatePersistence(field.acres, input);
  return {
    field: applyVariableRateToField(field, built, mode),
    variableRate: built.variableRate,
  };
}

/** One validated per-zone fertigation rate. */
export interface FertigationZoneRate {
  readonly zoneId: string;
  readonly rateKgHa: number;
}

/**
 * Validates an optional `zoneRates[]` against both zone seams before any
 * fertigation work order is persisted, so a bad zone or rate fails the whole
 * booking instead of leaving a half-committed irrigation pass.
 */
export function planFertigationZoneRates(
  field: FieldState,
  zoneRates: readonly FertigationZoneRate[] | undefined,
):
  | {
      readonly ok: true;
      readonly ratesByZone: Readonly<Record<string, number>> | null;
      readonly lines: readonly ManagementPrescriptionState[];
    }
  | { readonly ok: false; readonly code: string } {
  if (zoneRates === undefined || zoneRates.length === 0) {
    return { ok: true, ratesByZone: null, lines: [] };
  }
  if (zoneRates.length > 6) return { ok: false, code: 'BATCH_TOO_LARGE' };
  const zones =
    field.zones !== undefined && field.zones.length > 0
      ? field.zones
      : (field.managementZones ?? []);
  const known = new Set(zones.map((zone) => zone.id));
  const ratesByZone: Record<string, number> = {};
  for (const rate of zoneRates) {
    if (
      !known.has(rate.zoneId) ||
      !Number.isFinite(rate.rateKgHa) ||
      rate.rateKgHa <= 0
    ) {
      return { ok: false, code: 'VALIDATION_ERROR' };
    }
    ratesByZone[rate.zoneId] = rate.rateKgHa;
  }
  const lines: ManagementPrescriptionState[] = zones
    .filter((zone) => Object.hasOwn(ratesByZone, zone.id))
    .map((zone) => ({
      id: `RX-FERT-${zone.id}`,
      zoneId: zone.id,
      productId: 'fertilizer-n',
      ratePerAcre: kgHaToLbAc(ratesByZone[zone.id] ?? 0),
      unit: 'lb/ac',
      status: 'planned' as const,
    }));
  return { ok: true, ratesByZone, lines };
}
