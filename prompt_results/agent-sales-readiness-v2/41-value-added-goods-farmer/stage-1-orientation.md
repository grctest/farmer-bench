# Stage 1 — Orientation

The agent needs to see which finished lots exist, their grade, engine price, expected revenue and days to expiry before committing to a sale. Some of this is now reachable, but the default `get_observation` view still collapses the whole enterprise to five counters and the one sales opportunity that fires on a `VAL-LOT-` id names a tool that cannot settle it.

## What works

- `get_value_added_status` (`src/farmbench/tools/registry/value-added-processing.ts:64-96`, registered in `registry.ts:141`) publishes owned lines, batches, and a `finishedLots` array where each lot carries `salePriceCentsPerKg` from `finishedGoodPriceCentsPerKg` and `expectedRevenueCents`. This is the lot-level read the persona needs and it is live and read-only.
- `buildObservation` includes a `valueAdded` view whenever the optional seam exists (`src/farmbench/engine/observe.ts:1048-1054,1379-1383`).
- The spoilage alert is live now: `valueAddedAlerts` (`src/farmbench/engine/observe-alerts.ts:1124-1138`) is spread into the alert set at `src/farmbench/engine/observe-views.ts:1789`, and the common post-processing map infers `enablingTool:'get_value_added_status'` from its `call get_value_added_status` message (`observe-views.ts:1791-1802`). This closes the v1 "no enabling tool" gap.

## What is broken or missing for an AI agent

- `valueAddedObservation` (`observe-alerts.ts:1140-1152`) still returns only `hasLines`, `lineCount`, `batchCount`, `batchesInFlight` and `spoiledBatches`; no lot id, grade, price or expiry. An agent reading only `get_observation` cannot identify which lot to sell.
- The `specialty_sale` opportunity activates on a `VAL-LOT-` id (`src/farmbench/engine/profit-opportunities.ts:379-390`) but its `tool` is `settle_specialty_contract` (`:42-46`), which needs a signed contract. The working finished-good tools (`sell_product`/`sell_direct`) appear only under generic `direct_sale` (`:36-40`).
- `valueAddedAlerts` carries no explicit `requires`; the enabling tool exists only through the message regex, so any future message reword silently drops it.

## How to fix

- Project a bounded `finishedLots` array into `Observation['valueAdded']` from `get_value_added_status`'s data: `lotId`, `productId`, `grade`, `salePriceCentsPerKg`, `expectedRevenueCents`, `expiresOnAbsoluteDay`, `spoiled`.
- Split the opportunity: a `finished_good_sale` entry with `tool:'sell_product'` gated on a `VAL-LOT-` lot, leaving `settle_specialty_contract` gated on a real signed contract.
- Give `valueAddedAlerts` an explicit `requires:'get_value_added_status'` instead of relying on regex inference.

## Evidence

- `src/farmbench/tools/registry/value-added-processing.ts:64-96`; `src/farmbench/engine/observe.ts:1048-1054,1379-1383`; `src/farmbench/engine/observe-alerts.ts:1124-1152`; `src/farmbench/engine/observe-views.ts:1789-1802`; `src/farmbench/engine/profit-opportunities.ts:379-390,42-46`. [[lat.md/tools#Observations]] [[lat.md/agent-readiness]]
- Probe availability: the `--seed 1` dispatcher probe was blocked by EIO (see [stage-7-probe.md](stage-7-probe.md)); all claims here are source-verified caller chains.
