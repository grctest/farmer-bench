/** Exposes the run lifecycle: creation, restoration, ticking, and state snapshots. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { loadCatalogBundle } from '../catalog/loader.ts';
import { canonicalHash } from '../core/canonical.ts';
import { assertDomainCapabilities } from './active-domains.ts';
import {
  createCompetitorArenaState,
  createCompetitorSystem,
} from './competitor-arena.ts';
import { armDisasterCampaign } from './events.ts';
import { createFieldZones } from './field-zones.ts';
import { isRunOverByOwnerDeath, ownerLifecycleOf } from './owner-lifecycle.ts';
import {
  applyRunConfigToState,
  isCanonicalStandardConfig,
  publishWeatherSeed,
  type RunConfigSelection,
  resolveRunConfig,
} from './run-config.ts';
import { buildStartingState } from './scenario.ts';
import { computeNav, forcedLiquidationNav, isBankrupt } from './scoring.ts';
import { migrateLegacySoilState } from './soil.ts';
import {
  assertNoCatalogReferences,
  detachCatalogReferences,
} from './state/catalog-reference.ts';
import { assertStateInvariants } from './state/invariants.ts';
import type { NavBasis } from './state/nav.ts';
import type { FarmState, RunConfigState } from './state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
  type StandardSystemOptions,
  standardSystemNames,
} from './systems.ts';
import type { RunTickOptions, TickSystem, TickSystemName } from './tick.ts';
import { runTick } from './tick.ts';

/** Cached stateless system sets keyed by catalog identity + competitor flag. */
const SYSTEM_SET_CACHE = new Map<string, readonly TickSystem[]>();
/** Cached NAV-only view, so NAV callers do not pay for a full state hash. */
const NAV_CACHE = new WeakMap<FarmState, RunNavSnapshot>();
const SYSTEM_SET_CACHE_LIMIT = 16;

/** Structured create run options exchanged between facade callers. */
export interface CreateRunOptions extends RunConfigSelection {
  seed: string;
  catalog?: LoadedCatalogBundle;
  /** Full resolved config override; explicit selection fields win. */
  runConfig?: RunConfigState;
  /** Seed the NPC arena even when no non-default run label is supplied. */
  competitors?: boolean;
  /** Validate state invariants on every tick, not only Night close. */
  validateAlways?: boolean;
}

/** Structured restore run options exchanged between facade callers. */
export interface RestoreRunOptions {
  seed: string;
  state: FarmState;
  catalogHash: string;
  catalog?: LoadedCatalogBundle;
  validateAlways?: boolean;
}

/** Structured farm run exchanged between facade callers. */
export interface FarmRun {
  readonly seed: string;
  readonly catalogHash: string;
  readonly catalog: LoadedCatalogBundle;
  readonly state: FarmState;
  /** Resolved validation policy; never re-read from the environment mid-tick. */
  readonly validateAlways?: boolean;
}

/** NAV-only snapshot for prompt/observation callers that do not need a hash. */
export interface RunNavSnapshot {
  readonly navCents: number;
  /** Valuation basis of navCents: forced liquidation when bankrupt. */
  readonly navBasis: NavBasis;
}

/** Structured run snapshot exchanged between facade callers. */
export interface RunSnapshot {
  readonly clock: FarmState['clock'];
  readonly stateHash: string;
  readonly navCents: number;
  /** Valuation basis of navCents: forced liquidation when bankrupt. */
  readonly navBasis: NavBasis;
}

// @lat: [[architecture#Architecture#Module layers]]
// @lat: [[architecture#Architecture#Run lifecycle]]
// @lat: [[catalog#Catalogs and run configuration#Run configuration]]
/** Creates a run from the canonical starting farm and the shipped catalogs. */
export async function createRun(options: CreateRunOptions): Promise<FarmRun> {
  const catalog = options.catalog ?? (await loadCatalogBundle());
  // Selecting the canonical standard defaults explicitly (including --cellM 10)
  // must not stamp config provenance onto hashed state: it stays bit-identical
  // to a default run. Only non-default selections reach applyRunConfigToState.
  const explicitSpatial =
    options.spatial !== undefined &&
    ((options.spatial.cellM !== undefined && options.spatial.cellM !== 10) ||
      options.spatial.zonesEnabled === true ||
      options.spatial.gridEnabled === true);
  const explicitConfig =
    options.runConfig !== undefined ||
    options.difficulty !== undefined ||
    options.observability !== undefined ||
    options.perturbationProfile !== undefined ||
    (options.rulesetId !== undefined && options.rulesetId !== 'standard') ||
    explicitSpatial ||
    (options.livestockDetail !== undefined &&
      options.livestockDetail !== 'herd') ||
    (options.profileIds !== undefined && options.profileIds.length > 0) ||
    options.disasterCampaign !== undefined;
  // Resolve the run config first: the starting state must be built with the
  // resolved ruleset/spatial parameters, otherwise a realism_v1 run carries
  // realism labels on standard spatial truth (no zones/gridRef, grid tick
  // disabled). applyRunConfigToState only adjusts capital and provenance.
  const config = explicitConfig
    ? mergeRunConfig(
        resolveRunConfig(catalog, {
          ...(options.rulesetId === undefined
            ? {}
            : { rulesetId: options.rulesetId }),
          ...(options.spatial === undefined
            ? {}
            : { spatial: options.spatial }),
          ...(options.livestockDetail === undefined
            ? {}
            : { livestockDetail: options.livestockDetail }),
          ...(options.difficulty === undefined
            ? {}
            : { difficulty: options.difficulty }),
          ...(options.observability === undefined
            ? {}
            : { observability: options.observability }),
          ...(options.perturbationProfile === undefined
            ? {}
            : { perturbationProfile: options.perturbationProfile }),
          ...(options.profileIds === undefined
            ? {}
            : { profileIds: options.profileIds }),
          ...(options.disasterCampaign === undefined
            ? {}
            : { disasterCampaign: options.disasterCampaign }),
        }),
        options.runConfig,
      )
    : undefined;
  let state = buildStartingState(catalog, {
    ...(config?.rulesetId === undefined ? {} : { rulesetId: config.rulesetId }),
    ...(config?.spatial?.cellM === undefined
      ? {}
      : { cellM: config.spatial.cellM }),
  });
  if (
    config !== undefined &&
    (!isCanonicalStandardConfig(config) || options.difficulty !== undefined)
  ) {
    state = applyRunConfigToState(state, config, catalog);
  }
  if (catalog.competitors !== undefined) {
    state = {
      ...state,
      competitors: createCompetitorArenaState(
        catalog.competitors,
        options.seed,
      ),
    };
  }
  if (config?.activeDisasterCampaign !== undefined) {
    const armed = armDisasterCampaign(
      state,
      config.activeDisasterCampaign.campaignId,
      config.activeDisasterCampaign.startDay,
    );
    if (!armed.ok) {
      throw new RangeError(`cannot arm disaster campaign: ${armed.code}`);
    }
    state = armed.state;
  }
  state = publishWeatherSeed(state, options.seed);
  assertStateInvariants(state);
  assertNoCatalogReferences(state, catalog);
  assertDomainCapabilities(state);
  return {
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state,
    validateAlways: options.validateAlways === true,
  };
}

/** Merge run config. */
function mergeRunConfig(
  base: RunConfigState,
  override: RunConfigState | undefined,
): RunConfigState {
  if (override === undefined) return base;
  const {
    shockFrequencyMultiplier: storedShock,
    difficulty: _difficulty,
    observability: _observability,
    ...rest
  } = override;
  return {
    ...base,
    ...rest,
    profileIds: [
      ...new Set([...(base.profileIds ?? []), ...(override.profileIds ?? [])]),
    ],
    ...(storedShock !== undefined && storedShock >= 0 && storedShock <= 1
      ? { shockFrequencyMultiplier: storedShock }
      : {}),
  };
}

/** Restores a validated snapshot only when its catalog matches the run record.
 *
 * The snapshot is deep-isolated with structuredClone: mutating the restored
 * run can never alias the caller's snapshot object. Legacy soil shapes are
 * migrated after the clone.
 */
export async function restoreRun(options: RestoreRunOptions): Promise<FarmRun> {
  const catalog = options.catalog ?? (await loadCatalogBundle());
  if (options.catalogHash !== catalog.hash) {
    throw new TypeError(
      'run snapshot catalog hash does not match loaded catalog',
    );
  }
  // Check before cloning: structuredClone would detach shared catalog objects
  // and hide an embedded-reference bug from the caller.
  assertNoCatalogReferences(options.state, catalog);
  const cloned = structuredClone(options.state);
  const state: FarmState = {
    ...cloned,
    fields: cloned.fields.map((field) => ({
      ...field,
      soil: migrateLegacySoilState(field.soil),
    })),
  };
  assertStateInvariants(state);
  assertNoCatalogReferences(state, catalog);
  assertDomainCapabilities(state);
  return {
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state,
    ...(options.validateAlways === true ? { validateAlways: true } : {}),
  };
}

// @lat: [[navigation#Navigation guide#Simulation and state]]
/** Advances one phase-end tick. Systems are added milestone by milestone.
 *
 * The default assembly is the standard system set for the run catalog; its exact
 * names are asserted on the tick so a silently incomplete physics can never claim
 * comparability. Explicitly supplied systems keep order-validation only.
 *
 * Validation runs on Night-close ticks (plus whenever FARMBENCH_VALIDATE=always):
 * invariant scans are O(state) per tick and dominate small standard ticks, while
 * the Night close already covers every subsystem exactly once per day.
 */
export function endPhase(
  run: FarmRun,
  systems?: readonly TickSystem[],
  expected?: readonly TickSystemName[],
  options: RunTickOptions = {},
): FarmRun {
  assertNoCatalogReferences(run.state, run.catalog);
  const cacheKey = `${run.catalog.hash}:${run.catalog.competitors === undefined ? 0 : 1}:${run.state.runConfig?.rulesetId ?? 'standard'}`;
  const cached =
    systems === undefined ? SYSTEM_SET_CACHE.get(cacheKey) : undefined;
  const defaultOptions: StandardSystemOptions = {
    ...catalogSystemOptions(
      run.catalog,
      run.state.runConfig?.rulesetId ?? 'standard',
      run.state.runConfig,
    ),
    animals: run.catalog.animals,
    apiary: run.catalog.apiary,
    crops: run.catalog.crops,
    events: run.catalog.events,
    grainHandling: run.catalog.grainHandling,
    ...(run.catalog.competitors === undefined
      ? {}
      : { competitors: createCompetitorSystem(run.catalog.competitors) }),
  };
  const resolvedSystems =
    systems ?? cached ?? createStandardSystems(defaultOptions);
  if (systems === undefined && cached === undefined) {
    if (SYSTEM_SET_CACHE.size >= SYSTEM_SET_CACHE_LIMIT) {
      SYSTEM_SET_CACHE.clear();
    }
    SYSTEM_SET_CACHE.set(cacheKey, resolvedSystems);
  }
  const resolvedExpected =
    expected ??
    (systems === undefined ? standardSystemNames(defaultOptions) : undefined);
  const validate =
    options.validate ??
    (run.validateAlways === true || run.state.clock.phase === 'night');
  if (validate) {
    assertStateInvariants(run.state);
    assertDomainCapabilities(run.state);
  }
  if (
    isBankrupt(run.state) ||
    isRunOverByOwnerDeath(ownerLifecycleOf(run.state))
  ) {
    return run;
  }
  const advanced = detachCatalogReferences(
    runTick(run.state, resolvedSystems, { seed: run.seed }, resolvedExpected, {
      validate,
    }),
    run.catalog,
  );
  assertNoCatalogReferences(advanced, run.catalog);
  return { ...run, state: advanced };
}

/**
 * Commits a sampled or planned zone layout to one field through the engine's
 * single atomic writer. Purpose: exposes the zone commit path outside the
 * engine without letting a caller write half-updated zone state. Owner:
 * engine/facade (public run API); the commit itself lives in field-zones.
 * Sync: use the run's field ids and zone-acre tolerance from field-zones; a
 * rejected plan leaves the supplied state untouched.
 */
export function applyFieldZones(
  run: FarmRun,
  fieldId: string,
  input: {
    readonly samples?: readonly {
      readonly phosphorusKgHa: number;
      readonly potassiumKgHa: number;
      readonly ph: number;
      readonly organicMatterPct?: number;
      readonly id?: string;
      readonly xM?: number;
      readonly yM?: number;
    }[];
    readonly plan?: readonly {
      readonly id: string;
      readonly acres: number;
      readonly soilClass?: string;
      readonly slopePct?: number;
      readonly drainageClass?: 'poor' | 'moderate' | 'good' | 'excessive';
      readonly yieldPotentialPct?: number;
    }[];
    readonly maxZones?: number;
  },
): FarmRun {
  return {
    ...run,
    state: createFieldZones(run.state, fieldId, input),
  };
}

// @lat: [[design-decisions#Design decisions#Immutable state]]
/** Returns the canonical hash and NAV for the current state.
 *
 * NAV follows the same terminal-basis rule as scoring: bankrupt states report
 * forced-liquidation NAV, all others the holding mark. The basis travels with
 * the number so snapshots, observations, and season manifests cannot silently
 * disagree about which valuation they carry.
 */
export function navSnapshot(run: FarmRun): RunNavSnapshot {
  const cached = NAV_CACHE.get(run.state);
  if (cached !== undefined) return cached;
  const navBasis: NavBasis = isBankrupt(run.state) ? 'forced' : 'holding';
  const navCents =
    navBasis === 'holding'
      ? computeNav(run.state).total
      : forcedLiquidationNav(run.state);
  const snap: RunNavSnapshot = { navCents, navBasis };
  NAV_CACHE.set(run.state, snap);
  return snap;
}

// @lat: [[design-decisions#Design decisions#Immutable state]]
export function snapshot(run: FarmRun): RunSnapshot {
  const nav = navSnapshot(run);
  return {
    clock: run.state.clock,
    stateHash: stateHash(run.state),
    navCents: nav.navCents,
    navBasis: nav.navBasis,
  };
}

// @lat: [[provenance-integrity#Provenance and integrity#Canonical hashing]]
/** Hashes the current canonical state without a stale identity cache. */
export function stateHash(state: FarmState): string {
  return canonicalHash(state);
}
