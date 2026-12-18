# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional**

## Claim under test

Enumerate underpowered tractor, no-till refusal, wet/frozen field, missing operator, grounded/broken cultivator, failed cold start, rejected repair and failed auction. Each rejection code is specific and non-destructive; `buildObservation` discloses the next enabling tool; a retry rebinds tractor and field without double-charging fuel or double-tilling; no rejected order changes soil, weeds or cash.

## Evidence matrix

| Failure | Rejection code | Non-destructive? | Next enabling tool / observation |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (`implement needs 150 hp but …`) | yes — returned before state write | `configure_machine` |
| No-till field | `TILLAGE_SYSTEM_CONFLICT` (`NO_TILL_FORBIDS_TILL`) | yes | `set_tillage_system` |
| Wet / non-trafficable field | `FIELD_NOT_TRAFFICABLE` / work-window code | yes — order queued/paused, no burn | `end_day` |
| Frozen pass | `TRAFFICABILITY` work-window / `COLD_START_REFUSED` | yes | `end_day` / `refuel` |
| Missing operator | `NO_OPERATOR` / work-order bind refusal | yes | hire/assign operator |
| Grounded / broken cultivator | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | yes | `repair_machine` |
| Failed cold start | `COLD_START_REFUSED` (summer diesel in freeze) | yes | `refuel` (winter diesel) |
| Rejected repair | `INSUFFICIENT_CASH`, skill gate, `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED` | yes — no cash/parts/condition write | `borrow_operating_line` / skilled worker |
| Failed auction | reserve not met → `not_sold`, fee posted once | yes — fee posted once only | `relist_machine_auction` |

| Aspect | Exact source symbol / file | Evidence class |
|---|---|---|
| Codes are specific | `checkMachineConfigure`, `machineCapabilityVerdict`, `registry-work-orders.ts`, `machinery-repair.ts`, `machinery-auction.ts` | source-verified |
| Non-destructive refusals | every rejection returns `{ state, code, data }` before posts | source-verified |
| `buildObservation` discloses next tool | `NOTICE_TOOL_BY_CODE` maps all above codes to enabling tools | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (~L4406-4462) | source-verified |
| Idempotent retry | dispatcher `idempotencyKey` caches calls; buy/order replay markers; repair once-key; auction listing marks | `src/farmbench/runner/dispatcher.ts#invokeToolDispatch` (~L1039-1042); handlers | source-verified |
| No double fuel/till on retry | idempotency returns cached envelope; work-order replay and once-keys prevent double post | same | source-verified |
| Missing operator disclosure | `NO_OPERATOR` names limit/worked hours; `crewHint → hire_worker` from `buildObservation` | `machinery.ts#buy_machine` (~L1046-1057); `observe.ts#buildObservation` | source-verified |

## Full trace

- **Public tool / action.** The failing tools (`start_work_order`, `activate_work_order`, `configure_machine`, `repair_machine`, `sell_machine`, auction tools, `refuel`, `lay_up_machine`) all route through `invokeTool` → validation → handler.
- **Registration/availability.** All are single registered, provider-visible tools; availability gated by phase/prerequisites.
- **Handler → engine mutation.** Refusal branches return the original state object unchanged; the dispatcher's invariant assertion only runs when `nextState !== session.run.state` (i.e., on real mutations).
- **Scheduler/Night.** Work-order recovery (`get_work_order_resume`, `get_night_resume_plan`, `resume_work_order`, `set_resume_conditions`) rebinds after the blocker clears.
- **Persisted state / invariants.** No state change on refusal; `stateHashBefore` is exposed on unchanged results as a non-destruction witness (`invokeToolInternal` ~L988-993).
- **Observation.** Enabling tools disclosed via notices and `buildObservation`; three identical failing calls lock for the phase with `LIMIT_REACHED` + recovery (`invokeToolCore` ~L1149-1175) — a harness guard, not an entity defect.
- **Ledger/NAV.** No cash/NAV post on a rejected path; once-keys guard the few paths with partial effects (repair, auction failure).
- **Recovery.** Each code names a concrete enabling tool; retry rebinds without double charge via idempotency and once-keys.

Back to [index](README.md).
