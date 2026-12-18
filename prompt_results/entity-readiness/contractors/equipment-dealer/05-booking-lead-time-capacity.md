# Stage 5 - Booking, lead time and capacity

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Are new-machine lead times integer days counted through `runTick`? Do used machines arrive immediately at condition 58 / 2000 hours? Is there an invented dealer capacity limit, are orders idempotent, and can duplicate requests double-order or double-charge?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Integer-day lead | `buy_machine` | phase `M/A/E` | `availableOrdinal = dayOrdinal(yearIndex, day) + leadTimeDays`; both operands are safe integers (catalog lead is `Type.Integer` 0..365) | `runTick` advances the clock one phase; `machineDelivered` compares integer ordinals every tick | `availableYearIndex/Day` are integers; `assertMachineSeams` validates them | delivery notice on the Night tick | none | `src/farmbench/engine/machinery.ts#dayOrdinal` (687-696), `src/farmbench/catalog/equipment.ts` (115), `src/farmbench/engine/tick.ts#runTick` (83-120) | source-verified |
| Used immediacy | `buy_machine { used:true }` | used price required | `condition 58`, `engineHours 2000`, `lastServiceEngineHours 2000`, `leadTimeDays 0` (no available date) | none | machine is immediately bindable | status `delivered: true` | used price posts | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (654), `src/farmbench/tools/registry/machinery.ts#buy_machine` (1165-1172) | source-verified (committed-artifact: ED-07) |
| Capacity limits | `buy_machine`, `lease_machine`, auction tools | machinery domain | no cap on undelivered purchases; one unit per catalog model via `duplicateEquipmentAcquisition`; auction listings capped by `FOUNDATION_BOUNDS.maxMachineAuctions` | none | fleet array; auction array bounded | status does not disclose the one-per-model cap | none | `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition` (593-600), used at 963-969 and 1759-1765; `src/farmbench/engine/state/invariants-foundation.ts#assertAuctionSeams` (625-661) | source-verified (EQD-12) |
| Order idempotency | `buy_machine` | phase `M/A/E` | order marker `equipment_order:<key>:<machineId>` on `programsState.applications`; replay branch returns `idempotentReplay` | none | marker persisted; `nextMachineId` reads it as an id reference | replay result | no second charge | `src/farmbench/tools/registry/machinery.ts#equipmentOrderKey` (254-269), `#buy_machine` (916-957) | source-verified (EQD-11) |
| Duplicate order | `buy_machine` | phase `M/A/E` | second unit of the same catalog equipment is refused `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine`; duplicate machine id `DUPLICATE_MACHINE`; duplicate loan id `DUPLICATE_FINANCING` | none | none | specific codes | no cash change | `src/farmbench/tools/registry/machinery.ts#buy_machine` (958-969, 1109-1118) | source-verified (committed-artifact: ED-01 negative) |
| Rollback on failure | dispatcher | session boundary | handlers return the original state on every refusal; the dispatcher commits only the returned state after invariant checks | n/a | `assertStateInvariants(nextState)` before commit | rejection envelope | no partial posting | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1555-1640) | source-verified |

## Full trace

1. An order computes its arrival ordinal in whole days and stamps it. Every tick, `machineDelivered` compares the clock's integer ordinal; no fractional or hours-based queue exists.
2. The used path never stamps a date: it mints a machine at condition 58 and 2000 hours, delivered immediately.
3. There is no invented numerical "dealer capacity": any number of distinct catalog models can be on order. The real limits are one unit per catalog model (undisclosed) and the bounded auction slots.
4. The order marker intends to make repeats idempotent, but its key includes the freshly allocated machine id, so a post-commit repeat gets a new key and never hits the replay branch. The guard that actually prevents a second order is `duplicateEquipmentAcquisition`. A duplicate call is therefore refused rather than replayed, and no double charge occurs either way.
5. On any refusal the handler returns the input state; the dispatcher's invariant check runs before commit, so no partial order or charge survives.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | `used`, `options`, `recommendationId` are declared provider keys. |
| Reachable | **Pass** | Cash/owner-hour gates only. |
| Executed | **Pass (source-verified)** | Integer ordinals persisted and compared each tick. |
| Effective | **Pass** | Delivery gates binding; used machines bind immediately. |
| Observable/recoverable | **Partial** | Specific codes for duplicates and horizon, but the one-per-model cap is not disclosed. |
| Settled/durable | **Pass (source-verified)** | Dates are absolute and year-boundary safe. |
| Repeatable/economical | **Partial** | Repeat purchases work after a sale (ED-01), but the idempotency replay is unreachable. |

## Findings touched

- EQD-11 (Low): unreachable idempotency replay.
- EQD-12 (Low): undisclosed one-unit-per-model fleet cap.

## Verdict

**Partial** (source-verified). Lead-time counting, used immediacy and no-double-charge hold; capacity disclosure and the idempotency mechanism do not. No runtime claim is made.
