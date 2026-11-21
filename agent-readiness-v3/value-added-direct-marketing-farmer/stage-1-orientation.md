# Stage 1 — Orientation

## Intended behavior

The agent must be able to discover, purely through read-only public tools, what value-added capital it owns, what finished lots are on hand and what they are worth, what revenue/cost levers are available, and what payables are coming. The design says observation and memory tools ground the agent before it acts ([lat.md/tool-catalog#Observation and memory](../../lat.md/tool-catalog.md#observation-and-memory)), `get_profit_levers` is a read-only list of revenue and cost-saving levers with prerequisite tools ([lat.md/tool-catalog#Info, compliance, and systems](../../lat.md/tool-catalog.md#info-compliance-and-systems)), and `get_upcoming_obligations` aggregates the payable wall ([lat.md/finance#Obligations, tax, and bankruptcy](../../lat.md/finance.md#obligations-tax-and-bankruptcy)). Value-added state is an optional extended seam so farms without lines are byte-identical ([lat.md/crop-operations#Value-added processing](../../lat.md/crop-operations.md#value-added-processing)).

## What works now

All four orientation tools are registered, reachable in every phase, and returned real data on the seed-1 probe:

- `get_value_added_status` → `OK {lines:[], batches:[], finishedLots:[]}` on a fresh farm. `src/farmbench/tools/registry/value-added-processing.ts:66-96` publishes owned lines, batches, and an enriched `finishedLots` list whose `salePriceCentsPerKg` and `expectedRevenueCents` come from `finishedGoodPriceCentsPerKg` (`src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:133-141`).
- `get_postharvest_status` → `OK` with installed lines, today's processed kg, and the full `POSTHARVEST_LINES` profile table (`src/farmbench/tools/registry/crop-animal-expansion.ts#get_postharvest_status:121-137`; profiles at `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:14-59`).
- `get_profit_levers` → `OK` with a lever list. Value-added levers (`value_added_line`, `value_added_batch`, `direct_sale`, `specialty_sale`) are defined in `src/farmbench/engine/profit-opportunities.ts:23-45` with state-backed availability (`:298-301`) and scoring (`:405-412`).
- `get_upcoming_obligations` → `OK {items:[lease rent 450,000c due day 1], totalCents:450000, ...}` via `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, as described in [lat.md/finance](../../lat.md/finance.md#obligations-tax-and-bankruptcy).
- Observation carries `Observation.valueAdded` (`src/farmbench/engine/observe.ts:566`), populated at `:1253-1256` from `valueAddedObservation` (`:1908`) and a `value_added:spoilage` alert at `:1892-1906`. This closes v2 F-07.
- Fallback schemas exist for `get_value_added_status` (`["action","lineId","batchId"]`) and `process_value_added_batch` (includes `lineId`, `lotId`) in `src/farmbench/tools/input-schema-fallbacks.json`; `fallbackArgKeysFor` merges common keys. This closes v2 F-09.

## What is broken or missing now

- Orientation is correct but **cannot foresee F-13**: `get_value_added_status` reports expected revenue from a finished lot's nominal quantity/price with no warning that the lot's fractional quantity will fail `assertStateInvariants` on the next phase close (`src/farmbench/engine/state/invariants.ts#assertNonNegative:886-889,949-961`). An agent following this advice into `sell_product` will crash the session before settlement.
- `get_profit_levers` advertises `value_added_batch` as available once a line exists (`profit-opportunities.ts:301`), but the operation is currently unsafe (see stage 4). The prerequisite signal overstates readiness.
- The `requires` strings for the value-added levers are generic (e.g. "a processing line") and do not name the raw-lot prerequisites (`collect unit:'kg'` milk, or `process_livestock` by-product), which matters because those paths are partially dead (stage 2).

## Exact fixes

1. Fix F-13 first (see stage 4 / findings-and-fixes.md). Orientation then becomes truthful without any change here.
2. `src/farmbench/engine/profit-opportunities.ts#availabilityFor`: gate `value_added_batch` on the existence of a *safe* raw lot (integer-quantity, accepted product id), not only on `lines.length > 0`, and put the raw-lot prerequisite tool names in the lever's `requires` string.
3. Add an observation field such as `valueAdded.unsafeLotIds` listing finished lots with non-integer quantities so `get_value_added_status` can surface the hazard before the invariant fires.
