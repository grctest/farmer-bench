/** Assembles the canonical ordered set of simulation systems for a farm run. */

import type { EquipmentCatalog } from '../catalog/equipment.ts';
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { LoadedCatalogBundle } from '../catalog/loader.ts';
import type {
  AnimalCatalog,
  ApiaryCatalog,
  ClimateCatalog,
  CropCatalog,
  EcosystemProgram,
  EventsCatalog,
} from '../catalog/schemas.ts';
import { createAgronomySystem } from './agronomy.ts';
import { advanceAquacultureNight } from './animal-enterprises.ts';
import { createApiarySystem } from './bees.ts';
import {
  ENERGY_SETTLEMENT_DAYS,
  energySeasonSolarMjTotal,
  energyWeatherSeedForState,
  settleBiogasRevenue,
  settleEnergyContracts,
  windResourceMultiplier,
  windSeasonMeanMs,
} from './diversified-enterprises.ts';
import { createEventSystem } from './events.ts';
import { createFieldConditionsSystem } from './field-conditions.ts';
import { createFinanceSystem } from './finance-system.ts';
import { createLaborSystem } from './labor-system.ts';
import { createLivestockSystem } from './livestock.ts';
import type { DieselCatalogQuote } from './machinery.ts';
import { createMachinerySystem } from './machinery-system.ts';
import { createMarketSystem } from './market-system.ts';
import { settlePowerExport } from './power-system.ts';
import { DEFAULT_CAPACITY_RESOURCES } from './scheduler/capacity.ts';
import { createSchedulerSystem } from './scheduler/index.ts';
import type { GridWorld } from './spatial/grid-tick.ts';
import type { RunConfigState } from './state/advanced-systems-state.ts';
import type { FarmState } from './state/types.ts';
import { createSupplyShockSystem } from './supply-shocks.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem, TickSystemContext, TickSystemName } from './tick.ts';
import { createClimateSystem, weatherForRunDay } from './weather.ts';

/** Structured standard system resources exchanged between systems callers. */
export interface StandardSystemResources {
  readonly crew: number;
  readonly machines: number;
  readonly trucks: number;
}

/** Structured standard system options exchanged between systems callers. */
export interface StandardSystemOptions {
  readonly resources?: StandardSystemResources;
  readonly animals?: AnimalCatalog;
  readonly apiary?: ApiaryCatalog;
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
  readonly events?: EventsCatalog;
  /** Equipment catalog view for machinery fuel rates and tank sizes. */
  readonly equipment?: EquipmentCatalog;
  /** Published diesel product used by scheduler fuel-cost quotes. */
  readonly dieselProduct?: DieselCatalogQuote;
  /** Experiment knob threaded to the Night inspection lottery; not farm state. */
  readonly inspectionProbability?: number;
  /** Optional climate-regime tick hook override; defaults to the standard rollover. */
  readonly climate?: TickSystem;
  /** Catalog regimes used by the standard climate rollover when supplied. */
  readonly climateCatalog?: ClimateCatalog;
  /** Catalog-built ecosystem programmes settled by finance. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
  /** Catalog land auctions used to close unbid-on lots in the nightly sweep. */
  readonly landAuctions?: LoadedCatalogBundle['landAuctions'];
  /** Catalog certification definitions used by the nightly certification audit. */
  readonly certificationDefinitions?: readonly import('./certifications.ts').CertificationDefinition[];
  /** Optional supply-shock tick hook; supplied by the markets chunk. */
  readonly supplyShocks?: TickSystem;
  /** Optional NPC-competitor arena tick hook; supplied by the competition chunk. */
  readonly competitors?: TickSystem;
  /** Run-scoped grid world; sessions supply one, direct engine calls share the default. */
  readonly gridWorld?: GridWorld;
}

/** Catalog-driven options that every standard run must pass through.
 *
 * Centralizing this prevents the facade and dispatcher from silently omitting
 * equipment and diesel quote inputs, supply shocks, or ecosystem programmes.
 */
export function catalogSystemOptions(
  catalog: LoadedCatalogBundle,
  _rulesetId: string,
  _runConfig?: RunConfigState,
): Pick<
  StandardSystemOptions,
  | 'animals'
  | 'equipment'
  | 'dieselProduct'
  | 'supplyShocks'
  | 'ecosystemPrograms'
  | 'landAuctions'
  | 'certificationDefinitions'
  | 'climateCatalog'
> {
  // Standard runs keep comparability-frozen domain systems, but climate and fuel rates
  // are scored for every ruleset: machinery must burn catalog L/h (not the 12 L/h
  // fallback) or one phase strands the order. Supply shocks are always scored.
  const shocksEnabled = true;
  const dieselProduct = catalog.products.products.find(
    (product) => product.id === 'diesel',
  );
  return {
    animals: catalog.animals,
    equipment: catalog.equipment,
    ...(dieselProduct === undefined ? {} : { dieselProduct }),
    ...(catalog.climate === undefined
      ? {}
      : { climateCatalog: catalog.climate }),
    ...(catalog.supplyShocks === undefined || !shocksEnabled
      ? {}
      : {
          supplyShocks: createSupplyShockSystem({
            definitions: catalog.supplyShocks.shocks,
            products: catalog.products,
          }),
        }),
    ...(catalog.ecosystemMarkets === undefined
      ? {}
      : { ecosystemPrograms: catalog.ecosystemMarkets.programs }),
    landAuctions: catalog.landAuctions,
    certificationDefinitions: catalog.certifications.certifications,
  };
}

function createAquacultureSystem(): TickSystem {
  return {
    name: 'aquaculture',
    run: (state, context) =>
      advanceAquacultureNight(
        state,
        context.completedClock,
        systemSeed(context),
      ),
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards#Energy lifecycle]]
/**
 * F53-2/F54-H1: year-end Night pass for metered energy. Purpose: annual
 * contracted cash and the export meter must not depend on a manual day-365
 * tool call. Owner: systems assembly. Sync: reads the same state-derived
 * weather source as the manual tool; the engine's per-site once key makes a
 * prior manual settlement a no-op here, and the lien gate still applies.
 */
function settleEnergyAtYearEndNight(
  state: FarmState,
  context: TickSystemContext,
): FarmState {
  const clock = context.completedClock;
  if (clock.phase !== 'night' || clock.day !== ENERGY_SETTLEMENT_DAYS) {
    return state;
  }
  if ((state.extendedSystems?.diversified?.energySites.length ?? 0) === 0) {
    return state;
  }
  const seed = energyWeatherSeedForState(state);
  const weatherForDay = (day: number) => {
    try {
      return weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: clock.yearIndex,
        day,
      });
    } catch {
      return undefined;
    }
  };
  const seasonSolarMj = energySeasonSolarMjTotal(
    ENERGY_SETTLEMENT_DAYS,
    (day) => weatherForDay(day)?.solarMj ?? Number.NaN,
  );
  const windMultiplier = windResourceMultiplier(
    windSeasonMeanMs(
      ENERGY_SETTLEMENT_DAYS,
      (day) => weatherForDay(day)?.windMs ?? Number.NaN,
    ),
  );
  const result = settleEnergyContracts(state, clock, {
    solarMjSeasonTotal: seasonSolarMj,
    windMultiplier,
  });
  if (!result.ok) return state;
  // The year-end pass also settles the export meter the contracts credited, so
  // the net-metering credit cannot be stranded by a missed manual final day
  // (F54-H1). A grid outage leaves the meter intact, where NAV now carries it.
  const exported = settlePowerExport(result.state, clock);
  const settled = exported.ok ? exported.state : result.state;
  return {
    ...settled,
    notices: [
      ...settled.notices,
      {
        id: `NOTICE-ENERGY-AUTO-SETTLED-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'ENERGY_AUTO_SETTLED',
        message: `Year ${clock.yearIndex} metered energy revenue and export credit were settled at the year-end Night pass.`,
        enablingTool: 'settle_energy_contracts',
      },
    ],
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
/**
 * F18-04: year-end Night pass for the annual biogas contract. Purpose: a
 * forgotten manual day-365 `settle_biogas_revenue` call must not strand the
 * digester's annual payment. Owner: systems assembly. Sync: the engine's
 * per-digester-year once key makes a prior manual settlement a no-op here, and
 * the same due-day/scale/power gates still apply.
 */
function settleBiogasAtYearEndNight(
  state: FarmState,
  context: TickSystemContext,
): FarmState {
  const clock = context.completedClock;
  if (clock.phase !== 'night' || clock.day !== ENERGY_SETTLEMENT_DAYS) {
    return state;
  }
  if ((state.extendedSystems?.diversified?.digesters.length ?? 0) === 0) {
    return state;
  }
  const result = settleBiogasRevenue(state, clock);
  if (!result.ok) return state;
  return {
    ...result.state,
    notices: [
      ...result.state.notices,
      {
        id: `NOTICE-BIOGAS-AUTO-SETTLED-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'BIOGAS_AUTO_SETTLED',
        message: `Year ${clock.yearIndex} biogas contract revenue was settled at the year-end Night pass.`,
        enablingTool: 'settle_biogas_revenue',
      },
    ],
  };
}

// @lat: [[design-decisions#Design decisions#Comparability contracts]]
// @lat: [[simulation#Simulation core#Tick ordering]]
/** Names the exact system set createStandardSystems builds for the same options: the single contract for tick completeness, which runTick asserts the assembled set matches exactly. climate/scheduler/agronomy/machinery/labor/markets/finance always run; events/livestock/apiary/supplyShocks/competitors run when their option is present (scoring/observation are reporting passes, never ticks). */
export function standardSystemNames(
  options: StandardSystemOptions = {},
): readonly TickSystemName[] {
  return [
    'climate',
    ...(options.events === undefined ? [] : (['events'] as const)),
    'fieldConditions',
    'scheduler',
    'agronomy',
    ...(options.animals === undefined ? [] : (['livestock'] as const)),
    ...(options.apiary === undefined ? [] : (['apiary'] as const)),
    'aquaculture',
    'machinery',
    'labor',
    'markets',
    ...(options.supplyShocks === undefined ? [] : (['supplyShocks'] as const)),
    ...(options.competitors === undefined ? [] : (['competitors'] as const)),
    'finance',
  ];
}

/** Builds the standard system set used by tool-driven and scripted runs. */
export function createStandardSystems(
  options: StandardSystemOptions = {},
): readonly TickSystem[] {
  const systems: TickSystem[] = [];
  systems.push(options.climate ?? createClimateSystem(options.climateCatalog));
  if (options.events !== undefined) {
    systems.push(createEventSystem(options.events));
  }
  systems.push(createFieldConditionsSystem());
  systems.push(
    createSchedulerSystem({
      resources: options.resources ?? DEFAULT_CAPACITY_RESOURCES,
      ...(options.crops === undefined ? {} : { crops: options.crops }),
      ...(options.grainHandling === undefined
        ? {}
        : { grainHandling: options.grainHandling }),
      ...(options.equipment === undefined
        ? {}
        : { equipment: options.equipment }),
      ...(options.dieselProduct === undefined
        ? {}
        : { dieselProduct: options.dieselProduct }),
      ...(options.gridWorld === undefined
        ? {}
        : { gridWorld: options.gridWorld }),
    }),
  );
  systems.push(
    createAgronomySystem(10, {
      ...(options.gridWorld === undefined
        ? {}
        : { gridWorld: options.gridWorld }),
    }),
  );
  if (options.animals !== undefined) {
    systems.push(createLivestockSystem(options.animals));
  }
  if (options.apiary !== undefined) {
    systems.push(createApiarySystem(options.apiary));
  }
  systems.push(createAquacultureSystem());
  systems.push(
    createMachinerySystem({
      ...(options.equipment === undefined
        ? {}
        : { equipment: options.equipment }),
      // Advisory-only: an unwinterised machine on a cold snap now emits the
      // CALIBRATION_READINESS_ADVISORY notice with no gate and no debit.
      machineWinterisationGateEnabled: true,
    }),
    createLaborSystem({
      ...(options.crops === undefined ? {} : { crops: options.crops }),
      ...(options.grainHandling === undefined
        ? {}
        : { grainHandling: options.grainHandling }),
    }),
    createMarketSystem(options.grainHandling),
  );
  if (options.supplyShocks !== undefined) {
    systems.push(options.supplyShocks);
  }
  if (options.competitors !== undefined) {
    systems.push(options.competitors);
  }
  const finance = createFinanceSystem({
    ...(options.inspectionProbability === undefined
      ? {}
      : { inspectionProbability: options.inspectionProbability }),
    ...(options.ecosystemPrograms === undefined
      ? {}
      : { ecosystemPrograms: options.ecosystemPrograms }),
    ...(options.certificationDefinitions === undefined
      ? {}
      : {
          certificationDefinitions: options.certificationDefinitions,
        }),
    ...(options.animals === undefined
      ? {}
      : { animalCatalog: options.animals }),
    ...(options.landAuctions === undefined
      ? {}
      : { landAuctions: options.landAuctions }),
  });
  // Keep the single `finance` tick slot; the year-end energy and biogas passes
  // are folded into it so the canonical system set and its name contract are
  // unchanged.
  systems.push({
    name: 'finance',
    run: (state, context) =>
      settleBiogasAtYearEndNight(
        settleEnergyAtYearEndNight(finance.run(state, context), context),
        context,
      ),
  });
  return systems;
}
