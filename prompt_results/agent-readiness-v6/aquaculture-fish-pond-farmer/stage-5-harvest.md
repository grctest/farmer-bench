# Stage 5 — Harvest

Stage verdict: **Partially functional** (F14-07, Low). Evidence: **source-verified** (F14-02/F14-03 fixed and re-verified).

## Scope

`harvest_fish_pond`; automatic work-order creation, real `harvest` operation, field/capacity binding, activation/completion path, crew requirement, maturity gate, surviving-fish quantity, grade and unique lot id; rejection enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `harvest_fish_pond` and work-order tools registered once. | source-verified |
| Reachable | Auto-books `proposed` order, returns `QUEUED` + `activate_work_order`; active/field/crew checks in handler. | source-verified |
| Executed | `createFishHarvestWorkOrder` (409-450), `harvestFishPond` (773-910) bind the real `harvest` operation. | source-verified |
| Effective | Maturity gate is `growthDays <= 0`, not 120 days (F14-07); immature harvest gets a grade downgrade. | source-verified |
| Observable/recoverable | `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` name registered enabling tools (F14-02/F14-03). | source-verified |
| Settled/durable | Surviving fish → integer-lb graded lot with unique id; value from catalog provisional price. | source-verified |
| Repeatable/economical | Second harvest without a new lot rejected; work order non-replayable. | source-verified |

## Complete trace

- **Public tool / action and schema:** `harvest_fish_pond`, `activate_work_order`.
- **Registration and availability predicate:** Active work order matching pond field; crew requirement.
- **Handler:** `harvestFishPond` validates order status/field, computes surviving quantity and grade, mints lot.
- **Engine mutation:** Work order consumed; fish inventory lot created; grade A at >=120 days, B/C below.
- **Scheduler / Night caller:** `scheduler` system activates and completes the work order.
- **Persisted state and invariants:** Unique lot id; `assertExpansionState` validated.
- **Observation / alert:** Enabling tools named on work-order rejections.
- **Ledger / NAV / settlement:** Harvest valuation from `fishProvisionalPrice`; lot value in inventory NAV.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#harvestFishPond:773-910 / #createFishHarvestWorkOrder:409-450; src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder; src/farmbench/engine/scheduler/index.ts#runScheduler; src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries.

## Positive path

Advance 120 days, activate the auto-booked harvest order and harvest; assert grade A and full 1.5 lb/fingerling quantity.

## Negative / guard path

Harvest after one growth day; assert either `NOT_READY` or a disclosed immature grade/reduced value (F14-07). Attempt harvest without activating the order; assert `WORK_ORDER_NOT_ACTIVE`.

## Findings raised in this stage

F14-07. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
