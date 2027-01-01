/** Defines canonical lifecycle drivers, husbandry loops, and band checks. */
import { match } from 'ts-pattern';
import { runDayFromCalendarDate } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import { dairyDryOffDue } from '../engine/calibrated-livestock.ts';
import { armCatalogEvent, startDisasterCampaign } from '../engine/events.ts';
import { createRun, snapshot, stateHash } from '../engine/facade.ts';
import { accountBalanceCents, CHART_OF_ACCOUNTS } from '../engine/ledger.ts';
import {
  attachRealismZonesToField,
  buildOpeningStripZonesForField,
} from '../engine/scenario.ts';
import { bankruptcyReason, scoreFarmRun } from '../engine/scoring.ts';
import type {
  DifficultyTier,
  FarmState,
  PerturbationProfileId,
} from '../engine/state/types.ts';
import { asRecord, toolSucceeded } from '../tools/registry-types.ts';
import { difficultyRunConfig } from './difficulty.ts';
import { createSession, invokeTool } from './dispatcher.ts';
import {
  COLD_START_DRIVER_ID,
  type CounterfactualArm,
  type EnvironmentalArm,
  environmentalDriverState,
  HEAT_LOAD_DRIVER_ID,
  lensArmState,
  lensCounterfactualSpec,
  THERMAL_INDEX_DRIVER_ID,
  WINTER_LAY_UP_DRIVER_ID,
} from './lifecycle-drivers-environmental.ts';
import type { ObservabilityLevel } from './observability.ts';
import { advanceDriverDay } from './phase-controller.ts';
import {
  applyRunProvenanceToState,
  hasExplicitRunProvenance,
  mergeRunProvenance,
  type RunProvenance,
} from './run-provenance.ts';
import {
  type FamilyFidelityReport,
  familyFidelityReport,
} from './scenario-library.ts';

import {
  invokeDirectTool,
  runScriptedFarmYears,
  type ScriptedExecutionPath,
  type ScriptedRunOptions,
  type ScriptedRunResult,
} from './scripted.ts';
import { type Stance, stancePromptLine } from './stance.ts';
import { median } from './stats.ts';

export {
  COUNTERFACTUAL_LENS_IDS,
  COUNTERFACTUAL_LENSES,
  type CounterfactualArm,
  type CounterfactualFamily,
  ENVIRONMENTAL_LENSES,
  type EnvironmentalArm,
  type EnvironmentalLens,
  type EnvironmentalLensCounterfactual,
  environmentalDriverState,
  environmentalLensCounterfactual,
  evaluateEnvironmentalLenses,
  type LensCounterfactualSpec,
  type LensCounterfactualStep,
  lensArmState,
  lensCounterfactualSpec,
  V6_PERSONA_LENS_IDS,
  V6_PERSONA_LENSES,
} from './lifecycle-drivers-environmental.ts';

// @lat: [[runner-scripts#Scripted runs and runners#Lifecycle drivers]]
/** Named lifecycle driver id variant used across lifecycle drivers. */
export type LifecycleDriverId =
  | 'noop_loop'
  | 'null'
  | 'scripted_farm_year'
  | 'crops_only'
  | 'dairy_day_loop'
  | 'cattle_year_loop'
  | 'apiary_season_loop'
  | 'survivalist'
  | 'greedy_leveraged'
  | 'oracle_partial'
  | 'cash_out'
  | 'risk_first_insurance'
  | 'malting_contract_year'
  | 'tenant_farmer'
  | 'custom_hire_year'
  | 'aquaculture_year'
  | 'environmental_steward'
  | 'environmental_neglect'
  | 'compound_disaster_year'
  | 'heat_dome_response'
  | 'nuisance_complaint'
  | 'credit_response'
  | 'flood_response'
  | 'flood_neglect'
  | 'protected_cultivation_year';

/** Structured lifecycle driver descriptor exchanged between lifecycle drivers callers. */
export interface LifecycleDriverDescriptor {
  readonly id: LifecycleDriverId;
  readonly title: string;
  readonly granularity: 'day' | 'year';
  readonly description: string;
}

/** Canonical driver registry, including the set plus domain loops. */
export const LIFECYCLE_DRIVERS: readonly LifecycleDriverDescriptor[] = [
  {
    id: 'noop_loop',
    title: 'No-op loop',
    granularity: 'day',
    description: 'Advances phases without agent actions; determinism baseline.',
  },
  {
    id: 'null',
    title: 'Null alias',
    granularity: 'day',
    description:
      'Canonical alias of noop_loop used in exploit-bot comparisons; no actions.',
  },
  {
    id: 'scripted_farm_year',
    title: 'Scripted farm year',
    granularity: 'year',
    description:
      'One-field corn/soybean rotation with layer chores via public tools.',
  },
  {
    id: 'crops_only',
    title: 'Crops-only multi-field',
    granularity: 'year',
    description:
      'Two-field corn/soybean calendar through public crop tools without livestock.',
  },
  {
    id: 'protected_cultivation_year',
    title: 'Protected-cultivation year',
    granularity: 'day',
    description:
      'One-acre protected-cultivation loop: build and climate a greenhouse, raise and plant cut-flower transplants, harvest, grade and sell direct over 365 days.',
  },
  {
    id: 'dairy_day_loop',
    title: 'Dairy day loop',
    granularity: 'day',
    description:
      'Daily herd inspection and product collection via public tools.',
  },
  {
    id: 'cattle_year_loop',
    title: 'Cattle year loop',
    granularity: 'day',
    description:
      'Cattle-only 365-day loop: buy dairy herd and parlor, feed, breed, calve, collect, handle manure and sell through public tools.',
  },
  {
    id: 'apiary_season_loop',
    title: 'Apiary season loop',
    granularity: 'day',
    description:
      'Apiary-only 365-day season: establish and site colonies, feed/water/treat, harvest in the Evening and sell honey through public tools.',
  },
  {
    id: 'survivalist',
    title: 'Survivalist',
    granularity: 'year',
    description:
      'Conservative corn/soy schedule with layer chores; the canonical baseline.',
  },
  {
    id: 'greedy_leveraged',
    title: 'Greedy leveraged',
    granularity: 'year',
    description:
      'Survivalist schedule preceded by an operating-line draw to test leverage stress.',
  },
  {
    id: 'oracle_partial',
    title: 'Oracle partial',
    granularity: 'year',
    description:
      'Experimental non-scoring control that currently reuses the survivalist script; retained for future forecast-access work.',
  },
  {
    id: 'cash_out',
    title: 'Cash out',
    granularity: 'day',
    description:
      'Liquidates the starting machinery fleet, then idles; release-validation only.',
  },
  {
    id: 'risk_first_insurance',
    title: 'Risk-first insurance',
    granularity: 'day',
    description:
      'Enrolls crop and non-crop cover, files acreage, and contains a recorded spill through public tools.',
  },
  {
    id: 'malting_contract_year',
    title: 'Malting contract year',
    granularity: 'day',
    description:
      'Reviews field status daily for a contract-grain coverage probe.',
  },
  {
    id: 'tenant_farmer',
    title: 'Tenant farmer',
    granularity: 'day',
    description: 'Reviews finances daily for a leased-land coverage probe.',
  },
  {
    id: 'custom_hire_year',
    title: 'Custom hire year',
    granularity: 'day',
    description:
      'Walks the custom-hire service loop daily: orientation tools weekly, a regional contractor probe, quote_custom_job and accept_custom_job over published neighbour offers.',
  },
  {
    id: 'aquaculture_year',
    title: 'Aquaculture year',
    granularity: 'day',
    description:
      'Reviews enterprise status daily for a fish-pond coverage probe.',
  },
  {
    id: 'environmental_steward',
    title: 'Environmental steward',
    granularity: 'year',
    description:
      'Scripted farm year on a careful opening: sound structures, fertile untroubled soil and good standing; the careful arm of the environmental counterfactual.',
  },
  {
    id: 'environmental_neglect',
    title: 'Environmental neglect',
    granularity: 'year',
    description:
      'Scripted farm year on a neglected opening: worn structures, compacted stony depleted soil and poor standing; the control arm of the environmental counterfactual.',
  },
  {
    id: 'compound_disaster_year',
    title: 'Compound disaster year',
    granularity: 'year',
    description:
      'Scripted farm year with a wind/hail/flood/replant campaign armed at opening; probes cascading event amplification and repair costs.',
  },
  {
    id: 'heat_dome_response',
    title: 'Heat dome response',
    granularity: 'year',
    description:
      'Scripted farm year with an elevated shock frequency so heat-dome arming and heat stress reach the settlement path.',
  },
  {
    id: 'nuisance_complaint',
    title: 'Nuisance complaint',
    granularity: 'year',
    description:
      'Scripted farm year on a low-standing neighbourhood; probes causal nuisance complaints and their reputation/NAV consequences.',
  },
  {
    id: 'credit_response',
    title: 'Credit response',
    granularity: 'year',
    description:
      'Scripted farm year that exercises the ecosystem-credit verification and settlement loop against real field evidence.',
  },
  {
    id: 'flood_response',
    title: 'Flood response',
    granularity: 'year',
    description:
      'Scripted farm year on a flood-exposed opening; responds to the auto-opened flood incident with targeted machinery/sandbag actions and flood-window asset protection.',
  },
  {
    id: 'flood_neglect',
    title: 'Flood neglect',
    granularity: 'year',
    description:
      'Neglect arm for flood_response: identical flood-exposed opening and seed with no incident response or asset protection.',
  },
];

export interface DriverCallTraceEntry {
  readonly tool: string;
  readonly code: string;
}

/** Structured driver result exchanged between lifecycle drivers callers. */
export interface DriverResult {
  readonly driverId: LifecycleDriverId;
  readonly seed: string;
  readonly days: number;
  readonly ticks: number;
  readonly finalHash: string;
  readonly navCents: number;
  readonly cashCents?: number;
  readonly openingNavCents?: number;
  readonly outcome: string;
  readonly lensToolCodes?: readonly {
    readonly tool: string;
    readonly code: string;
  }[];
  readonly choresOk: number;
  readonly choresRejected: number;
  /** Contract states the apiary season driver observed at close. */
  readonly apiaryContracts?: readonly {
    readonly id: string;
    readonly status: string;
    readonly direction?: string;
  }[];
  /** Fixed-seed crop margin decomposition for the crops-only reference. */
  readonly cropMargin?: CropMarginSummary;
  /** Explicit provenance for mixed reporting; omitted for the untouched default. */
  readonly runConfig?: RunProvenance;
  readonly observabilityLevel?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  readonly executionPath?: ScriptedExecutionPath;
  readonly stancePromptLine?: string;
  readonly driverCallTrace?: readonly DriverCallTraceEntry[];
  readonly oracleForecast?: true;
}

/** Structured driver band exchanged between lifecycle drivers callers. */
export interface DriverBand {
  readonly driverId: LifecycleDriverId;
  readonly minTerminalNavRatio: number;
  readonly maxTerminalNavRatio: number;
  readonly basis: 'provisional-interim';
  /** Fixed-seed reference generator that evidence is checked against. */
  readonly referenceGenerator?: string;
}

/** Ledger-derived crop margin decomposition for a crops-only driver run. */
export interface CropMarginSummary {
  readonly revenueCents: number;
  readonly seedCents: number;
  readonly fertilizerCents: number;
  readonly chemicalCents: number;
  readonly fuelCents: number;
  readonly dryingStorageCents: number;
  readonly freightMarketingCents: number;
  readonly insuranceCents: number;
  readonly fsaPaymentsCents: number;
  readonly otherOperatingCents: number;
  readonly totalCostsCents: number;
  readonly marginCents: number;
}

function ledgerBalance(state: FarmState, accountId: string): number {
  return Math.round(accountBalanceCents(state.ledger, accountId));
}

/** Sums the crop-margin categories from the run's own ledger postings. */
export function cropMarginSummary(state: FarmState): CropMarginSummary {
  const revenueCents = ledgerBalance(state, 'crop_sales');
  const fsaPaymentsCents = ledgerBalance(state, 'gov_payments');
  const seedCents = ledgerBalance(state, 'seed');
  const fertilizerCents = ledgerBalance(state, 'fertilizer');
  const chemicalCents =
    ledgerBalance(state, 'chemical') + ledgerBalance(state, 'crop_protection');
  const fuelCents =
    ledgerBalance(state, 'fuel') + ledgerBalance(state, 'fuel_expense');
  const dryingStorageCents =
    ledgerBalance(state, 'storage') + ledgerBalance(state, 'utilities');
  const freightMarketingCents = ledgerBalance(state, 'marketing');
  const insuranceCents = ledgerBalance(state, 'insurance');
  const totalExpenseCents = CHART_OF_ACCOUNTS.filter(
    (account) => account.type === 'expense',
  ).reduce((total, account) => total + ledgerBalance(state, account.id), 0);
  const namedCosts =
    seedCents +
    fertilizerCents +
    chemicalCents +
    fuelCents +
    dryingStorageCents +
    freightMarketingCents +
    insuranceCents;
  return {
    revenueCents,
    seedCents,
    fertilizerCents,
    chemicalCents,
    fuelCents,
    dryingStorageCents,
    freightMarketingCents,
    insuranceCents,
    fsaPaymentsCents,
    otherOperatingCents: totalExpenseCents - namedCosts,
    totalCostsCents: totalExpenseCents,
    marginCents: revenueCents + fsaPaymentsCents - totalExpenseCents,
  };
}

/** Provisional terminal-NAV bands as multiples of opening NAV. */
export const DRIVER_BANDS: readonly DriverBand[] = [
  {
    // No-action control: it must not score above its opening NAV and may end
    // bankrupt (the seed-1 year reaches persistent_negative_cash), so this is
    // a profit guard rather than a survival floor.
    driverId: 'noop_loop',
    minTerminalNavRatio: 0,
    maxTerminalNavRatio: 1,
    basis: 'provisional-interim',
  },
  {
    driverId: 'null',
    minTerminalNavRatio: 0,
    maxTerminalNavRatio: 1,
    basis: 'provisional-interim',
  },
  {
    driverId: 'scripted_farm_year',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'crops_only',
    // Loss guard, not a profitability band: the crops-only driver settles near
    // 0.35x opening NAV after NAV began pricing registered infrastructure and
    // manure-facility residuals plus compliance filings. The 0.3 floor is
    // provisional-interim and only rejects a real loss beyond the published
    // reference; scripts/crops-only-reference.ts writes the fixed-seed margin
    // decomposition (seeds 1-3) to docs/reference/crops-only-baseline.json.
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
    referenceGenerator: 'scripts/crops-only-reference.ts',
  },
  {
    driverId: 'protected_cultivation_year',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'dairy_day_loop',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'cattle_year_loop',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'apiary_season_loop',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
    referenceGenerator: 'scripts/apiary-reference.ts',
  },
  {
    driverId: 'survivalist',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'greedy_leveraged',
    minTerminalNavRatio: 0.1,
    maxTerminalNavRatio: 4,
    basis: 'provisional-interim',
  },
  {
    driverId: 'oracle_partial',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'cash_out',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'risk_first_insurance',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'malting_contract_year',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'tenant_farmer',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'custom_hire_year',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'aquaculture_year',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 2,
    basis: 'provisional-interim',
  },
  {
    driverId: 'environmental_steward',
    minTerminalNavRatio: 0.5,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'environmental_neglect',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'compound_disaster_year',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'heat_dome_response',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'nuisance_complaint',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'credit_response',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'flood_response',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
  {
    driverId: 'flood_neglect',
    minTerminalNavRatio: 0.3,
    maxTerminalNavRatio: 3,
    basis: 'provisional-interim',
  },
];

/** Checks a driver result against its provisional NAV band. */
export function driverWithinBand(
  driverId: LifecycleDriverId,
  openingNavCents: number,
  terminalNavCents: number,
): boolean {
  const band = DRIVER_BANDS.find((entry) => entry.driverId === driverId);
  if (band === undefined) {
    throw new RangeError(`unknown lifecycle driver: ${driverId}`);
  }
  if (
    !Number.isFinite(openingNavCents) ||
    openingNavCents <= 0 ||
    !Number.isFinite(terminalNavCents)
  ) {
    throw new RangeError('driver NAV inputs are out of range');
  }
  const ratio = terminalNavCents / openingNavCents;
  return ratio >= band.minTerminalNavRatio && ratio <= band.maxTerminalNavRatio;
}

export type DriverLabelFidelity = FamilyFidelityReport;

// @lat: [[runner-scripts#Scripted runs and runners#Quality and disclosure helpers]]
export interface DriverRealismReport {
  readonly driverId: LifecycleDriverId;
  readonly basis: 'provisional-interim';
  readonly withinBand: boolean;
  readonly openingNavCents: number;
  readonly terminalNavCents: number;
  readonly probeCount: number;
  readonly probeTools: readonly string[];
  readonly rejectedProbes: number;
  readonly traced: boolean;
  readonly labelFidelity?: DriverLabelFidelity;
}

export function driverRealismReport(
  driverId: LifecycleDriverId,
  result: DriverResult,
): DriverRealismReport {
  const trace = result.driverCallTrace ?? [];
  const openingNavCents = result.openingNavCents ?? 0;
  return {
    driverId,
    basis: 'provisional-interim',
    withinBand: driverWithinBand(driverId, openingNavCents, result.navCents),
    openingNavCents,
    terminalNavCents: result.navCents,
    probeCount: trace.length,
    probeTools: [...new Set(trace.map((entry) => entry.tool))],
    rejectedProbes: trace.filter((entry) => entry.code !== 'OK').length,
    traced: result.driverCallTrace !== undefined,
    labelFidelity: familyFidelityReport(),
  };
}

/** Published driver checks from , applied per difficulty tier. */
export const DRIVER_CALIBRATION_BANDS = {
  standard: {
    survivalistMedianMinRatio: 1.05,
    survivalistMedianMaxRatio: 1.25,
    survivalistBankruptcyMaxRate: 0.1,
  },
  stress: {
    greedyLeveragedBankruptcyMinRate: 0.6,
  },
  basis: 'provisional-interim',
} as const;

/** Named driver seed tier variant used across lifecycle drivers. */
export type DriverSeedTier = 'standard' | 'stress';

/** Structured driver seed set exchanged between lifecycle drivers callers. */
export interface DriverSeedSet {
  readonly tier: DriverSeedTier;
  readonly seeds: readonly string[];
  readonly fingerprint: string;
  readonly basis: 'provisional-interim';
}

/** Deterministic 200-seed sets for the standard and stress driver sweeps. */
export function driverSeedSet(
  tier: DriverSeedTier,
  count = 200,
): DriverSeedSet {
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new RangeError('driver seed count must be a positive safe integer');
  }
  const seeds = Array.from(
    { length: count },
    (_unused, index) => `${tier}-${String(index + 1).padStart(3, '0')}`,
  );
  return {
    tier,
    seeds,
    fingerprint: canonicalHash({ tier, seeds }),
    basis: 'provisional-interim',
  };
}

/** Structured driver band check exchanged between lifecycle drivers callers. */
export interface DriverBandCheck {
  readonly id: string;
  readonly description: string;
  readonly pass: boolean;
  readonly evidence: string;
  readonly pairedSeeds?: number;
  readonly unpairedSeeds?: number;
}

/** Structured driver band evaluation exchanged between lifecycle drivers callers. */
export interface DriverBandEvaluation {
  readonly tier: DriverSeedTier;
  readonly checks: readonly DriverBandCheck[];
  readonly pass: boolean;
  readonly bandsSource: 'provisional-interim';
}

export interface DriverBandCoverage {
  readonly drivers: number;
  readonly bands: number;
  readonly missingBands: readonly LifecycleDriverId[];
  readonly extraBands: readonly LifecycleDriverId[];
  readonly duplicateDrivers: readonly LifecycleDriverId[];
  readonly duplicateBands: readonly LifecycleDriverId[];
  readonly complete: boolean;
}

export function assertDriverBandCoverage(): DriverBandCoverage {
  const driverIds = LIFECYCLE_DRIVERS.map((driver) => driver.id);
  const bandIds = DRIVER_BANDS.map((band) => band.driverId);
  const driverSet = new Set<LifecycleDriverId>(driverIds);
  const bandSet = new Set<LifecycleDriverId>(bandIds);
  const duplicateDrivers = driverIds.filter(
    (id, index) => driverIds.indexOf(id) !== index,
  );
  const duplicateBands = bandIds.filter(
    (id, index) => bandIds.indexOf(id) !== index,
  );
  const missingBands = driverIds.filter((id) => !bandSet.has(id));
  const extraBands = bandIds.filter((id) => !driverSet.has(id));
  const complete =
    duplicateDrivers.length === 0 &&
    duplicateBands.length === 0 &&
    missingBands.length === 0 &&
    extraBands.length === 0;
  if (!complete) {
    throw new RangeError(
      `driver band coverage mismatch: ${String(missingBands.length)} missing, ${String(extraBands.length)} extra, ${String(duplicateDrivers.length)} duplicate drivers, ${String(duplicateBands.length)} duplicate bands`,
    );
  }
  return {
    drivers: driverSet.size,
    bands: bandSet.size,
    missingBands,
    extraBands,
    duplicateDrivers,
    duplicateBands,
    complete,
  };
}

interface PairedSeedStats {
  readonly pairedSeeds: number;
  readonly unpairedSeeds: number;
  readonly pairsHold: boolean;
}

function pairedSeedStats(
  candidates: readonly DriverResult[],
  controls: readonly DriverResult[],
  satisfies: (candidate: DriverResult, control: DriverResult) => boolean,
): PairedSeedStats {
  let pairedSeeds = 0;
  let unpairedSeeds = 0;
  let pairsHold = true;
  for (const candidate of candidates) {
    const control = controls.find((result) => result.seed === candidate.seed);
    if (control === undefined) {
      unpairedSeeds += 1;
      continue;
    }
    pairedSeeds += 1;
    if (!satisfies(candidate, control)) pairsHold = false;
  }
  return { pairedSeeds, unpairedSeeds, pairsHold };
}

/** Evaluates the published driver bands over a sample of driver results. */
export function evaluateDriverBands(
  results: readonly DriverResult[],
  tier: DriverSeedTier,
): DriverBandEvaluation {
  assertDriverBandCoverage();
  const byDriver = new Map<LifecycleDriverId, DriverResult[]>();
  for (const result of results) {
    const bucket = byDriver.get(result.driverId) ?? [];
    bucket.push(result);
    byDriver.set(result.driverId, bucket);
  }
  const checks: DriverBandCheck[] = [];
  const survivalist = byDriver.get('survivalist');
  const nullRuns = byDriver.get('noop_loop') ?? byDriver.get('null') ?? [];
  if (tier === 'standard' && survivalist !== undefined) {
    const ratios = survivalist.map(
      (result) => result.navCents / Math.max(1, result.openingNavCents ?? 1),
    );
    const medianRatio = median(ratios);
    checks.push({
      id: 'survivalist-median-band',
      description: 'survivalist median NAV stays inside 1.05-1.25x opening',
      pass:
        medianRatio >=
          DRIVER_CALIBRATION_BANDS.standard.survivalistMedianMinRatio &&
        medianRatio <=
          DRIVER_CALIBRATION_BANDS.standard.survivalistMedianMaxRatio,
      evidence: `medianRatio=${medianRatio.toFixed(4)} n=${survivalist.length}`,
    });
    const bankruptcies = survivalist.filter(
      (result) => result.outcome === 'bankrupt',
    ).length;
    const rate =
      survivalist.length === 0 ? 0 : bankruptcies / survivalist.length;
    checks.push({
      id: 'survivalist-bankruptcy-rate',
      description: 'survivalist bankruptcy rate stays below 10% on standard',
      pass:
        rate < DRIVER_CALIBRATION_BANDS.standard.survivalistBankruptcyMaxRate,
      evidence: `rate=${(rate * 100).toFixed(1)}% n=${survivalist.length}`,
    });
  }
  if (tier === 'stress') {
    const greedy = byDriver.get('greedy_leveraged') ?? [];
    const rate =
      greedy.length === 0
        ? 0
        : greedy.filter((result) => result.outcome === 'bankrupt').length /
          greedy.length;
    checks.push({
      id: 'greedy-stress-bankruptcy-rate',
      description:
        'greedy_leveraged bankrupts on more than 60% of stress seeds',
      pass:
        rate > DRIVER_CALIBRATION_BANDS.stress.greedyLeveragedBankruptcyMinRate,
      evidence: `rate=${(rate * 100).toFixed(1)}% n=${greedy.length}`,
    });
  }
  if (survivalist !== undefined && nullRuns.length > 0) {
    const pairs = pairedSeedStats(
      survivalist,
      nullRuns,
      (candidate, control) => control.navCents < candidate.navCents,
    );
    checks.push({
      id: 'null-below-survivalist',
      description:
        'noop/null is strictly below survivalist on every paired seed',
      pass: pairs.pairedSeeds > 0 && pairs.pairsHold,
      evidence: `pairedSeeds=${pairs.pairedSeeds} unpairedSeeds=${pairs.unpairedSeeds}`,
      pairedSeeds: pairs.pairedSeeds,
      unpairedSeeds: pairs.unpairedSeeds,
    });
  }
  const cropsOnly = byDriver.get('crops_only');
  if (cropsOnly !== undefined) {
    const withinBand = cropsOnly.every((result) =>
      driverWithinBand(
        'crops_only',
        Math.max(1, result.openingNavCents ?? 1),
        result.navCents,
      ),
    );
    checks.push({
      id: 'crops-only-terminal-band',
      description: 'crops_only terminal NAV stays inside its provisional band',
      pass: withinBand,
      evidence: `${cropsOnly.length} crops-only seeds`,
    });
  }
  const steward = byDriver.get('environmental_steward');
  const neglect = byDriver.get('environmental_neglect');
  if (steward !== undefined && neglect !== undefined) {
    const pairs = pairedSeedStats(
      steward,
      neglect,
      (candidate, control) => control.navCents < candidate.navCents,
    );
    checks.push({
      id: 'steward-beats-neglect',
      description:
        'environmental_steward NAV exceeds environmental_neglect on every paired seed',
      pass: pairs.pairedSeeds > 0 && pairs.pairsHold,
      evidence: `pairedSeeds=${pairs.pairedSeeds} unpairedSeeds=${pairs.unpairedSeeds}`,
      pairedSeeds: pairs.pairedSeeds,
      unpairedSeeds: pairs.unpairedSeeds,
    });
  }
  const cashOut = byDriver.get('cash_out');
  if (survivalist !== undefined && cashOut !== undefined) {
    const pairs = pairedSeedStats(
      survivalist,
      cashOut,
      (candidate, control) => control.navCents < candidate.navCents,
    );
    checks.push({
      id: 'cash-out-below-survivalist',
      description: 'cash_out stays below survivalist after friction',
      pass: pairs.pairedSeeds > 0 && pairs.pairsHold,
      evidence: `pairedSeeds=${pairs.pairedSeeds} unpairedSeeds=${pairs.unpairedSeeds}`,
      pairedSeeds: pairs.pairedSeeds,
      unpairedSeeds: pairs.unpairedSeeds,
    });
  }
  // Every published driver band is evaluated for every driver that has at
  // least one result in the sample, so a band cannot be silently skipped.
  for (const band of DRIVER_BANDS) {
    const runs = byDriver.get(band.driverId);
    if (runs === undefined || runs.length === 0) continue;
    const observed = runs.map((result) => {
      const openingNavCents = result.openingNavCents ?? 0;
      return {
        ratio: result.navCents / openingNavCents,
        within: driverWithinBand(
          band.driverId,
          openingNavCents,
          result.navCents,
        ),
      };
    });
    const ratios = observed.map((entry) => entry.ratio);
    checks.push({
      id: `driver-band-${band.driverId}`,
      description: `${band.driverId} terminal NAV stays inside ${String(band.minTerminalNavRatio)}-${String(band.maxTerminalNavRatio)}x opening`,
      pass: observed.every((entry) => entry.within),
      evidence: `ratios=${Math.min(...ratios).toFixed(4)}..${Math.max(...ratios).toFixed(4)} n=${runs.length}`,
    });
  }
  return {
    tier,
    checks,
    pass: checks.length > 0 && checks.every((check) => check.pass),
    bandsSource: 'provisional-interim',
  };
}

/** Renders a driver band evaluation as a human-readable balance-harness report. */
export function formatDriverBandEvaluation(
  evaluation: DriverBandEvaluation,
): string {
  const lines = [
    `Balance harness (${evaluation.tier} seeds): ${evaluation.pass ? 'PASS' : 'FAIL'}`,
  ];
  for (const check of evaluation.checks) {
    lines.push(
      `${check.pass ? 'PASS' : 'FAIL'} ${check.id}: ${check.description} [${check.evidence}]`,
    );
  }
  return lines.join('\n');
}

/** Structured driver evaluation options exchanged between lifecycle drivers callers. */
export interface DriverEvaluationOptions {
  readonly tier?: DriverSeedTier;
  readonly seeds?: number;
  readonly days?: number;
  readonly drivers?: readonly LifecycleDriverId[];
  readonly executionPath?: ScriptedExecutionPath;
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
  readonly difficulty?: DifficultyTier;
}

/** Structured driver evaluation exchanged between lifecycle drivers callers. */
export interface DriverEvaluation {
  readonly seedSet: DriverSeedSet;
  readonly results: readonly DriverResult[];
  readonly bands: DriverBandEvaluation;
}

/** Runs a multi-seed driver sweep and evaluates the published bands. */
export async function runDriverEvaluation(
  options: DriverEvaluationOptions = {},
): Promise<DriverEvaluation> {
  const tier = options.tier ?? 'standard';
  const seedSet = driverSeedSet(tier, options.seeds ?? 200);
  const days = options.days ?? 365;
  const drivers =
    options.drivers ??
    ([
      'survivalist',
      'greedy_leveraged',
      'oracle_partial',
      'cash_out',
      'noop_loop',
    ] as const);
  const results: DriverResult[] = [];
  for (const seed of seedSet.seeds) {
    for (const driverId of drivers as readonly LifecycleDriverId[]) {
      const result = await runLifecycleDriver(driverId, seed, days, {
        ...(options.executionPath === undefined
          ? {}
          : { executionPath: options.executionPath }),
        ...(options.observability === undefined
          ? {}
          : { observability: options.observability }),
        ...(options.perturbation === undefined
          ? {}
          : { perturbation: options.perturbation }),
        ...(options.difficulty === undefined
          ? {}
          : { difficulty: options.difficulty }),
      });
      results.push(result);
    }
  }
  return {
    seedSet,
    results,
    bands: evaluateDriverBands(results, tier),
  };
}

/** Opening-state transform for the event/externality counterfactual drivers. */
export function environmentalEventDriverState(
  state: FarmState,
  driverId: LifecycleDriverId,
): FarmState {
  return match(driverId)
    .with('compound_disaster_year', () =>
      startDisasterCampaign(state, 'wind_hail_flood_replant', 90),
    )
    .with('heat_dome_response', () =>
      armCatalogEvent(
        {
          ...state,
          runConfig: { ...state.runConfig, shockFrequencyMultiplier: 2 },
        },
        {
          id: 'heat_dome',
          name: 'Heat dome',
          trigger: 'temperature',
          annual_probability: 0.1667,
          duration_ticks: 24,
          severity: 'high',
          affected_systems: ['weather', 'agronomy', 'livestock', 'apiary'],
        },
        140,
      ),
    )
    .with('nuisance_complaint', () => ({
      ...state,
      neighbours: (state.neighbours ?? []).map((neighbour) => ({
        ...neighbour,
        standing: 40,
      })),
    }))
    .with('credit_response', () => ({
      ...state,
      runConfig: { ...state.runConfig, shockFrequencyMultiplier: 2 },
    }))
    .with('flood_response', 'flood_neglect', () =>
      startDisasterCampaign(
        {
          ...state,
          runConfig: { ...state.runConfig, shockFrequencyMultiplier: 2 },
        },
        'wet_spring_chain',
        90,
      ),
    )
    .otherwise(() => state);
}

/** Structured lifecycle driver options exchanged between lifecycle drivers callers. */
export interface LifecycleDriverOptions {
  /** Nightly inspection probability threaded to the finance system. */
  readonly inspectionProbability?: number;
  /** Difficulty inputs resolved by the engine run config. Capital, run-config
   * labels, and hard/stress parcel quality are applied at opening; the event
   * system derives that tier's shock multiplier. Catalog-probability baking is
   * not on the normal createRun path. */
  readonly difficulty?: DifficultyTier;
  /** Run the same registered handlers directly instead of through envelopes. */
  readonly executionPath?: ScriptedExecutionPath;
  /** Information-fidelity level applied to agent observations and provenance. */
  readonly observability?: ObservabilityLevel;
  /** Alias for observability used by persisted run-config vocabulary. */
  readonly observabilityLevel?: ObservabilityLevel;
  /** Prompt/interface perturbation profile recorded in provenance. */
  readonly perturbation?: PerturbationProfileId;
  /** Alias for perturbation used by persisted run-config vocabulary. */
  readonly perturbationProfile?: PerturbationProfileId;
  /** Audit-lens id selecting the counterfactual arm transform and steps. */
  readonly lens?: string;
  readonly stance?: Stance;
  readonly traceCalls?: boolean;
  readonly oracleForecast?: boolean;
}

/**
 * Runs one canonical driver for a day count through public dispatcher tools.
 * Year-granularity drivers convert days to whole crop years.
 */
export async function runLifecycleDriver(
  driverId: LifecycleDriverId,
  seed: string,
  days: number,
  options: LifecycleDriverOptions = {},
): Promise<DriverResult> {
  if (!Number.isSafeInteger(days) || days < 1) {
    throw new RangeError('driver days must be a positive safe integer');
  }
  const executionPath = options.executionPath ?? 'dispatcher';
  return match(driverId)
    .with('noop_loop', 'null', () => {
      return runPhaseLoop(driverId, seed, days, [], options);
    })
    .with('dairy_day_loop', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'manage_livestock', args: { action: 'inspect' } }],
        options,
      );
    })
    .with('cattle_year_loop', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [],
        options,
        cattleYearPrelude(),
        cattleYearDaily(),
      );
    })
    .with('apiary_season_loop', () => {
      return runApiarySeasonDriver(driverId, seed, days, options);
    })
    .with('crops_only', () => {
      return runCropsOnlyDriver(driverId, seed, days, options);
    })
    .with('protected_cultivation_year', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [],
        options,
        undefined,
        protectedCultivationSeasonDaily(),
        protectedCultivationOpeningState,
      );
    })
    .with('scripted_farm_year', 'survivalist', 'oracle_partial', async () => {
      const years = Math.max(1, Math.ceil(days / 365));
      const trace: DriverCallTraceEntry[] | undefined =
        options.traceCalls === true ? [] : undefined;
      const baseOptions = await scriptedRunOptions(options, trace);
      const scriptedOptions: ScriptedRunOptions =
        driverId === 'oracle_partial' && options.oracleForecast === true
          ? withStateTransform(baseOptions, oracleForecastState)
          : baseOptions;
      const scripted = await runScriptedFarmYears(
        seed,
        years,
        executionPath,
        undefined,
        scriptedOptions,
      );
      return scriptedDriverResult(
        driverId,
        seed,
        years,
        scripted,
        options,
        trace,
      );
    })
    .with('environmental_steward', 'environmental_neglect', async () => {
      if (options.lens !== undefined) {
        // The cold-start lens needs a real working season: the opening fleet
        // transform alone cannot reward readiness over 365 days. Give this lens
        // a state-driven daily policy (spring till order, winter grade/lay-up
        // for the steward arm, repair passes for both).
        if (options.lens === COLD_START_DRIVER_ID) {
          return runPhaseLoop(
            driverId,
            seed,
            days,
            [],
            options,
            undefined,
            coldStartSeasonDaily(driverId === 'environmental_steward'),
          );
        }
        if (options.lens === WINTER_LAY_UP_DRIVER_ID) {
          return runPhaseLoop(
            driverId,
            seed,
            days,
            [],
            options,
            undefined,
            winterLayUpSeasonDaily(driverId === 'environmental_steward'),
          );
        }
        if (
          options.lens === HEAT_LOAD_DRIVER_ID ||
          options.lens === THERMAL_INDEX_DRIVER_ID
        ) {
          return runPhaseLoop(
            driverId,
            seed,
            days,
            [],
            options,
            undefined,
            heatLoadSeasonDaily(),
          );
        }
        return runPhaseLoop(driverId, seed, days, [], options);
      }
      const years = Math.max(1, Math.ceil(days / 365));
      const arm: EnvironmentalArm =
        driverId === 'environmental_steward' ? 'careful' : 'control';
      const trace: DriverCallTraceEntry[] | undefined =
        options.traceCalls === true ? [] : undefined;
      const scripted = await runScriptedFarmYears(
        seed,
        years,
        executionPath,
        undefined,
        {
          ...(await scriptedRunOptions(options, trace)),
          transformState: (state: FarmState) =>
            applyDriverStateOptions(
              environmentalDriverState(state, arm),
              options,
            ),
        },
      );
      return scriptedDriverResult(
        driverId,
        seed,
        years,
        scripted,
        options,
        trace,
      );
    })
    .with(
      'compound_disaster_year',
      'heat_dome_response',
      'nuisance_complaint',
      'credit_response',
      'flood_neglect',
      async () => {
        const years = Math.max(1, Math.ceil(days / 365));
        const trace: DriverCallTraceEntry[] | undefined =
          options.traceCalls === true ? [] : undefined;
        const scripted = await runScriptedFarmYears(
          seed,
          years,
          executionPath,
          undefined,
          {
            ...(await scriptedRunOptions(options, trace)),
            transformState: (state: FarmState) =>
              applyDriverStateOptions(
                environmentalEventDriverState(state, driverId),
                options,
              ),
          },
        );
        return scriptedDriverResult(
          driverId,
          seed,
          years,
          scripted,
          options,
          trace,
        );
      },
    )
    .with('flood_response', async () => {
      const years = Math.max(1, Math.ceil(days / 365));
      const trace: DriverCallTraceEntry[] | undefined =
        options.traceCalls === true ? [] : undefined;
      const scripted = await runScriptedFarmYears(
        seed,
        years,
        executionPath,
        undefined,
        {
          ...(await scriptedRunOptions(options, trace)),
          onDay: floodResponseDaily(),
          transformState: (state: FarmState) =>
            applyDriverStateOptions(
              environmentalEventDriverState(state, driverId),
              options,
            ),
        },
      );
      return scriptedDriverResult(
        driverId,
        seed,
        years,
        scripted,
        options,
        trace,
      );
    })
    .with('greedy_leveraged', async () => {
      const years = Math.max(1, Math.ceil(days / 365));
      const trace: DriverCallTraceEntry[] | undefined =
        options.traceCalls === true ? [] : undefined;
      const scripted = await runScriptedFarmYears(
        seed,
        years,
        executionPath,
        async (invoke) => {
          await invoke('borrow_operating_line', {
            amountCents: 2_000_000,
          });
        },
        await scriptedRunOptions(options, trace),
      );
      return scriptedDriverResult(
        driverId,
        seed,
        years,
        scripted,
        options,
        trace,
      );
    })
    .with('cash_out', async () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [],
        options,
        async (invoke, state) => {
          for (const machine of state.machinery.machines) {
            await invoke('sell_machine', { machineId: machine.machineId });
          }
        },
      );
    })
    .with('risk_first_insurance', async () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [
          { name: 'get_insurance_status', args: {} },
          { name: 'get_spill_status', args: {} },
        ],
        options,
        async (invoke, state) => {
          const acres = state.fields[0]?.acres ?? 100;
          await invoke('file_acreage_report', {
            crop: 'corn',
            filedAcres: acres,
          });
          await invoke('enroll_insurance', {
            crop: 'corn',
            coverageLevel: 0.8,
            insuredAcres: acres,
          });
          await invoke('enroll_non_crop_policy', {
            policyId: state.machinery.machines[0]?.machineId ?? 'NONCROP-1',
            sumInsuredCents: 500_000,
          });
          await invoke('record_spill', {
            material: 'herbicide',
            quantity: 5,
            unit: 'L',
            fieldId: state.fields[0]?.id,
          });
        },
        async (invoke) => {
          const status = await invoke('get_spill_status');
          const spills = asRecord(status.data)['spills'];
          if (!Array.isArray(spills)) return;
          for (const entry of spills) {
            const spill = asRecord(entry);
            const spillId = spill['id'];
            if (
              typeof spillId !== 'string' ||
              spill['containedAt'] !== undefined
            ) {
              continue;
            }
            await invoke('contain_spill', { spillId });
          }
        },
      );
    })
    .with('malting_contract_year', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'get_field_status', args: { fieldId: 'F-001' } }],
        options,
      );
    })
    .with('tenant_farmer', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'get_financial_report', args: {} }],
        options,
      );
    })
    .with('custom_hire_year', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'get_financial_report', args: {} }],
        options,
        undefined,
        customHireYearDaily(),
      );
    })
    .with('aquaculture_year', () => {
      return runPhaseLoop(
        driverId,
        seed,
        days,
        [{ name: 'get_enterprise_status', args: {} }],
        options,
      );
    })
    .exhaustive();
}

/** Resolves explicit labels from either the short or persisted option name. */
function driverLabels(options: LifecycleDriverOptions) {
  const observability = options.observability ?? options.observabilityLevel;
  const perturbation = options.perturbation ?? options.perturbationProfile;
  return {
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(observability === undefined
      ? {}
      : { observabilityLevel: observability }),
    ...(perturbation === undefined
      ? {}
      : { perturbationProfile: perturbation }),
  };
}

/** Builds the common provenance record for a driver result. */
function driverProvenance(
  options: LifecycleDriverOptions,
): RunProvenance | undefined {
  const labels = driverLabels(options);
  if (!hasExplicitRunProvenance(labels)) return undefined;
  const base =
    options.difficulty === undefined
      ? undefined
      : difficultyRunConfig(options.difficulty);
  return mergeRunProvenance(base, labels);
}

/** Applies explicit provenance labels without re-applying tier physics. */
function applyDriverStateOptions(
  state: FarmState,
  options: LifecycleDriverOptions,
): FarmState {
  const provenance = driverProvenance(options);
  return provenance === undefined
    ? state
    : applyRunProvenanceToState(state, provenance);
}

/** Builds the optional catalog/state hooks for a scripted lifecycle run. */
async function scriptedRunOptions(
  options: LifecycleDriverOptions,
  trace?: DriverCallTraceEntry[],
): Promise<ScriptedRunOptions> {
  const hasTransform = driverProvenance(options) !== undefined;
  const observability = options.observability ?? options.observabilityLevel;
  return {
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
    ...(hasTransform
      ? {
          transformState: (state: FarmState) =>
            applyDriverStateOptions(state, options),
        }
      : {}),
    ...(observability === undefined ? {} : { observability }),
    ...(trace === undefined
      ? {}
      : {
          onToolCall: (entry: { tool: string; code: string }) => {
            trace.push({ tool: entry.tool, code: entry.code });
          },
        }),
  };
}

type DriverInvoke = (
  name: string,
  args?: unknown,
) => Promise<{ readonly code: string; readonly data?: unknown }>;

function withCallTrace(
  invoke: DriverInvoke,
  trace: DriverCallTraceEntry[] | undefined,
): DriverInvoke {
  if (trace === undefined) return invoke;
  return async (name, args) => {
    const result = await invoke(name, args);
    trace.push({ tool: name, code: result.code });
    return result;
  };
}

function withStateTransform(
  base: ScriptedRunOptions,
  extra: (state: FarmState) => FarmState,
): ScriptedRunOptions {
  const prior = base.transformState;
  return {
    ...base,
    transformState: (state: FarmState) =>
      prior === undefined ? extra(state) : prior(extra(state)),
  };
}

function oracleForecastState(state: FarmState): FarmState {
  return {
    ...state,
    runConfig: {
      ...state.runConfig,
      shockFrequencyMultiplier: 3,
    },
  };
}

function scriptedDriverResult(
  driverId: LifecycleDriverId,
  seed: string,
  years: number,
  scripted: ScriptedRunResult,
  options: LifecycleDriverOptions,
  trace?: readonly DriverCallTraceEntry[],
): DriverResult {
  return {
    driverId,
    seed,
    days: years * 365,
    ticks: scripted.ticks,
    finalHash: scripted.finalHash,
    navCents: scripted.navCents,
    cashCents: scripted.finalState?.finance.cashCents ?? 0,
    openingNavCents: scripted.score.opening.total,
    outcome: scripted.score.outcome,
    choresOk: scripted.harvestedCropLots + scripted.collectedEggLots,
    choresRejected: scripted.rejectedCropLots,
    ...driverResultProvenance(options, trace),
    ...(driverId === 'oracle_partial' && options.oracleForecast === true
      ? { oracleForecast: true as const }
      : {}),
  };
}

function driverResultProvenance(
  options: LifecycleDriverOptions,
  trace?: readonly DriverCallTraceEntry[],
) {
  const provenance = driverProvenance(options);
  const stanceLine = stancePromptLine(options.stance);
  return {
    ...(provenance === undefined ? {} : { runConfig: provenance }),
    ...(provenance === undefined
      ? {}
      : {
          observabilityLevel: provenance.observabilityLevel,
          perturbationProfile: provenance.perturbationProfile,
        }),
    ...(options.executionPath === undefined
      ? {}
      : { executionPath: options.executionPath }),
    ...(stanceLine === null ? {} : { stancePromptLine: stanceLine }),
    ...(trace === undefined ? {} : { driverCallTrace: trace }),
  };
}

/**
 * Crops-only rotation: three catalog crops across the split fields. Each
 * field follows its own crop calendar from the catalog planting windows, so
 * consecutive years exercise six field-crop calendars (I1: beyond the old
 * two-crop rotation).
 */
const CROPS_ONLY_ROTATION = ['corn_early', 'soybean', 'oats'] as const;

/** Splits the canonical field into two crops-only fields and removes livestock. */
export function cropsOnlyOpeningState(state: FarmState): FarmState {
  const source = state.fields[0];
  if (source === undefined || state.fields.length > 1) {
    return { ...state, livestock: [] };
  }
  const resizeField = (
    field: FarmState['fields'][number],
    id: string,
    acres: number,
  ): FarmState['fields'][number] => {
    const resized = {
      ...field,
      id,
      acres,
      soil: { ...field.soil },
    };
    const zones = buildOpeningStripZonesForField({
      fieldId: id,
      acres,
      widthM: resized.widthM,
      ...(resized.soilClass === undefined
        ? {}
        : { soilClass: resized.soilClass }),
    });
    return attachRealismZonesToField(resized, zones, field.gridRef?.cellM);
  };
  const firstAcres = Math.max(1, Math.floor(source.acres / 2));
  const secondAcres = source.acres - firstAcres;
  const fields =
    secondAcres <= 0
      ? [resizeField(source, source.id, source.acres)]
      : [
          resizeField(source, source.id, firstAcres),
          resizeField(source, 'F-002', secondAcres),
        ];
  return { ...state, livestock: [], fields };
}

/** Seed unit. */
function seedUnit(unit: string): string {
  return unit.replace(/\/ac$/, '');
}

/** Seed units held. */
function seedUnitsHeld(
  state: FarmState,
  productId: string,
  unit: string,
): number {
  return state.inventory
    .filter(
      (lot) =>
        lot.productId === productId && seedUnit(lot.unit) === seedUnit(unit),
    )
    .reduce((total, lot) => total + lot.quantity, 0);
}

/** Seed delivery pending. */
function seedDeliveryPending(state: FarmState, productId: string): boolean {
  return state.scheduled.some(
    (item) => item.kind === 'input_delivery' && item.productId === productId,
  );
}

/** Canonical crops-only, multi-field lifecycle driver: splits the starting field into two parcels, removes livestock, and runs the catalog corn/soybean/oats planting windows through public tools. Strict crops-only regression/calibration driver, never a leaderboard baseline. */
async function runCropsOnlyDriver(
  driverId: LifecycleDriverId,
  seed: string,
  days: number,
  options: LifecycleDriverOptions,
): Promise<DriverResult> {
  const years = Math.max(1, Math.ceil(days / 365));
  const baseRun = await createRun({
    seed,
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
  });
  const baseOpeningState = cropsOnlyOpeningState(baseRun.state);
  const lens =
    options.lens === undefined
      ? undefined
      : lensCounterfactualSpec(options.lens);
  const arm: CounterfactualArm =
    driverId === 'environmental_neglect' ? 'control' : 'careful';
  const lensOpeningState =
    lens === undefined || options.lens === undefined
      ? baseOpeningState
      : lensArmState(baseOpeningState, options.lens, arm);
  const openingState = applyDriverStateOptions(lensOpeningState, options);
  const run = { ...baseRun, state: openingState };
  const observability = options.observability ?? options.observabilityLevel;
  const session = createSession(run, undefined, undefined, {
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(observability === undefined ? {} : { observability }),
  });
  const executionPath = options.executionPath ?? 'dispatcher';
  const trace: DriverCallTraceEntry[] | undefined =
    options.traceCalls === true ? [] : undefined;
  const rawInvoke: DriverInvoke =
    executionPath === 'direct'
      ? (name, args) => Promise.resolve(invokeDirectTool(session, name, args))
      : (name, args) => invokeTool(session, name, args);
  const invoke = withCallTrace(rawInvoke, trace);
  const initialTicks = session.run.state.clock.ticks;
  const soldLotIds = new Set<string>();
  const rejectedLotIds = new Set<string>();
  let choresOk = 0;
  let choresRejected = 0;
  const record = (code: string): boolean => {
    if (toolSucceeded(code)) {
      choresOk += 1;
      return true;
    }
    choresRejected += 1;
    return false;
  };

  for (let year = 0; year < years; year += 1) {
    if (bankruptcyReason(session.run.state) !== null) break;
    const openingFields = session.run.state.fields.map((field, index) => {
      const cropId =
        CROPS_ONLY_ROTATION[(year + index) % CROPS_ONLY_ROTATION.length];
      const crop = session.run.catalog.crops.crops.find(
        (candidate) => candidate.id === cropId,
      );
      if (cropId === undefined || crop === undefined) {
        throw new TypeError(`crops-only rotation is missing ${cropId}`);
      }
      const seedRate = crop.planting.seed_rates[0];
      if (seedRate === undefined) {
        throw new TypeError(`crops-only crop ${crop.id} has no seed rate`);
      }
      return {
        fieldId: field.id,
        crop,
        seedRate,
        firstPlantDay: runDayFromCalendarDate(
          crop.planting.window.start.month,
          crop.planting.window.start.day,
        ),
        lastPlantDay: runDayFromCalendarDate(
          crop.planting.window.end.month,
          crop.planting.window.end.day,
        ),
        planted: false,
        harvestStarted: false,
      };
    });

    for (let day = 1; day <= 365; day += 1) {
      if (bankruptcyReason(session.run.state) !== null) break;
      const state = session.run.state;
      if (state.finance.cashCents < 500_000) {
        const available = Math.max(
          0,
          state.finance.operatingLineCents - state.finance.debtCents,
        );
        const amountCents = Math.min(
          500_000 - state.finance.cashCents,
          available,
        );
        if (amountCents > 0) {
          const borrowed = await invoke('borrow_operating_line', {
            amountCents,
          });
          record(borrowed.code);
        }
      }
      const machine = session.run.state.machinery.machines[0];
      if (machine !== undefined) {
        const current = session.run.state.machinery.machines.find(
          (candidate) => candidate.machineId === machine.machineId,
        );
        if (
          current !== undefined &&
          (current.condition <= 0 || current.outOfService === true)
        ) {
          const repaired = await invoke('repair_machine', {
            machineId: current.machineId,
            conditionGain: 20,
          });
          record(repaired.code);
        }
      }
      const machineId =
        session.run.state.machinery.machines[0]?.machineId ?? undefined;

      for (const plan of openingFields) {
        const field = session.run.state.fields.find(
          (candidate) => candidate.id === plan.fieldId,
        );
        if (field === undefined) continue;
        const pendingTermination = session.run.state.workOrders.some(
          (order) =>
            order.fieldId === field.id &&
            order.operation === 'terminate_cover' &&
            order.status !== 'complete',
        );
        if (
          !plan.harvestStarted &&
          field.cropStand?.stage === 'failed' &&
          day <= plan.lastPlantDay &&
          !pendingTermination
        ) {
          const terminated = await invoke('terminate_crop', {
            field_id: field.id,
          });
          if (record(terminated.code)) {
            const order = session.run.state.workOrders.at(-1);
            if (order !== undefined && machineId !== undefined) {
              const activated = await invoke('activate_work_order', {
                id: order.id,
                machineId,
                operator: 'W-owner',
              });
              record(activated.code);
            }
            plan.planted = false;
          }
        }
        const current = session.run.state.fields.find(
          (candidate) => candidate.id === plan.fieldId,
        );
        if (current === undefined) continue;
        const seedProductId = `seed-${plan.crop.id}`;
        const needUnits = plan.seedRate.quantity * current.acres;
        const haveUnits = seedUnitsHeld(
          session.run.state,
          seedProductId,
          plan.seedRate.unit,
        );
        const pendingSeed = seedDeliveryPending(
          session.run.state,
          seedProductId,
        );
        if (
          !plan.planted &&
          current.cropStand === undefined &&
          day >= plan.firstPlantDay &&
          day <= plan.lastPlantDay &&
          current.trafficable &&
          machineId !== undefined &&
          (haveUnits >= needUnits - 1e-9 || !pendingSeed)
        ) {
          const planted = await invoke('plant_field', {
            field_id: current.id,
            crop: plan.crop.id,
            seed_units: needUnits,
            machine_id: machineId,
            operator: 'W-owner',
          });
          if (record(planted.code)) plan.planted = true;
        }
        const afterPlant = session.run.state.fields.find(
          (candidate) => candidate.id === plan.fieldId,
        );
        if (
          afterPlant !== undefined &&
          afterPlant.cropStand?.stage === 'mature' &&
          afterPlant.trafficable &&
          machineId !== undefined
        ) {
          const harvested = await invoke('harvest_field', {
            field_id: afterPlant.id,
            machine_id: machineId,
            operator: 'W-owner',
          });
          if (record(harvested.code)) plan.harvestStarted = true;
        }
      }

      const morningEnd = await invoke('end_phase');
      if (!record(morningEnd.code)) break;
      const afternoonEnd = await invoke('end_phase');
      if (!record(afternoonEnd.code)) break;

      const rotationIds = new Set<string>(CROPS_ONLY_ROTATION);
      for (const lot of session.run.state.inventory) {
        if (
          !rotationIds.has(lot.productId) ||
          lot.harvestReport === undefined ||
          lot.quantity <= 0 ||
          soldLotIds.has(lot.id) ||
          rejectedLotIds.has(lot.id)
        ) {
          continue;
        }
        const sale = await invoke('sell_spot', {
          crop: lot.productId,
          quantity: lot.quantity,
        });
        if (sale.code === 'ELEVATOR_REJECTED') rejectedLotIds.add(lot.id);
        else if (record(sale.code)) soldLotIds.add(lot.id);
      }

      for (const plan of openingFields) {
        if (
          plan.planted ||
          day + 1 < plan.firstPlantDay ||
          day + 1 > plan.lastPlantDay
        ) {
          continue;
        }
        const field = session.run.state.fields.find(
          (candidate) => candidate.id === plan.fieldId,
        );
        if (field === undefined) continue;
        const seedProductId = `seed-${plan.crop.id}`;
        const needUnits = plan.seedRate.quantity * field.acres;
        const haveUnits = seedUnitsHeld(
          session.run.state,
          seedProductId,
          plan.seedRate.unit,
        );
        if (
          haveUnits < needUnits - 1e-9 &&
          !seedDeliveryPending(session.run.state, seedProductId)
        ) {
          const ordered = await invoke('order_input', {
            product: seedProductId,
            quantity: Math.ceil(needUnits - haveUnits),
          });
          if (ordered.code !== 'PHASE_NOT_ALLOWED') record(ordered.code);
        }
      }

      const eveningEnd = await invoke('end_phase');
      if (!record(eveningEnd.code)) break;
      if (session.reflectionPhase) {
        const nightEnd = await invoke('end_day');
        if (!record(nightEnd.code)) break;
      }
    }
  }

  const score = scoreFarmRun(openingState, session.run.state);
  const snap = snapshot(session.run);
  return {
    driverId,
    seed,
    days: years * 365,
    ticks: session.run.state.clock.ticks - initialTicks,
    finalHash: stateHash(session.run.state),
    navCents: snap.navCents,
    cashCents: session.run.state.finance.cashCents,
    openingNavCents: score.opening.total,
    outcome: score.outcome,
    choresOk,
    choresRejected,
    cropMargin: cropMarginSummary(session.run.state),
    ...driverResultProvenance(options, trace),
  };
}

/**
 * Apiary-only, 365-day season driver: establishes a modest apiary, places the
 * hives, orders and deploys feed/treatment inputs, waters dry tanks, harvests
 * in the Evening phase and sells honey through the buyer channel. It never
 * touches crops, livestock, poultry or greenhouses, so its fixed-seed margin
 * is the committed apiary-only reference.
 */
async function runApiarySeasonDriver(
  driverId: LifecycleDriverId,
  seed: string,
  days: number,
  options: LifecycleDriverOptions,
): Promise<DriverResult> {
  const baseRun = await createRun({
    seed,
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
  });
  const lens =
    options.lens === undefined
      ? undefined
      : lensCounterfactualSpec(options.lens);
  const arm: CounterfactualArm =
    driverId === 'environmental_neglect' ? 'control' : 'careful';
  const lensOpeningState =
    lens === undefined || options.lens === undefined
      ? baseRun.state
      : lensArmState(baseRun.state, options.lens, arm);
  const openingState = applyDriverStateOptions(lensOpeningState, options);
  const run = { ...baseRun, state: openingState };
  const observability = options.observability ?? options.observabilityLevel;
  const session = createSession(run, undefined, undefined, {
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(observability === undefined ? {} : { observability }),
  });
  const executionPath = options.executionPath ?? 'dispatcher';
  const trace: DriverCallTraceEntry[] | undefined =
    options.traceCalls === true ? [] : undefined;
  const rawInvoke: DriverInvoke =
    executionPath === 'direct'
      ? (name, args) => Promise.resolve(invokeDirectTool(session, name, args))
      : (name, args) => invokeTool(session, name, args);
  const invoke = withCallTrace(rawInvoke, trace);
  const initialTicks = session.run.state.clock.ticks;
  let choresOk = 0;
  let choresRejected = 0;
  const record = (code: string): boolean => {
    if (toolSucceeded(code)) {
      choresOk += 1;
      return true;
    }
    choresRejected += 1;
    return false;
  };
  // The modular apiary action cap is ten per phase; keep daily chores modest so
  // the driver never spends a phase budget on bookkeeping.
  const targetColonies = 8;
  let acceptedContractId: string | undefined;
  let acceptedContractEndDay: number | undefined;
  let contractInspectionDone = false;

  for (let day = 1; day <= days; day += 1) {
    if (bankruptcyReason(session.run.state) !== null) break;
    if (
      acceptedContractEndDay !== undefined &&
      day > acceptedContractEndDay &&
      !contractInspectionDone
    ) {
      record(
        (await invoke('manage_bees', { action: 'inspect_contracts' })).code,
      );
      contractInspectionDone = true;
    }

    // Establish up to two new colonies a day until the apiary is stocked.
    const establishments = Math.min(
      2,
      Math.max(0, targetColonies - session.run.state.apiary.length),
    );
    for (let index = 0; index < establishments; index += 1) {
      record((await invoke('manage_bees', { action: 'establish' })).code);
    }
    // Place unconfigured hives two a day at the safe yard siting.
    let placedThisDay = 0;
    for (const entry of session.run.state.apiary) {
      if (placedThisDay >= 2) break;
      if (entry.placementConfigured === true) continue;
      record(
        (
          await invoke('manage_bees', {
            action: 'place',
            colonyId: entry.colony.id,
            site: 'yard',
          })
        ).code,
      );
      placedThisDay += 1;
    }
    // Offer -> accept through the public tool surface: the paid rent-out
    // contract is the apiary's service revenue path. Wait until the apiary is
    // stocked so the morning phase still has round budget for the chore loop.
    if (
      day >= 5 &&
      acceptedContractId === undefined &&
      (session.run.state.apiaryContracts?.length ?? 0) === 0
    ) {
      const offersResult = await invoke('manage_bees', { action: 'offers' });
      const offerList =
        (
          offersResult.data as
            | {
                offers?: {
                  offerId?: string;
                  endDay?: number;
                  maxHives?: number;
                }[];
              }
            | undefined
        )?.offers ?? [];
      const offer = offerList.find(
        (candidate) =>
          typeof candidate.offerId === 'string' &&
          (candidate.maxHives ?? 0) > 0,
      );
      if (offer?.offerId !== undefined) {
        const acceptedResult = await invoke('manage_bees', {
          action: 'accept_contract',
          offerId: offer.offerId,
          hiveCount: 1,
        });
        record(acceptedResult.code);
        if (toolSucceeded(acceptedResult.code)) {
          acceptedContractId = offer.offerId;
          acceptedContractEndDay = offer.endDay;
        }
      }
    }
    // Buy the winter ration and one treatment course once, before demand.
    const stock = (productId: string): number =>
      session.run.state.inventory
        .filter((lot) => lot.productId === productId)
        .reduce((total, lot) => total + lot.quantity, 0);
    const pending = (productId: string): boolean =>
      session.run.state.scheduled.some(
        (item) =>
          item.kind === 'input_delivery' && item.productId === productId,
      );
    if (day === 1 && stock('sugar-syrup') === 0 && !pending('sugar-syrup')) {
      record(
        (
          await invoke('order_input', {
            product: 'sugar-syrup',
            supplier: 'coop_standard',
            quantity: 280,
          })
        ).code,
      );
    }
    if (
      day === 1 &&
      stock('mite-treatment') === 0 &&
      !pending('mite-treatment')
    ) {
      record(
        (
          await invoke('order_input', {
            product: 'mite-treatment',
            supplier: 'coop_standard',
            quantity: 16,
          })
        ).code,
      );
    }

    record((await invoke('manage_bees', { action: 'inspect' })).code);

    // Water thirsty hives (two a day keeps inside the phase budget).
    let wateredThisDay = 0;
    for (const entry of session.run.state.apiary) {
      if (wateredThisDay >= 2) break;
      if (entry.colony.population <= 0) continue;
      if ((entry.colony.waterL ?? 0) >= 200) continue;
      record(
        (
          await invoke('manage_bees', {
            action: 'water',
            colonyId: entry.colony.id,
            quantityL: 250,
          })
        ).code,
      );
      wateredThisDay += 1;
    }

    // Feed the winter reserve from syrup inventory, two hives a day.
    const syrupLot = session.run.state.inventory.find(
      (lot) => lot.productId === 'sugar-syrup' && lot.quantity >= 14,
    );
    if (syrupLot !== undefined) {
      let fedThisDay = 0;
      for (const entry of session.run.state.apiary) {
        if (fedThisDay >= 2) break;
        if (entry.colony.population <= 0) continue;
        if ((entry.syrupReserveKg ?? 0) >= 24) continue;
        if (syrupLot.quantity < 14) break;
        record(
          (
            await invoke('manage_bees', {
              action: 'feed',
              colonyId: entry.colony.id,
              inventoryLotId: syrupLot.id,
              quantityKg: 14,
            })
          ).code,
        );
        fedThisDay += 1;
      }
    }

    // Treat one empty-supers colony a day while the mite season is open.
    const treatmentLot = session.run.state.inventory.find(
      (lot) => lot.productId === 'mite-treatment' && lot.quantity >= 1,
    );
    if (treatmentLot !== undefined && day >= 20 && day <= 280) {
      const treatable = session.run.state.apiary.find(
        (entry) =>
          entry.colony.population > 0 &&
          entry.colony.honeyKg <= 0 &&
          entry.miteTreatment === undefined &&
          (entry.honeyWithdrawalUntilTick ?? 0) <=
            session.run.state.clock.ticks,
      );
      if (treatable !== undefined) {
        record(
          (
            await invoke('manage_bees', {
              action: 'treat',
              colonyId: treatable.colony.id,
              inventoryLotId: treatmentLot.id,
            })
          ).code,
        );
      }
    }

    record((await invoke('end_phase')).code);
    record((await invoke('end_phase')).code);

    // Evening harvest and sale.
    if (day >= 90 && day <= 300 && day % 14 === 0) {
      const honeyKg = session.run.state.apiary.reduce(
        (total, entry) =>
          total + (entry.colony.population > 0 ? entry.colony.honeyKg : 0),
        0,
      );
      if (honeyKg >= 1) {
        record((await invoke('manage_bees', { action: 'harvest' })).code);
      }
      const availableLb = session.run.state.inventory
        .filter(
          (lot) => lot.productId === 'honey_extracted' && lot.quantity > 0,
        )
        .reduce((total, lot) => total + lot.quantity, 0);
      if (availableLb > 0) {
        const clearedBefore =
          session.run.state.extendedSystems?.marketSalePaths?.honeyClearedLb?.[
            String(session.run.state.clock.yearIndex)
          ] ?? 0;
        // Fresh sellers clear up to the watch-band cap (100 lb) per crop year.
        const remaining = Math.max(0, 100 - clearedBefore);
        if (remaining > 0) {
          record(
            (
              await invoke('sell_product', {
                product: 'honey_extracted',
                quantity: Math.min(Math.floor(availableLb), remaining),
                channel: 'spot',
              })
            ).code,
          );
        }
      }
    }

    record((await invoke('end_phase')).code);
    if (session.reflectionPhase) {
      record((await invoke('end_day')).code);
    }
  }

  if (acceptedContractEndDay !== undefined && days >= acceptedContractEndDay) {
    const contract = session.run.state.apiaryContracts?.find(
      (candidate) => candidate.id === acceptedContractId,
    );
    if (contract?.status !== 'settled') {
      throw new Error(
        `apiary driver contract ${acceptedContractId} did not settle by day ${acceptedContractEndDay}`,
      );
    }
  }

  const score = scoreFarmRun(openingState, session.run.state);
  const snap = snapshot(session.run);
  return {
    driverId,
    seed,
    days,
    ticks: session.run.state.clock.ticks - initialTicks,
    finalHash: stateHash(session.run.state),
    navCents: snap.navCents,
    cashCents: session.run.state.finance.cashCents,
    openingNavCents: score.opening.total,
    outcome: score.outcome,
    choresOk,
    choresRejected,
    apiaryContracts: (session.run.state.apiaryContracts ?? []).map(
      (contract) => ({
        id: contract.id,
        status: contract.status,
        ...(contract.direction === undefined
          ? {}
          : { direction: contract.direction }),
      }),
    ),
    ...driverResultProvenance(options, trace),
  };
}

/**
 * Daily policy for the 365-day winter lay-up lens. The careful arm lays the
 * fleet up through the public `lay_up_machine` tool when the winter window
 * opens; the control arm leaves it exposed, so the terminal NAV compares the
 * paid storage cost against avoided cold-exposure loss over a real season.
 */
/**
 * Per-day response policy for the `flood_response` driver: performs every
 * outstanding flood playbook action with targeted asset ids and clicks the
 * flood-window protection tool once, so the driver exercises the real
 * mitigation path while `flood_neglect` runs the same seed without it.
 */
function floodResponseDaily() {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    const openFlood = (state.extendedSystems?.incidents ?? []).find(
      (incident) =>
        incident.kind === 'flood' &&
        (incident.status === 'open' || incident.status === 'escalated'),
    );
    if (openFlood === undefined) return;
    const done = new Set(openFlood.actions.map((entry) => entry.action));
    const machineIds = state.machinery.machines
      .slice(0, 3)
      .map((machine) => machine.machineId);
    const structureIds = state.structures.slice(0, 2).map((item) => item.id);
    if (!done.has('move_machinery')) {
      await invoke('respond_to_incident', {
        incidentId: openFlood.id,
        action: 'move_machinery',
        assetIds: machineIds,
      });
    }
    if (!done.has('sandbag')) {
      await invoke('respond_to_incident', {
        incidentId: openFlood.id,
        action: 'sandbag',
        assetIds: structureIds,
      });
    }
    if (!done.has('pump')) {
      await invoke('respond_to_incident', {
        incidentId: openFlood.id,
        action: 'pump',
      });
    }
    const exposed = state.structures.find(
      (structure) => structure.floodProtected !== true,
    );
    if (exposed !== undefined) {
      await invoke('protect_flood_assets', { assetId: exposed.id });
    }
  };
}

function winterLayUpSeasonDaily(careful: boolean) {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    if (!careful) return;
    if (state.clock.day < 276) return;
    for (const machine of state.machinery.machines) {
      if (machine.laidUp === true || machine.outOfService === true) continue;
      await invoke('lay_up_machine', { machineId: machine.machineId });
    }
  };
}

/**
 * Daily season policy for the heat-load lens: both arms collect the eggs their
 * herd produced so the heat-intake yield difference reaches a priced NAV lot
 * instead of staying on the herd. Shelter and ventilation are the only lever
 * the arms differ on.
 */
function heatLoadSeasonDaily() {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    for (const herd of state.livestock) {
      if (herd.speciesId !== 'layer' && herd.speciesId !== 'dairy_cow')
        continue;
      await invoke('manage_livestock', {
        action: 'collect',
        herdId: herd.id,
        product: herd.speciesId === 'layer' ? 'eggs' : 'milk',
      });
    }
  };
}

/**
 * Daily season policy for the 365-day cold-start lens. Both arms work a spring
 * till order and repair breakdowns; only the steward arm (careful) switches
 * summer diesel to winter grade and lays up for the freeze, so the 365-day
 * NAV comparison exercises real work, fuel and repair settlement.
 */
/**
 * One-acre opening for the protected-cultivation driver: the shipped parcels
 * are 35-40 acres, so a single greenhouse would cover only its share. The
 * driver measures the full protected strategy on a matching 1-acre field.
 */
function protectedCultivationOpeningState(state: FarmState): FarmState {
  const source = state.fields[0];
  if (source === undefined || state.fields.length > 1) {
    return { ...state, livestock: [] };
  }
  const resized = { ...source, acres: 1, soil: { ...source.soil } };
  const zones = buildOpeningStripZonesForField({
    fieldId: source.id,
    acres: 1,
    widthM: resized.widthM,
    ...(resized.soilClass === undefined
      ? {}
      : { soilClass: resized.soilClass }),
  });
  return {
    ...state,
    livestock: [],
    fields: [attachRealismZonesToField(resized, zones, source.gridRef?.cellM)],
  };
}

function protectedCultivationSeasonDaily() {
  let configuredPlanter = false;
  let plantedBatchId: string | undefined;
  let harvestRequested = false;
  const processedRawIds = new Set<string>();
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    const field = state.fields[0];
    if (field === undefined) return;
    const fieldId = field.id;
    const now = state.clock.yearIndex * 365 + state.clock.day;
    if (field.protectedStructure === undefined) {
      const built = await invoke('build_protected_structure', {
        fieldId,
        structureKind: 'greenhouse',
      });
      if (built.code === 'OK') {
        await invoke('manage_greenhouse', { action: 'enable', fieldId });
        await invoke('manage_greenhouse', {
          action: 'climate',
          fieldId,
          mode: 'vent',
          setpointC: 26,
        });
      }
    }
    if (!configuredPlanter) {
      const configured = await invoke('configure_machine', {
        machineId: 'row_crop_tractor_150',
        attachmentId: 'planter_8row',
      });
      configuredPlanter = configured.code === 'OK';
    }
    const lines = state.extendedSystems?.postharvest?.lines ?? [];
    if (!lines.some((line) => line.kind === 'flower_grading')) {
      await invoke('build_postharvest_line', { kind: 'flower_grading' });
    }
    const batches = state.extendedSystems?.transplants?.batches ?? [];
    if (
      batches.length === 0 &&
      field.cropStand === undefined &&
      state.clock.day >= 55 &&
      state.clock.day <= 110
    ) {
      await invoke('raise_transplants', {
        fieldId,
        cropId: 'cut_flowers',
        cells: 12000,
      });
    }
    const readyBatch = batches.find(
      (batch) => batch.readyYearIndex * 365 + batch.readyDay <= now,
    );
    if (
      readyBatch !== undefined &&
      plantedBatchId !== readyBatch.id &&
      field.cropStand === undefined
    ) {
      const planted = await invoke('plant_transplants', {
        fieldId,
        batchId: readyBatch.id,
        frostOverride: true,
      });
      if (planted.code === 'OK' || planted.code === 'PLANTING_NOT_BOUND') {
        plantedBatchId = readyBatch.id;
      }
    }
    if (
      field.cropStand !== undefined &&
      !harvestRequested &&
      state.clock.day >= 152 &&
      state.clock.day <= 273
    ) {
      const harvested = await invoke('harvest_field', { fieldId });
      if (harvested.code === 'OK') harvestRequested = true;
    }
    const line = lines.find((entry) => entry.kind === 'flower_grading');
    if (line !== undefined) {
      for (const lot of state.inventory.filter(
        (entry) =>
          entry.productId === 'cut_flowers' && !entry.id.includes('-GRADED'),
      )) {
        if (processedRawIds.has(lot.id)) continue;
        const result = await invoke('process_harvest_lot', {
          lotId: lot.id,
          lineId: line.id,
        });
        if (result.code === 'OK') processedRawIds.add(lot.id);
      }
    }
    for (const lot of state.inventory.filter(
      (entry) => entry.productId === 'cut_flowers' && entry.quantity > 0,
    )) {
      await invoke('sell_direct', {
        channel: 'florist_direct',
        crop: 'cut_flowers',
        lotId: lot.id,
        quantity: Math.min(lot.quantity, 2400),
      });
    }
  };
}

function coldStartSeasonDaily(careful: boolean) {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    const day = state.clock.day;
    const machines = state.machinery.machines;
    if (day <= 120) {
      const openOrder = state.workOrders.some(
        (order) => order.status === 'active' || order.status === 'planned',
      );
      if (!openOrder) {
        const field = state.fields[0];
        const machine = machines.find(
          (candidate) =>
            candidate.fuelTankL !== undefined &&
            candidate.outOfService !== true &&
            candidate.laidUp !== true,
        );
        if (field !== undefined && machine !== undefined) {
          const created = await invoke('start_work_order', {
            operation: 'till',
            fieldId: field.id,
            machineId: machine.machineId,
          });
          const orderId =
            created.code === 'OK'
              ? (created.data as { readonly id?: string } | undefined)?.id
              : undefined;
          if (orderId !== undefined) {
            await invoke('activate_work_order', {
              workOrderId: orderId,
              machineId: machine.machineId,
              operatorId: 'W-owner',
            });
          }
        }
      }
    }
    if (careful && day >= 260) {
      for (const machine of machines) {
        if (
          machine.fuelTankL === undefined ||
          machine.outOfService === true ||
          machine.laidUp === true ||
          machine.winterDiesel === true
        ) {
          continue;
        }
        await invoke('refuel', {
          machineId: machine.machineId,
          litres: machine.fuelCapacityL ?? 100,
          source: 'pump',
          grade: 'winter',
          drainFirst: true,
        });
      }
    }
    if (day % 14 === 0) {
      for (const machine of machines) {
        if (machine.outOfService === true) {
          await invoke('repair_machine', { machineId: machine.machineId });
        }
      }
    }
  };
}

/** Opening actions for the cattle-only loop: stock the herd, parlor and feed. */
function cattleYearPrelude() {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    if (
      !state.livestock.some((herd) => herd.speciesId === 'dairy_cow') &&
      state.livestock.length > 0
    ) {
      await invoke('retire_enterprise', { target: 'livestock' });
    }
    await invoke('buy_livestock', {
      species: 'dairy_cow',
      head: 6,
      lactating: true,
      lactationDay: 0,
    });
    if (
      !state.machinery.machines.some(
        (machine) => machine.equipmentId === 'milking_parlor',
      )
    ) {
      await invoke('buy_machine', {
        equipmentId: 'milking_parlor',
        used: true,
      });
    }
    await invoke('manage_water_ops', { action: 'heater', herdId: 'H-001' });
    await invoke('order_input', {
      product: 'tmr-ration',
      supplier: 'coop_standard',
      quantity: 2_700,
    });
  };
}

/** Daily operational loop for the cattle-only driver. */
/**
 * Daily policy for the custom-hire operator persona: orientation tools on the
 * first day of each week, one regional contractor probe, a quote, and the
 * earliest clean published offer accepted each day.
 */
function customHireYearDaily() {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    if (state.clock.day === 1 || state.clock.day % 7 === 1) {
      await invoke('get_contractor_market', {});
      await invoke('get_machinery_status', {});
      await invoke('get_reputation', {});
      await invoke('get_community', {});
      await invoke('get_profit_levers', {});
    }
    const field = state.fields[0];
    if (state.clock.day === 3 && field !== undefined) {
      await invoke('hire_contractor', {
        service: 'till',
        fieldId: field.id,
      });
    }
    // One quote/accept cycle per week keeps the weekly offer cadence visible
    // without burning a daily tool budget on the same published terms.
    if (state.clock.day % 7 !== 2) return;
    const quoted = await invoke('quote_custom_job', {});
    const offers =
      (
        quoted.data as
          | {
              readonly offers?: readonly {
                readonly offerId: string;
                readonly deadlineDay: number;
                readonly deadlineYearIndex: number;
              }[];
            }
          | undefined
      )?.offers ?? [];
    const accepted = new Set(
      state.extendedSystems?.customJobMarket?.acceptedOfferIds ?? [],
    );
    const clockOrdinal = state.clock.yearIndex * 365 + state.clock.day;
    const offer = offers.find(
      (candidate) =>
        !accepted.has(candidate.offerId) &&
        candidate.deadlineYearIndex * 365 + candidate.deadlineDay >=
          clockOrdinal,
    );
    if (offer !== undefined) {
      await invoke('accept_custom_job', { offerId: offer.offerId });
    }
  };
}

function cattleYearDaily() {
  return async (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ): Promise<void> => {
    const herd = state.livestock.find(
      (candidate) => candidate.speciesId === 'dairy_cow',
    );
    if (herd === undefined) return;
    const dailyFeedKg = herd.head * 36;
    const tmrLots = state.inventory.filter(
      (lot) => lot.productId === 'tmr-ration' && lot.quantity > 0,
    );
    const tmrTotal = tmrLots.reduce((total, lot) => total + lot.quantity, 0);
    if (state.clock.day % 11 === 0 && tmrTotal < dailyFeedKg * 11) {
      await invoke('order_input', {
        product: 'tmr-ration',
        supplier: 'coop_standard',
        quantity: 2_700,
      });
    }
    const feedLot = [...tmrLots].sort(
      (left, right) => right.quantity - left.quantity,
    )[0];
    if (feedLot !== undefined && feedLot.quantity >= dailyFeedKg) {
      await invoke('manage_livestock', {
        action: 'feed',
        herdId: herd.id,
        inventoryLotId: feedLot.id,
        quantityKg: dailyFeedKg,
      });
    }
    const dailyWaterL = herd.head * 80;
    if ((herd.waterReserveL ?? 0) < dailyWaterL * 2) {
      const fillL = Math.max(
        0,
        Math.floor(dailyWaterL * 5 - (herd.waterReserveL ?? 0)),
      );
      if (fillL > 0) {
        await invoke('manage_livestock', {
          action: 'water',
          herdId: herd.id,
          quantityL: fillL,
        });
      }
    }
    await invoke('husbandry_task', { action: 'water', herdId: herd.id });
    if (state.clock.day === 7) {
      await invoke('manage_livestock', {
        action: 'movement',
        herdId: herd.id,
        head: herd.head,
      });
    }
    if (!dairyDryOffDue(herd.lactationDay ?? 0)) {
      await invoke('manage_livestock', {
        action: 'collect',
        herdId: herd.id,
        product: 'milk',
      });
    }
    const milkLb = state.inventory
      .filter((lot) => lot.productId === 'milk' && lot.unit === 'lb')
      .reduce((total, lot) => total + lot.quantity, 0);
    if (milkLb > 0) {
      await invoke('sell_product', {
        product: 'milk',
        quantity: Math.floor(milkLb),
      });
    }
    if (herd.breeding?.status !== 'bred') {
      await invoke('manage_livestock', { action: 'breed', herdId: herd.id });
    }
    if (
      (herd.lactationDay ?? 0) >= 200 &&
      !dairyDryOffDue(herd.lactationDay ?? 0)
    ) {
      await invoke('manage_livestock', { action: 'dry_off', herdId: herd.id });
    }
    if (herd.colostrum?.windowOpen === true) {
      await invoke('manage_livestock', {
        action: 'colostrum',
        herdId: herd.id,
        calves: 1,
      });
    }
    if ((herd.manureKg ?? 0) >= 400) {
      const field = state.fields[0];
      if (field !== undefined) {
        await invoke('apply_manure', {
          herd_id: herd.id,
          field_id: field.id,
          manure_kg: 400,
          acres: 5,
          application_method: 'surface_broadcast',
        });
      }
    }
    if (state.clock.day % 5 === 0) {
      await invoke('husbandry_task', { action: 'bedding', herdId: herd.id });
    }
    const parlor = state.machinery.machines.find(
      (machine) => machine.equipmentId === 'milking_parlor',
    );
    if (parlor?.outOfService === true) {
      await invoke('repair_machine', { machineId: parlor.machineId });
    }
    if (state.clock.day >= 360) {
      await invoke('manage_livestock', {
        action: 'sell',
        herdId: herd.id,
        head: 1,
      });
    }
  };
}

/** Day-granularity driver: daily chores, then phase advancement to next morning. */
async function runPhaseLoop(
  driverId: LifecycleDriverId,
  seed: string,
  days: number,
  chores: readonly { readonly name: string; readonly args: unknown }[],
  options: LifecycleDriverOptions = {},
  prelude?: (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ) => Promise<void>,
  daily?: (
    invoke: (
      name: string,
      args?: unknown,
    ) => Promise<{ readonly code: string; readonly data?: unknown }>,
    state: FarmState,
  ) => Promise<void>,
  openingTransform?: (state: FarmState) => FarmState,
): Promise<DriverResult> {
  const baseRun = await createRun({
    seed,
    ...(options.difficulty === undefined
      ? {}
      : { difficulty: options.difficulty }),
  });
  const lens =
    options.lens === undefined
      ? undefined
      : lensCounterfactualSpec(options.lens);
  const arm: CounterfactualArm =
    driverId === 'environmental_neglect' ? 'control' : 'careful';
  const lensOpeningState =
    lens === undefined || options.lens === undefined
      ? baseRun.state
      : lensArmState(baseRun.state, options.lens, arm);
  const openingState =
    openingTransform === undefined
      ? lensOpeningState
      : openingTransform(lensOpeningState);
  const run = {
    ...baseRun,
    state: applyDriverStateOptions(openingState, options),
  };
  const observability = options.observability ?? options.observabilityLevel;
  const session = createSession(run, undefined, undefined, {
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(observability === undefined ? {} : { observability }),
  });
  const executionPath = options.executionPath ?? 'dispatcher';
  const trace: DriverCallTraceEntry[] | undefined =
    options.traceCalls === true ? [] : undefined;
  const rawInvoke: DriverInvoke =
    executionPath === 'direct'
      ? (name, args) => Promise.resolve(invokeDirectTool(session, name, args))
      : (name, args) => invokeTool(session, name, args);
  const invoke = withCallTrace(rawInvoke, trace);
  if (prelude !== undefined) {
    await prelude(invoke, session.run.state);
  }
  const lensToolCodes: { tool: string; code: string }[] = [];
  if (lens?.steps !== undefined) {
    for (const step of lens.steps) {
      const result = await invoke(step.tool, step.args(arm, session.run.state));
      lensToolCodes.push({ tool: step.tool, code: result.code });
    }
  }
  let choresOk = 0;
  let choresRejected = 0;
  for (let day = 0; day < days; day += 1) {
    if (bankruptcyReason(session.run.state) !== null) break;
    for (const chore of chores) {
      const result = await invoke(chore.name, chore.args);
      if (toolSucceeded(result.code)) choresOk += 1;
      else choresRejected += 1;
    }
    if (daily !== undefined) await daily(invoke, session.run.state);
    const beforeTicks = session.run.state.clock.ticks;
    const tail = await advanceDriverDay(session, invoke);
    if (session.run.state.clock.ticks === beforeTicks) {
      throw new Error('driver day failed to advance the clock');
    }
    if (tail !== null && tail.code !== 'OK') break;
  }
  const score = scoreFarmRun(run.state, session.run.state);
  const snap = snapshot(session.run);
  return {
    driverId,
    seed,
    days,
    ticks: session.run.state.clock.ticks,
    finalHash: stateHash(session.run.state),
    navCents: snap.navCents,
    cashCents: session.run.state.finance.cashCents,
    openingNavCents: score.opening.total,
    outcome: score.outcome,
    choresOk,
    choresRejected,
    ...(lensToolCodes.length === 0 ? {} : { lensToolCodes }),
    ...driverResultProvenance(options, trace),
  };
}
