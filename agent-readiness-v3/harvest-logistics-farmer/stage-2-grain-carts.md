# Stage 2 — Grain carts

Can the agent assign grain carts to keep combines fed, and does cart capacity drive a real combine-starvation outcome?

## Intended behavior

`lat.md/crop-operations.md#Harvest logistics` says `assignGrainCart` "estimates combine starvation from cart capacity". The prompt's persona assigns carts to stop combine starvation and expects starvation to be punished (stage 7). `src/farmbench/engine/harvest-logistics.ts:11-15` publishes `CART_CAPACITY_BU = 250` and `COMBINE_THROUGHPUT_BU_H = 900`.

## What works now

- `manage_harvest action=cart` is reachable through the public dispatcher and creates a seam record with a computed starvation estimate (probe: 250 bu cart → `starvationRisk: 0.722`; 900 bu cart → `0`). The math is `1 - cartCapacityBu / COMBINE_THROUGHPUT_BU_H`, clamped to `[0,1]` (`src/farmbench/engine/harvest-logistics.ts:85`).
- An unknown `orderId` is correctly rejected with `NOT_FOUND` (probe: `WO-DOES-NOT-EXIST`).
- The record is persisted in `state.extendedSystems.harvestLogistics.carts` and surfaced by `manage_harvest status` and by alerts in `buildObservation` (`src/farmbench/engine/observe.ts:938`).
- The fallback schema exposes `orderId`, `cartId` and `cartCapacityBu` for `manage_harvest`, so a native tool caller can send them.

## What is broken or missing now

- **No physical cart exists.** There is no cart in the catalog, in `FarmState`, or in `get_action_capacity`. `cartId` is any string the caller supplies and `cartCapacityBu` is whatever number the caller supplies. There is nothing to allocate and nothing to run out of.
- **Starvation is advisory only.** `starvationRisk` is consumed in exactly two places: the alert filter (`src/farmbench/engine/harvest-logistics.ts:204`) and the invariant bound check (`src/farmbench/engine/state/invariants-extra.ts:820`). It never reaches `src/farmbench/engine/scheduler/index.ts` or `src/farmbench/engine/yield.ts`. A 250 bu cart raises a medium alert but does not reduce harvest throughput, delay the work order, or cut yield. "Stopping combine starvation" has no mechanical payoff.
- **Any work order is accepted.** `assignGrainCart` only checks `state.workOrders.find(id)` (`...harvest-logistics.ts:79`); a `till` order was accepted in the probe. There is no `operation === 'harvest'` gate, so a cart can be "assigned" to work a combine never touches.
- **Duplicate ids.** The record id is `CART-${orderId}` (`...harvest-logistics.ts:90`), so assigning two carts to one order produced two records both with `id: CART-WO-001`. `assertHarvestLogisticsState` checks collection caps and numeric bounds but not id uniqueness (`src/farmbench/engine/state/invariants-extra.ts:809`), so the duplicates persist silently.
- **Critical validation crash (HL-2).** `cartCapacityBu` is taken from the tool argument with no lower bound (`src/farmbench/tools/registry/harvest-logistics.ts:37`). Passing `cartCapacityBu: 0` succeeded at the tool boundary, but the next tick's `assertStateInvariants` threw `TypeError: cart assignment is invalid` from `assertHarvestLogisticsState` (`src/farmbench/engine/state/invariants-extra.ts:819`) and aborted the run. Reproduction: `start_work_order` → `manage_harvest action=cart cartCapacityBu=0` → `advance_one_day` → crash.

## Exact fixes

1. In `assignGrainCart` (`src/farmbench/engine/harvest-logistics.ts:73`), reject non-harvest work orders (`order.operation !== 'harvest'` → a `VALIDATION_ERROR` code) and reject `cartCapacityBu < 1` before writing the record, matching the invariant at `invariants-extra.ts:819`. Also make the record id unique by appending the cart id or a sequence (`CART-${orderId}-${cartId}`), and add an id-uniqueness check to `assertHarvestLogisticsState`.
2. Wire the estimate into settlement. In `src/farmbench/engine/scheduler/index.ts#runScheduler`, when progressing a harvest work order, look up matching cart assignments via `logisticsFor(state)` and apply a throughput/duration penalty (and hence a fuel/wear and timeliness effect) proportional to `starvationRisk`; alternatively multiply harvest settlement in `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` by a cart-coverage factor. Without this, the mechanic stays cosmetic.
3. Model carts as a bounded fleet in state (e.g. `HarvestLogisticsState.cartFleet`), expose it through `get_action_capacity`/`buildObservation`, and validate `cartId` against the fleet instead of accepting arbitrary strings. If product scope keeps carts advisory, rename `starvationRisk` to `advisoryStarvationEstimate` and remove the persona-facing claim that cart assignment stops starvation.
