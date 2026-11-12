/** Assembles the canonical ordered set of simulation systems for a farm run. */

import type { EquipmentCatalog } from '../catalog/equipment.ts';
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type {
  AnimalCatalog,
  ApiaryCatalog,
  CropCatalog,
  EventsCatalog,
} from '../catalog/schemas.ts';
import { createAgronomySystem } from './agronomy.ts';
import { createApiarySystem } from './bees.ts';
import { createEventSystem } from './events.ts';
import { createFinanceSystem } from './finance-system.ts';
import { createLaborSystem } from './labor-system.ts';
import { createLivestockSystem } from './livestock.ts';
import { createMachinerySystem } from './machinery-system.ts';
import { createMarketSystem } from './market-system.ts';
import { DEFAULT_CAPACITY_RESOURCES } from './scheduler/capacity.ts';
import { createSchedulerSystem } from './scheduler/index.ts';
import type { TickSystem } from './tick.ts';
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
  /** Experiment knob threaded to the Night inspection lottery; not farm state. */
  readonly inspectionProbability?: number;
  /** Optional climate-regime tick hook override; defaults to the standard rollover. */
  readonly climate?: TickSystem;
  /** Optional supply-shock tick hook; supplied by the markets chunk. */
  readonly supplyShocks?: TickSystem;
  /** Optional NPC-competitor arena tick hook; supplied by the competition chunk. */
  readonly competitors?: TickSystem;
}

/** Builds the standard system set used by tool-driven and scripted runs. */
export function createStandardSystems(
  options: StandardSystemOptions = {},
): readonly TickSystem[] {
  const systems: TickSystem[] = [];
  systems.push(options.climate ?? createClimateSystem());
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
    }),
    createAgronomySystem(10),
  );
  if (options.animals !== undefined) {
    systems.push(createLivestockSystem(options.animals));
  }
  if (options.apiary !== undefined) {
    systems.push(createApiarySystem(options.apiary));
  }
  systems.push(
    createMachinerySystem(
      options.equipment === undefined ? {} : { equipment: options.equipment },
    ),
    createLaborSystem(),
    createMarketSystem(options.grainHandling),
  );
  if (options.supplyShocks !== undefined) {
    systems.push(options.supplyShocks);
  }
  if (options.competitors !== undefined) {
    systems.push(options.competitors);
  }
  systems.push(
    createFinanceSystem(
      options.inspectionProbability === undefined
        ? {}
        : { inspectionProbability: options.inspectionProbability },
    ),
  );
  return systems;
}
