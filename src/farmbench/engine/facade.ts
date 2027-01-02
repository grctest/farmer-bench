/** Exposes the run lifecycle: creation, restoration, ticking, and state snapshots. */
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import { hashCatalogBundle, loadCatalogBundle } from '../catalog/loader.ts';
import {
  CanonicalCacheMutationError,
  canonicalHash,
  isCacheVerificationEnabled,
} from '../core/canonical.ts';
import { WOOL_CENTS_PER_LB } from './animal-enterprises.ts';
import {
  createCompetitorArenaState,
  createCompetitorSystem,
} from './competitor-arena.ts';
import { armCatalogEvent, armDisasterCampaign } from './events.ts';
import { createFieldZones } from './field-zones.ts';
import {
  applyRunConfigToState,
  heatSpikeEnabledFor,
  publishWeatherSeed,
  type RunConfigSelection,
  resolveRunConfig,
  variableRegimeEnabledFor,
  weightCatalogEventsForDifficulty,
} from './run-config.ts';
import { normaliseLegacyWorkOrderYears } from './scheduler/work-orders.ts';
import { isBankrupt } from './scoring.ts';
import { migrateLegacySoilState } from './soil.ts';
import {
  assertNoCatalogReferences,
  detachCatalogReferences,
} from './state/catalog-reference.ts';
import {
  assertStateInvariants,
  parcelFeatureContext,
} from './state/invariants.ts';
import {
  type NavBasis,
  navSnapshot as navSnapshotForState,
} from './state/nav.ts';
import {
  buildOpeningState,
  CANONICAL_OPENING_ID,
} from './state/opening-scenarios.ts';
import type {
  FarmState,
  ReputationState,
  RunConfigState,
} from './state/types.ts';
import { createSupplyShockRecord } from './supply-shocks.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
  type StandardSystemOptions,
  standardSystemNames,
} from './systems.ts';
import type { RunTickOptions, TickSystem, TickSystemName } from './tick.ts';
import { runTick } from './tick.ts';
import { advanceClimateState } from './weather.ts';
import { enableWorkWindows } from './work-windows.ts';

/** Cached stateless system sets keyed by catalog identity + assembly options. */
const SYSTEM_SET_CACHE = new Map<string, readonly TickSystem[]>();
/** Cached NAV-only view, so NAV callers do not pay for a full state hash. */
const NAV_CACHE = new WeakMap<FarmState, RunNavSnapshot>();
const NAV_VERIFICATION_HASHES = new WeakMap<FarmState, string>();
const SYSTEM_SET_CACHE_LIMIT = 16;
const SYSTEM_SET_CACHE_VERSION = 'farmbench-system-set-v1';

function assemblyOptionsDigest(options: StandardSystemOptions): string {
  return canonicalHash({
    resources: options.resources ?? null,
    inspectionProbability: options.inspectionProbability ?? null,
    climateHook: options.climate === undefined ? null : options.climate.name,
    supplyShockHook:
      options.supplyShocks === undefined ? null : options.supplyShocks.name,
    competitorHook:
      options.competitors === undefined ? null : options.competitors.name,
    hasAnimals: options.animals !== undefined,
    hasApiary: options.apiary !== undefined,
    hasCrops: options.crops !== undefined,
    hasGrainHandling: options.grainHandling !== undefined,
    hasEvents: options.events !== undefined,
    hasEquipment: options.equipment !== undefined,
    hasDieselProduct: options.dieselProduct !== undefined,
    hasClimateCatalog: options.climateCatalog !== undefined,
    hasEcosystemPrograms: options.ecosystemPrograms !== undefined,
    hasCertificationDefinitions: options.certificationDefinitions !== undefined,
    hasGridWorld: options.gridWorld !== undefined,
  });
}

function deepFreeze(value: unknown, seen: WeakSet<object>): void {
  if (value === null || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (value instanceof Map) {
    for (const [key, item] of value) {
      deepFreeze(key, seen);
      deepFreeze(item, seen);
    }
  } else if (value instanceof Set) {
    for (const item of value) deepFreeze(item, seen);
  } else {
    for (const item of Object.values(value)) deepFreeze(item, seen);
  }
  Object.freeze(value);
}

function finalizeRun(run: FarmRun): FarmRun {
  if (isCacheVerificationEnabled()) {
    deepFreeze(run.state, new WeakSet<object>());
  }
  return run;
}

/** Structured create run options exchanged between facade callers. */
export interface CreateRunOptions extends RunConfigSelection {
  seed: string;
  catalog?: LoadedCatalogBundle;
  /** Full resolved config override; explicit selection fields win. */
  runConfig?: RunConfigState;
  /** Set false to run without the NPC arena; the catalog's competitor set is seeded otherwise. */
  competitors?: boolean;
  /** Validate state invariants on every tick, not only Night close. */
  validateAlways?: boolean;
  /**
   * Persisted standing carried into this run's opening farm. Purpose: lets a
   * second season start from the prior season's counterparty reputation instead
   * of reseeding neutral; omitted runs stay byte-identical.
   */
  reputationSeed?: ReputationState;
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

/**
 * Re-derives the catalog content hash instead of trusting the `hash` field a
 * caller attached to the bundle, so a forged pin cannot enter a run.
 */
function assertCatalogHashIntegrity(catalog: LoadedCatalogBundle): void {
  const computed = hashCatalogBundle(catalog);
  if (catalog.hash !== computed) {
    throw new TypeError(
      `catalog hash ${catalog.hash} does not match its contents (${computed})`,
    );
  }
}

/**
 * One wool price authority: the clip book value reads `WOOL_CENTS_PER_LB`, the
 * settled quote reads the run bundle's `wool` row. A bundle whose wool row
 * drifts from the published constant would silently split the two, so the run
 * refuses it at boot instead.
 */
function assertWoolPriceAuthority(catalog: LoadedCatalogBundle): void {
  const wool = catalog.products.products.find(
    (product) => product.id === 'wool',
  );
  if (wool === undefined) return;
  if (wool.base_price.amount_cents !== WOOL_CENTS_PER_LB) {
    throw new TypeError(
      `catalog wool base ${wool.base_price.amount_cents} does not match WOOL_CENTS_PER_LB ${WOOL_CENTS_PER_LB}`,
    );
  }
}

// @lat: [[architecture#Architecture#Module layers]]
// @lat: [[architecture#Architecture#Run lifecycle#Run creation and phase ticking]]
// @lat: [[catalog#Catalogs and run configuration#Run configuration]]
/** Creates a run from the canonical starting farm and the shipped catalogs. */
export async function createRun(options: CreateRunOptions): Promise<FarmRun> {
  const baseCatalog = options.catalog ?? (await loadCatalogBundle());
  assertCatalogHashIntegrity(baseCatalog);
  assertWoolPriceAuthority(baseCatalog);
  // Resolve the run config first: the starting state must be built with the
  // resolved spatial parameters so realism spatial truth matches the config.
  // applyRunConfigToState only adjusts capital, land and provenance.
  const config = mergeRunConfig(
    resolveRunConfig(baseCatalog, {
      ...(options.spatial === undefined ? {} : { spatial: options.spatial }),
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
      ...(options.floodScenario === undefined
        ? {}
        : { floodScenario: options.floodScenario }),
      ...(options.priceSpikeScenario === undefined
        ? {}
        : { priceSpikeScenario: options.priceSpikeScenario }),
      ...(options.supplyShockScenario === undefined
        ? {}
        : { supplyShockScenario: options.supplyShockScenario }),
      ...(options.heatSpikeEnabled === undefined
        ? {}
        : { heatSpikeEnabled: options.heatSpikeEnabled }),
      ...(options.sprayStandingPricingEnabled === true
        ? { sprayStandingPricingEnabled: true }
        : {}),
      ...(options.strictLODEnforcementEnabled === true
        ? { strictLODEnforcementEnabled: true }
        : {}),
      ...(options.labelPolicy === undefined
        ? {}
        : { labelPolicy: options.labelPolicy }),
      ...(options.shardParityCheckEnabled === true
        ? { shardParityCheckEnabled: true }
        : {}),
      ...(options.variableRegimeEnabled === true
        ? { variableRegimeEnabled: true }
        : {}),
      ...(options.enableVariableRegime === true
        ? { enableVariableRegime: true }
        : {}),
      ...(options.enablePowerAvailabilityBucket === true
        ? { enablePowerAvailabilityBucket: true }
        : {}),
      ...(options.openingScenarioId === undefined
        ? {}
        : { openingScenarioId: options.openingScenarioId }),
      ...(options.runHorizonDays === undefined
        ? {}
        : { runHorizonDays: options.runHorizonDays }),
    }),
    options.runConfig,
  );
  // Bake the tier's shock weighting into the catalog so hard/stress event
  // probabilities are real on the run path and the event system does not
  // apply the multiplier a second time.
  const catalog = weightCatalogEventsForDifficulty(
    baseCatalog,
    config?.difficulty ?? 'standard',
  );
  let state = buildOpeningState(
    catalog,
    config?.openingScenarioId ?? CANONICAL_OPENING_ID,
    {
      ...(options.reputationSeed === undefined
        ? {}
        : { reputationSeed: options.reputationSeed }),
      ...(config?.spatial === undefined ? {} : { cellM: config.spatial.cellM }),
    },
  );
  state = applyRunConfigToState(state, config, catalog);
  // Year zero draws a real catalog-backed regime; seed it at run creation so
  // day-1 get_climate, the opening agronomy tick and every forecast agree
  // before the first climate Night runs.
  state = {
    ...state,
    climate: {
      ...advanceClimateState(
        state.climate,
        state.clock,
        options.seed,
        catalog.climate,
        variableRegimeEnabledFor(state.runConfig),
      ),
      ...(heatSpikeEnabledFor(state.runConfig)
        ? {}
        : { heatSpikeEnabled: false }),
    },
  };
  if (catalog.competitors !== undefined && options.competitors !== false) {
    state = {
      ...state,
      competitors: createCompetitorArenaState(
        catalog.competitors,
        options.seed,
      ),
    };
  }
  if (options.disasterCampaign !== undefined) {
    const armed = armDisasterCampaign(
      state,
      options.disasterCampaign.campaignId,
      options.disasterCampaign.startDay,
    );
    if (!armed.ok) {
      throw new RangeError(`cannot arm disaster campaign: ${armed.code}`);
    }
    state = armed.state;
  }
  if (config?.activeFloodScenario !== undefined) {
    const floodDefinition = catalog.events.events.find(
      (definition) => definition.id === 'flood',
    );
    if (floodDefinition !== undefined) {
      state = armCatalogEvent(
        state,
        floodDefinition,
        config.activeFloodScenario.startDay,
      );
    }
  }
  if (config?.activePriceSpikeScenario !== undefined) {
    const priceSpikeDefinition = catalog.events.events.find(
      (definition) => definition.id === 'price_spike',
    );
    if (priceSpikeDefinition !== undefined) {
      state = armCatalogEvent(
        state,
        priceSpikeDefinition,
        config.activePriceSpikeScenario.startDay,
      );
    }
  }
  if (config?.activeSupplyShockScenario !== undefined) {
    const shockDefinition = catalog.supplyShocks?.shocks.find(
      (definition) =>
        definition.id === config.activeSupplyShockScenario?.shockId,
    );
    if (shockDefinition === undefined) {
      throw new RangeError(
        `cannot arm supply shock scenario: unknown shock ${config.activeSupplyShockScenario.shockId}`,
      );
    }
    const affectedProductIds = catalog.products.products
      .filter((product) =>
        shockDefinition.affected_product_categories.includes(product.category),
      )
      .map((product) => product.id);
    const record = createSupplyShockRecord({
      id: `SS-SCENARIO-${shockDefinition.id}`,
      definition: shockDefinition,
      clock: { yearIndex: 0, day: 1 },
      seed: options.seed,
      ...(affectedProductIds.length === 0 ? {} : { affectedProductIds }),
    });
    state = {
      ...state,
      supplyShocks: {
        records: [record],
        lastUpdateYearIndex: 0,
        lastUpdateDay: 1,
      },
    };
  }
  state = publishWeatherSeed(state, options.seed);
  // Seed the work-window seam at run creation so day-1 morning reads see the
  // seed's actual smoke/lightning flags instead of a neutral open window.
  state = enableWorkWindows(state, options.seed);
  assertStateInvariants(state, {
    grainHandling: catalog.grainHandling,
    parcelFeatures: parcelFeatureContext(catalog.parcels.parcels),
  });
  assertNoCatalogReferences(state, catalog);
  return finalizeRun({
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state,
    validateAlways: options.validateAlways === true,
  });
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
  const baseCatalog = options.catalog ?? (await loadCatalogBundle());
  assertCatalogHashIntegrity(baseCatalog);
  assertWoolPriceAuthority(baseCatalog);
  // A run created under a non-standard tier pinned a tier-weighted catalog;
  // rebuild the same weighting before comparing the recorded catalog hash.
  const catalog = weightCatalogEventsForDifficulty(
    baseCatalog,
    options.state.runConfig?.difficulty ?? 'standard',
  );
  if (options.catalogHash !== catalog.hash) {
    throw new TypeError(
      'run snapshot catalog hash does not match loaded catalog',
    );
  }
  // Check before cloning: structuredClone would detach shared catalog objects
  // and hide an embedded-reference bug from the caller.
  assertNoCatalogReferences(options.state, catalog);
  const cloned = structuredClone(options.state);
  const legacyOrders = normaliseLegacyWorkOrderYears(cloned.workOrders);
  const migrated: FarmState = {
    ...cloned,
    ...(legacyOrders === cloned.workOrders ? {} : { workOrders: legacyOrders }),
    fields: cloned.fields.map((field) => ({
      ...field,
      soil: migrateLegacySoilState(field.soil),
    })),
  };
  // Legacy records predating the run-config block fall back to herd detail and
  // the `'farmbench'` weather seed at read sites, so resuming one would tick
  // different physics than a current realism_v1 run. Fill the single-mode
  // defaults (weatherSeed from the restored run's seed) before ticking.
  const state: FarmState =
    migrated.runConfig === undefined
      ? {
          ...migrated,
          runConfig: {
            ...resolveRunConfig(catalog),
            weatherSeed: options.seed,
          },
        }
      : migrated;
  assertStateInvariants(state, {
    grainHandling: catalog.grainHandling,
    parcelFeatures: parcelFeatureContext(catalog.parcels.parcels),
  });
  assertNoCatalogReferences(state, catalog);
  return finalizeRun({
    seed: options.seed,
    catalogHash: catalog.hash,
    catalog,
    state,
    ...(options.validateAlways === true ? { validateAlways: true } : {}),
  });
}

/**
 * Advances one phase-end tick. The default system set's exact names are
 * asserted, so a silently incomplete physics can never claim comparability.
 * Full invariant validation runs on Night-close ticks (or
 * FARMBENCH_VALIDATE=always); the cheap summary tier runs every tick
 * (`validate: false` is benchmark-only). A bankrupt run is returned unchanged
 * without ticking the clock: the freeze is a silent no-op by contract, so
 * callers must check `isBankrupt`/`bankruptcyReason` rather than expecting an
 * error or an advanced phase.
 */
export function endPhase(
  run: FarmRun,
  systems?: readonly TickSystem[],
  expected?: readonly TickSystemName[],
  options: RunTickOptions = {},
): FarmRun {
  assertNoCatalogReferences(run.state, run.catalog);
  const defaultOptions: StandardSystemOptions = {
    ...catalogSystemOptions(run.catalog, 'realism_v1', run.state.runConfig),
    animals: run.catalog.animals,
    apiary: run.catalog.apiary,
    crops: run.catalog.crops,
    events: run.catalog.events,
    grainHandling: run.catalog.grainHandling,
    ...(run.catalog.competitors === undefined ||
    run.state.competitors === undefined
      ? {}
      : { competitors: createCompetitorSystem(run.catalog.competitors) }),
  };
  const cacheKey = `${SYSTEM_SET_CACHE_VERSION}:${run.catalog.hash}:${assemblyOptionsDigest(defaultOptions)}`;
  const cached =
    systems === undefined ? SYSTEM_SET_CACHE.get(cacheKey) : undefined;
  const resolvedSystems =
    systems ?? cached ?? createStandardSystems(defaultOptions);
  if (systems === undefined && cached === undefined) {
    if (SYSTEM_SET_CACHE.size >= SYSTEM_SET_CACHE_LIMIT) {
      SYSTEM_SET_CACHE.clear();
    }
    SYSTEM_SET_CACHE.set(cacheKey, Object.freeze([...resolvedSystems]));
  }
  const resolvedExpected =
    expected ??
    (systems === undefined ? standardSystemNames(defaultOptions) : undefined);
  const validate =
    options.validate ??
    (run.validateAlways === true || run.state.clock.phase === 'night');
  if (validate) {
    assertStateInvariants(run.state, {
      grainHandling: run.catalog.grainHandling,
      parcelFeatures: parcelFeatureContext(run.catalog.parcels.parcels),
    });
  }
  if (isBankrupt(run.state)) {
    return run;
  }
  const advanced = detachCatalogReferences(
    runTick(run.state, resolvedSystems, { seed: run.seed }, resolvedExpected, {
      validate,
      grainHandling: run.catalog.grainHandling,
    }),
    run.catalog,
  );
  assertNoCatalogReferences(advanced, run.catalog);
  return { ...run, state: advanced };
}

/**
 * Commits a sampled or planned zone layout to one field through the engine's
 * single atomic writer, so a caller cannot write half-updated zone state.
 * Field ids and zone-acre tolerance come from field-zones; a rejected plan
 * leaves the supplied state untouched.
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
  const state = createFieldZones(run.state, fieldId, input);
  // Same boundary as endPhase: a zone commit is a public state writer, so the
  // hub and the catalog-reference ban both run before the run is returned.
  assertStateInvariants(state, {
    grainHandling: run.catalog.grainHandling,
    parcelFeatures: parcelFeatureContext(run.catalog.parcels.parcels),
  });
  assertNoCatalogReferences(state, run.catalog);
  return { ...run, state };
}

// @lat: [[design-decisions#Design decisions#Immutable state]]
/** Returns the canonical hash and NAV for the current state.
 *
 * NAV follows the same terminal-basis rule as scoring: bankrupt states report
 * forced-liquidation NAV, all others the holding mark. The basis travels with
 * the number so snapshots, observations, and season manifests cannot silently
 * disagree about which valuation they carry.
 */
function computeNavSnapshot(state: FarmState): RunNavSnapshot {
  const snapshot = navSnapshotForState(state);
  const navBasis: NavBasis = snapshot.basis;
  return { navCents: snapshot.totalCents, navBasis };
}

export function navSnapshot(run: FarmRun): RunNavSnapshot {
  const cached = NAV_CACHE.get(run.state);
  const verify = isCacheVerificationEnabled();
  if (cached !== undefined) {
    if (!verify) return cached;
    const freshHash = canonicalHash(run.state);
    const storedHash = NAV_VERIFICATION_HASHES.get(run.state);
    if (storedHash !== undefined && storedHash !== freshHash) {
      throw new CanonicalCacheMutationError();
    }
    NAV_VERIFICATION_HASHES.set(run.state, freshHash);
    if (storedHash === undefined) {
      const fresh = computeNavSnapshot(run.state);
      NAV_CACHE.set(run.state, fresh);
      return fresh;
    }
    return cached;
  }
  const snap = computeNavSnapshot(run.state);
  NAV_CACHE.set(run.state, snap);
  if (verify) {
    NAV_VERIFICATION_HASHES.set(run.state, canonicalHash(run.state));
  }
  return snap;
}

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
