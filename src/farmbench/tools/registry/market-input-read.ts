/** Read-side extras for the input-market quote tool. */

import {
  inputMarketObservation,
  REFUGE_ENABLING_TOOL,
  REQUIRED_REFUGE_PCT,
} from '../../engine/input-market.ts';
import type { FarmState } from '../../engine/state/types.ts';

// @lat: [[marketing-channels#Marketing channels#Input market read extras#In-transit exposure and refuge terms]]
/** Declared get_input_market filters the handler does not apply, as canonical keys. */
const INPUT_MARKET_READ_FILTER_ARGS: readonly (readonly string[])[] = [
  ['supplier_id', 'supplierId'],
  ['inputProductId', 'input_product_id'],
  ['limit'],
  ['cursor'],
  ['from_day', 'fromDay'],
  ['to_day', 'toDay'],
  ['year_index', 'yearIndex'],
  ['zone_id', 'zoneId'],
];

/** Echoes supplied read filters the input-market board does not honour. */
export function ignoredMarketReadArgs(
  input: Record<string, unknown>,
): readonly string[] {
  return INPUT_MARKET_READ_FILTER_ARGS.filter((group) =>
    group.some((key) => input[key] !== undefined),
  ).map((group) => group[0] as string);
}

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
