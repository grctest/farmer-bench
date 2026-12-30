# 11. Failure modes and recovery

## Scope

Enumerate the baler failure surface — underpowered tractor, wet/rained-on windrow, untrafficable field, missing operator, combustion-risk bales, grounded/broken baler, failed cold start, rejected repair, full storage, failed auction — and verify each rejection is specific and non-destructive, that observation discloses the next enabling tool, and that retry rebinds without double-charging or double-baling.

## Evidence matrix

| Failure | Code(s) | Enabling tool / recoverable? | Evidence class | Result |
|---|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (reason names 75 hp) | `configure_machine`; not a dedicated code (F-BAL-10) | source-verified | Pass with friction |
| Wet / curing windrow | `WET_BALING_COMBUSTION_RISK`, `PREREQUISITE` → `FORAGE_BALE_BLOCKED` (resumable) | windrow retained; retry after curing | source-verified | Pass (cost reversal partial — F-BAL-03) |
| Untrafficable field | `workWindowGateForOrder` code (`UNSAFE_WINDOW`/trafficability) with `enablingTool` | retry after dry; `trafficOverride` forces with wear | source-verified | Pass |
| Missing operator | `NO_OPERATOR` / `OPERATOR_EXHAUSTED` | `manage_workforce` / `hire_worker` | source-verified | Pass |
| Combustion-risk bales | `FORAGE_COMBUSTION` notice (Night) | `manage_forage` → `sell_forage`; residual sellable | source-verified | Pass |
| Grounded / broken baler | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`), `machineGrounded`, breakdown pause | `repair_machine` | source-verified | Pass |
| Failed cold start | `coldStartRiskPct` + breakdown; `MACHINE_COLD_EXPOSURE` | `lay_up_machine` / `unlay_machine` / `repair_machine` | source-verified | Pass |
| Rejected repair | `INSUFFICIENT_CASH`, `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE` | no debit on refusal | source-verified | Pass |
| Full storage | `STORAGE_FULL` with `nextStorage` or `enablingTool: sell_forage` | `manage_forage` | source-verified | Pass |
| Failed auction | `not_sold` + `MACHINE_AUCTION_UNSOLD` + 7,500¢ once | `relist_machine_auction` | source-verified | Pass |
| Rejected bale creates no bale/feed/cash | `applyForageWorkOrderCompletion` returns `forageBaleBlockedNotice` and does not mint a lot | — | source-verified | Pass (single lot guard) |
| Seed/list of recovery tools | `NOTICE_TOOL_BY_CODE` (`FORAGE_BALE_BLOCKED → manage_forage`) | `src/farmbench/engine/observe-alerts.ts` (5695) | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | every refusal returns `{ state, code, data }` and no state mutation; `data.enablingTool` present on most. |
| Registration / availability | refusal surfaces on `manage_forage`, `start_work_order`, `activate_work_order`, `configure_machine`, `repair_machine`, `hire_contractor`, `lay_up_machine`. |
| Handler | `baleForage` / `applyForageWorkOrderCompletion` return the blocked notice; scheduler `requeueBlockedWorkOrder` re-queues the same order (no double completion). |
| Engine mutation | the windrow stays `status !== 'baled'`; no inventory lot added; `reverseWorkOrderCosts` reverses ledger items (but not wear — F-BAL-03). |
| Scheduler / Night caller | `createSchedulerSystem` requeues `forage_bale_blocked` once and reverses the ledger. |
| Persisted state & invariants | no new lot; no `bale` count increment; order status `queued`. |
| Observation / alert | `buildObservation` exposes `FORAGE_BALE_BLOCKED` and enabling tool; `get_machinery_status` shows `grounded`, `partsStatus`, `readyTick`. |
| Ledger / NAV settlement | refusal posts no cash; reversal is once-keyed. |
| Exact source symbol(s) | `src/farmbench/engine/forage.ts#forageBaleBlockedNotice`, `#isForageBaleBlockedResult`; `src/farmbench/engine/scheduler/index.ts#requeueBlockedWorkOrder`, `#reverseWorkOrderCosts`; `src/farmbench/engine/observe-alerts.ts` (`NOTICE_TOOL_BY_CODE`). |

## Detail

- **Non-destructiveness** — a blocked bale leaves the windrow intact and resumable; retry requires only re-dispatching the queued order (no new order id, so no duplicate lot).
- **Partial recovery** — the cost reversal is ledger-only (F-BAL-03); machine condition wear from the refused pass is not restored.
- **Specificity** — rejection codes are named and distinct except the shared underpowered-tractor code (F-BAL-10).

## Stage status

**Partially functional (source-verified)** — specific codes and enabling tools exist; cost/wear reversal on a refused bale is partial. No runtime probe.
