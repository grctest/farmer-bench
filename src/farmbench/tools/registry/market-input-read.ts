/** Read-side extras for the input-market quote tool. */

import {
  inputMarketObservation,
  REFUGE_ENABLING_TOOL,
  REQUIRED_REFUGE_PCT,
} from '../../engine/input-market.ts';
import type { FarmState } from '../../engine/state/types.ts';

// @lat: [[marketing-channels#Input market read extras#In-transit exposure and refuge terms]]
/** In-transit exposure and the published refuge terms an agent must honour. */
export function inputMarketExtras(state: FarmState): {
  readonly inputOrdersInTransitCents: number;
  readonly scheduledInputOrders: number;
  readonly seedShortageAlerts: readonly unknown[];
  readonly refugeTerms: {
    readonly requiredRefugePct: number;
    readonly enablingTool: string;
  };
} {
  return {
    ...inputMarketObservation(state),
    refugeTerms: {
      requiredRefugePct: REQUIRED_REFUGE_PCT,
      enablingTool: REFUGE_ENABLING_TOOL,
    },
  };
}
