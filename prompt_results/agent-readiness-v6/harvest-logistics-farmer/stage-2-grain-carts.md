# Stage 2 - Grain carts

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tool/action | `manage_harvest action=cart` (`src/farmbench/tools/registry/harvest-logistics.ts:26-60`) |
| Phase | `M/A/E` |
| Schema | generated fallback; `orderId/order_id`, `cartId/cart_id`, `cartCapacityBu` are declared in `input-schema-fallbacks.json` for `manage_harvest` |
| Handler | `assignGrainCart` (`src/farmbench/engine/harvest-logistics.ts:80-114`) |
| Requirements | order id must exist in `state.workOrders` (`:86-87`), capacity finite >= 1 (`:88-90`), record cap 12 (`:91-94`) |
| Mutation | appends a `CartAssignment` to `extendedSystems.harvestLogistics.carts` (`:99-113`) |
| Persisted state | `CartAssignment {id, orderId, cartId, cartCapacityBu, starvationRisk}` |
| Observation | `harvestLogisticsAlerts` when `starvationRisk > 0.5` (`harvest-logistics.ts:226-241`; merged at `observe-views.ts:4438`) |
| Invariants | `assertHarvestLogisticsState` bounds ids and `starvationRisk` 0..1 (`src/farmbench/engine/state/invariants-extra.ts:1077-1100`) |
| Scheduling effect | **none** - grep `harvestLogistics|starvationRisk` shows no scheduler, completion or yield reader |

## Answering the stage questions

- **Is cart capacity caller-authored?** Yes: `cartCapacityBu` is a caller number
  (default `CART_CAPACITY_BU = 250`, `harvest-logistics.ts:13,84`), and `cartId`
  is an arbitrary string with no machine-existence check. No machine capacity or
  ownership is consulted.
- **Are duplicate assignments prevented?** No: ids are uniqued by
  `uniqueNoticeId` (`:100`), but the same `orderId`/`cartId` can be assigned
  again and again up to the 12-record cap, each adding an identical alert.
- **Does starvation change throughput/yield?** No. `starvationRisk` is a pure
  function of the caller capacity (`1 - capacity/900`, `:95-98`) and is read
  only by the alert formatter and the invariant. No combine work rate, fuel,
  or lot quantity reads it.

## Stage verdict

**Not functional as a coordination mechanic.** The action is exposed and
reachable, but it is an alert-only record with caller-authored capacity -
the prior V33-01 finding is re-derived as still open.
