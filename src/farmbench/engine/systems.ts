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
import { createEventSystem } from './events.ts';
import { createFinanceSystem } from './finance-system.ts';
import { createLaborSystem } from './labor-system.ts';
import { createLivestockSystem } from './livestock.ts';
import { createMachinerySystem } from './machinery-system.ts';
import type { DieselCatalogQuote } from './machinery.ts';
import { createMarketSystem } from './market-system.ts';
import { DEFAULT_CAPACITY_RESOURCES } from './scheduler/capacity.ts';
import { createSchedulerSystem } from './scheduler/index.ts';
import type { GridWorld } from './spatial/grid-tick.ts';
import type { RunConfigState } from './state/advanced-systems-state.ts';
import { createSupplyShockSystem } from './supply-shocks.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem, TickSystemName } from './tick.ts';
import { createClimateSystem } from './weather.ts';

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
  /** Catalog-backed ecosystem programmes settled by finance. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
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
  | 'equipment'
  | 'dieselProduct'
  | 'supplyShocks'
  | 'ecosystemPrograms'
  | 'certificationDefinitions'
  | 'climateCatalog'
> {
  // Standard runs keep their comparability-frozen domain systems, but the
  // climate catalog and equipment fuel rates are scored physics for every
  // ruleset. In particular the machinery system must burn the catalog L/h
  // (rather than the provisional 12 L/h fallback) against the catalog-sized
  // starting tank, or a single work phase can drain it and strand the order.
  // Supply shocks are a scored system for every run; the frequency multiplier
  // stays a roll input inside the supply-shock system, not an enablement gate.
  const shocksEnabled = true;
  const dieselProduct = catalog.products.products.find(
    (product) => product.id === 'diesel',
  );
  return {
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

// @lat: [[design-decisions#Design decisions#Comparability contracts]]
// @lat: [[simulation#Simulation core#Tick ordering]]
/** Names the exact system set createStandardSystems builds for the same options.
 *
 * Purpose: the single contract for tick completeness — runTick asserts the
 * assembled set matches this list exactly. Keep the conditionals below in sync
 * with createStandardSystems: climate/scheduler/agronomy/machinery/labor/markets/
 * finance always run; events/livestock/apiary/supplyShocks/competitors run when
 * their option is present. (scoring/observation are reporting passes, never ticks.)
 */
export function standardSystemNames(
  options: StandardSystemOptions = {},
): readonly TickSystemName[] {
  return [
    'climate',
    ...(options.events === undefined ? [] : (['events'] as const)),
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
    createMachinerySystem(
      options.equipment === undefined ? {} : { equipment: options.equipment },
    ),
    createLaborSystem({
      ...(options.crops === undefined ? {} : { crops: options.crops }),
    }),
    createMarketSystem(options.grainHandling),
  );
  if (options.supplyShocks !== undefined) {
    systems.push(options.supplyShocks);
  }
  if (options.competitors !== undefined) {
    systems.push(options.competitors);
  }
  systems.push(
    createFinanceSystem({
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
    }),
  );
  return systems;
}
