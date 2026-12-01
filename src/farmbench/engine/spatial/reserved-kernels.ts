/**
 * Opt-in advance functions for the reserved per-cell raster layers.
 *
 * Every function here is pure: it reads only its inputs and returns the next
 * values in a patch. The caller owns all writes to the live `FieldGrid`, and
 * the shared default (flags absent) never calls this module. Spray deposit
 * delegates to `sprayDepositCell` in `kernels.ts`, the single authority for
 * deposit and tissue damage. No RNG, wall-clock or iteration-order draw occurs
 * here; with no per-tick context the layers carry forward, except that the
 * spray kernel still prices any deposit above its label threshold.
 */

import { SPRAY_DAMAGE_CAP } from '../spatial-nutrients-spray-health.ts';
import { clampQuality, sprayDepositCell } from './kernels.ts';

/** GDD needed for full emergence on the opt-in path (provisional, never default). */
export const RESERVED_EMERGENCE_GDD_REQUIREMENT = 100;

/** Per-tick seedbank escape growth when a field already carries a seedbank. */
export const RESERVED_SEEDBANK_GROWTH_PER_TICK = 0.01;

/** Per-cell quality-channel samples; an absent sample is neutral. */
export interface ReservedQualitySamples {
  readonly water?: number;
  readonly nutrient?: number;
  readonly thermal?: number;
  readonly pest?: number;
  readonly physical?: number;
  readonly management?: number;
}

/** Read-only per-cell input for one reserved-kernel step. */
export interface ReservedCellInput {
  readonly cellIndex: number;
  readonly emergence01: number;
  readonly gddAccum: number;
  readonly sprayDeposit: number;
  readonly weedSeedbank01: number;
  readonly damage01: number;
  readonly qWater: number;
  readonly qNutrient: number;
  readonly qThermal: number;
  readonly qPest: number;
  readonly qPhysical: number;
  readonly qManagement: number;
  /** Thermal forcing this tick; neutral 0 when absent. */
  readonly gddTick?: number;
  /** Fraction of emergence progress per GDD; neutral 0 when absent. */
  readonly emergenceRatePerGdd?: number;
  /** Applied rate; defaults to the current deposit raster. */
  readonly rateVsLabel?: number;
  readonly nozzleCoverage?: number;
  readonly driftRetention?: number;
  /** Seedbank growth and control fractions; neutral 0 when absent. */
  readonly seedbankGrowth?: number;
  readonly seedbankControl?: number;
  /** Damage recovery fraction; neutral 0 when absent. */
  readonly damageDecay?: number;
  readonly qSamples?: ReservedQualitySamples;
}

/** Next per-cell values; the caller alone applies them to the rasters. */
export interface ReservedCellPatch {
  readonly cellIndex: number;
  readonly emergence01: number;
  readonly gddAccum: number;
  readonly sprayDeposit: number;
  readonly weedSeedbank01: number;
  readonly damage01: number;
  readonly qWater: number;
  readonly qNutrient: number;
  readonly qThermal: number;
  readonly qPest: number;
  readonly qPhysical: number;
  readonly qManagement: number;
}

/** Clamps a layer value to the 0..1 raster domain. */
function clamp01(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

/** Non-negative finite helper for per-tick magnitudes. */
function positive(value: number | undefined): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : 0;
}

/** Advances emergence toward 1 at the caller's GDD-scaled rate. */
export function advanceEmergence(
  current: number,
  gddTick?: number,
  ratePerGdd?: number,
): number {
  return clamp01(current + positive(gddTick) * positive(ratePerGdd));
}

/** Accumulates thermal time without lowering an existing total. */
export function advanceGdd(current: number, gddTick?: number): number {
  return Math.max(0, current) + positive(gddTick);
}

/** Deposit and damage from the canonical per-cell spray kernel. */
export function advanceSprayDeposit(input: {
  readonly currentDeposit: number;
  readonly rateVsLabel?: number | undefined;
  readonly nozzleCoverage?: number | undefined;
  readonly driftRetention?: number | undefined;
}): { readonly deposit: number; readonly damage: number } {
  return sprayDepositCell({
    rateVsLabel: input.rateVsLabel ?? input.currentDeposit,
    nozzleCoverage: input.nozzleCoverage ?? 1,
    driftRetention: input.driftRetention ?? 1,
  });
}

/** Advances the 0..1 weed seedbank by caller-supplied growth and control. */
export function advanceWeedSeedbank(
  current: number,
  growth?: number,
  control?: number,
): number {
  return clamp01(current + positive(growth) - positive(control));
}

/** Advances tissue damage with an optional recovery, capped at the shared cap. */
export function advanceDamage(
  current: number,
  add?: number,
  decay?: number,
): number {
  const carried = Math.max(0, current - positive(decay));
  return clamp01(Math.min(SPRAY_DAMAGE_CAP, carried + positive(add)));
}

/** Writes one q-channel from its sample, or holds the current value. */
export function advanceQChannel(current: number, sample?: number): number {
  return sample === undefined ? clampQuality(current) : clampQuality(sample);
}

/** Computes one cell's next reserved-layer values without applying them. */
export function advanceReservedCell(
  input: ReservedCellInput,
): ReservedCellPatch {
  const spray = advanceSprayDeposit({
    currentDeposit: input.sprayDeposit,
    rateVsLabel: input.rateVsLabel,
    nozzleCoverage: input.nozzleCoverage,
    driftRetention: input.driftRetention,
  });
  const samples = input.qSamples;
  return {
    cellIndex: input.cellIndex,
    emergence01: advanceEmergence(
      input.emergence01,
      input.gddTick,
      input.emergenceRatePerGdd,
    ),
    gddAccum: advanceGdd(input.gddAccum, input.gddTick),
    sprayDeposit: spray.deposit,
    weedSeedbank01: advanceWeedSeedbank(
      input.weedSeedbank01,
      input.seedbankGrowth,
      input.seedbankControl,
    ),
    damage01: advanceDamage(input.damage01, spray.damage, input.damageDecay),
    qWater: advanceQChannel(input.qWater, samples?.water),
    qNutrient: advanceQChannel(input.qNutrient, samples?.nutrient),
    qThermal: advanceQChannel(input.qThermal, samples?.thermal),
    qPest: advanceQChannel(input.qPest, samples?.pest),
    qPhysical: advanceQChannel(input.qPhysical, samples?.physical),
    qManagement: advanceQChannel(input.qManagement, samples?.management),
  };
}

/**
 * Single entry point for the opt-in reserved layers. Input order is preserved
 * so chunk iteration stays deterministic; nothing is mutated here.
 */
export function advanceReservedKernels(
  cells: readonly ReservedCellInput[],
): readonly ReservedCellPatch[] {
  return cells.map((cell) => advanceReservedCell(cell));
}
