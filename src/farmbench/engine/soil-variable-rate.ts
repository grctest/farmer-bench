/** Variable-rate prescriptions and management zones (split from soil.ts). */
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
      (left.id ?? '').localeCompare(right.id ?? ''),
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
/** Lime needed to move pH toward a crop target using a buffer-pH style curve. */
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
  const gap = input.targetPh - input.ph;
  return Math.round(gap * (1 + buffer) * 2 * 100) / 100;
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
      totalKg: Math.round(rateKgHa * zone.acres * 2.47105 * 1000) / 1000,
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
        : Math.round((totalKg / (totalAcres * 2.47105)) * 1000) / 1000,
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
