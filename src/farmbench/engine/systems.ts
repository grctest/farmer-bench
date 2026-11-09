/** Assembles the canonical ordered set of simulation systems for a farm run. */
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

export interface StandardSystemResources {
  readonly crew: number;
  readonly machines: number;
  readonly trucks: number;
}

export interface StandardSystemOptions {
  readonly resources?: StandardSystemResources;
  readonly animals?: AnimalCatalog;
  readonly apiary?: ApiaryCatalog;
  readonly crops?: CropCatalog;
  readonly grainHandling?: GrainHandlingCatalog;
  readonly events?: EventsCatalog;
  /** Experiment knob threaded to the Night inspection lottery; not farm state. */
  readonly inspectionProbability?: number;
}

/** Builds the standard system set used by tool-driven and scripted runs. */
export function createStandardSystems(
  options: StandardSystemOptions = {},
): readonly TickSystem[] {
  const systems: TickSystem[] = [];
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
    createMachinerySystem(),
    createLaborSystem(),
    createMarketSystem(options.grainHandling),
    createFinanceSystem(
      options.inspectionProbability === undefined
        ? {}
        : { inspectionProbability: options.inspectionProbability },
    ),
  );
  return systems;
}
