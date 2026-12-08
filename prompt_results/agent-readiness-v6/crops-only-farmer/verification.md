# Verification record — crops-only farmer

## What was verified

- Work-order lifecycle functions exist and are internally consistent: `createWorkOrder` (`engine/scheduler/work-orders.ts:570`), `advanceWorkOrder` (`:1125`), `completeWorkOrder` (`:1437`), `isOrderCoverageComplete` (`:1322`), with `assertCoverageInvariants` (`:1379`).
- Planting seed is consumed at dispatch, not proposal, with a queued `order_input` recovery (`engine/scheduler/index.ts:1329-1384`).
- `scheduleHaulBooking` is a helper (`tools/registry/logistics.ts:607`) used by `sell_spot` (`markets-tool-sell-spot.ts:79,357`) and is not a registered tool.
- `settledLotPriceCents` applies lot-carried quality over caller grade (`engine/market-sale-paths.ts:474-563`).
- `estimateDrying` computes engine-owned shrink/hours/fuel (`engine/drying.ts:144-193`); `MAX_DRYER_BUSHELS_PER_CALL` uses a literal 10-hour basis (`:64-65`).

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI. Runtime **not re-probed**.
- Full proposal→activation→scheduler→completion→settlement chain; all availability predicates; one-time settlement across outlets.
- Persona economics (CRO-01) and zone VRI under `standard` (CRO-03).

## rg / grep queries used

- `export function (createWorkOrder|advanceWorkOrder|completeWorkOrder|isOrderCoverageComplete|allocateWorkOrderId|sortWorkOrders)`
- `seed|Seed` in `engine/scheduler/index.ts`
- `scheduleHaulBooking|schedule_haul` (registry scoped)
- `export function settledLotPriceCents`, `export function cropSaleRedirectFor`
- `MAX_DRYER_BUSHELS_PER_CALL`

## Evidence summary

| Class | Use |
|---|---|
| source-verified | work-order invariants, seed-at-dispatch, helper-vs-tool, settlement quality override, drying math |
| committed-artifact | `lat.md/scheduler.md`, `lat.md/crops.md`, `lat.md/crop-operations.md` |
| runtime-probed | none |
| historical | CRO-01, CRO-03 |

## Fixed setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

**Re-verified (source-verified):** CRO-A (the four prompt-named `lat.md` files are still absent); CRO-B (`drying.ts:62-65` still derives the cap from a literal 10-hour basis); work-order owners `createWorkOrder:570`, `advanceWorkOrder:1125`, `isOrderCoverageComplete:1322`, `completeWorkOrder:1437`; `settledLotPriceCents` at `market-sale-paths.ts:474`.

**New:** NEW-01 (High) - the zoned harvest commit (`crop-zone-commit.ts:433-578`) calls `harvestZone` (`crop-zones.ts:991-1216`) without moisture, combine loss or quality inputs and appends a lot id with no year/sequence (`crop-zones.ts:1131`, append at `crop-zone-commit.ts:537-556`); wet grain therefore escapes moisture shrink/dockage, drying cost and quality refusals.

**Could not re-verify:** no dispatcher probe, model provider, `bun test`, check chain or lat CLI; runtime is not re-probed and no proposal→activation→completion→settlement chain was executed.

**Queries used:** `MAX_DRYER_BUSHELS_PER_CALL|PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR|window hours`, `export function settledLotPriceCents`, `export function (createWorkOrder|advanceWorkOrder|completeWorkOrder|isOrderCoverageComplete)`, `harvestZone(`, `taskAssignments` (for the shared settlement contrast).

**Evidence-class summary:** source-verified - both originals and NEW-01; committed-artifact - `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scheduler.md`; runtime-probed - none; historical - CRO-01/CRO-03.
