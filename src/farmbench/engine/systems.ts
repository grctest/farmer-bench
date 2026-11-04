import { createAgronomySystem } from './agronomy.ts';
import { createFinanceSystem } from './finance-system.ts';
import { createLaborSystem } from './labor-system.ts';
import { createMachinerySystem } from './machinery-system.ts';
import { createMarketSystem } from './market-system.ts';
import { createSchedulerSystem } from './scheduler/index.ts';
import type { TickSystem } from './tick.ts';

export interface StandardSystemResources {
  readonly crew: number;
  readonly machines: number;
  readonly trucks: number;
}

/** Builds the standard crops-only system set used by tool-driven and scripted runs. */
export function createStandardSystems(
  resources: StandardSystemResources = { crew: 2, machines: 1, trucks: 1 },
): readonly TickSystem[] {
  return [
    createSchedulerSystem({ resources }),
    createAgronomySystem(10),
    createMachinerySystem(),
    createLaborSystem(),
    createMarketSystem(),
    createFinanceSystem(),
  ];
}
