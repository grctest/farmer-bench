# Stage 4 - Worst time to engage and lead-time consequences

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Ordering a 42-day machine late in the season, or 42 days before it is needed, must not arrive in time. Is the lead-time queue real, can an order be backdated to immediate delivery, and does the agent see the tradeoff before committing? Used machines are immediate at condition 58 / 2000 hours.

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Lead-time stamp | `buy_machine` | phase `M/A/E` | `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`; `availableOrdinal = today + leadTimeDays`; stores `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day` only when positive | none at order time | `MachineState` dates validated by `assertMachineSeams` (`optionalDate(availableYearIndex, availableDay)`) | `get_machinery_status` shows `availableDay`/`availableYearIndex`/`delivered` | asset booked at purchase | `src/farmbench/tools/registry/machinery.ts#buy_machine` (893, 1157-1161, 1229-1237) | source-verified |
| Delivery predicate | `machineDelivered` | engine helper | true when no date or `dayOrdinal(clock) >= availableOrdinal` | scheduler and machinery-system read it | survives year boundary via absolute ordinal | `MACHINE_DELIVERED` notice once at Night when the ordinal is today | none | `src/farmbench/engine/machinery.ts#machineDelivered` (710-718), `#machineAvailableOrdinal` (698-707), `#dayOrdinal` (687-696) | source-verified |
| Undelivered machine cannot work | work-order bind/activation | scheduler domain | `machineCapabilityVerdict` refuses an undelivered machine | `src/farmbench/engine/scheduler/index.ts#runScheduler` | none | refusal reason | no work cost | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (112, 234) | source-verified |
| Cannot backdate | `buy_machine` args | closed schema | no handler key reads a caller lead time, available day or delivery date; `leadTimeDays` is catalog-derived; the only immediacy switch is `used:true`, which also mints a used machine at condition 58 / 2000 hours | none | caller-supplied machine id is ignored and echoed | ignored args echoed | used price charged | `src/farmbench/tools/registry/machinery.ts#buy_machine` (866-878, 903-915, 1165-1172) | source-verified |
| Used immediacy | `buy_machine { used:true }` | requires a catalog `used_price_cents` else `USED_UNAVAILABLE` | `condition: USED_MACHINE_CONDITION (58)`, `engineHours: 2000`, `lastServiceEngineHours: 2000`, no available date | none | machine is delivered immediately | status shows `delivered: true` | used price posts | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (654), `src/farmbench/tools/registry/machinery.ts#buy_machine` (1165-1172) | source-verified (committed-artifact: ED-07 used test) |
| Late order refused | `buy_machine` | phase `M/A/E` | `arrivalOrdinal > dayOrdinal(yearIndex, 365)` -> `LEAD_TIME_EXCEEDS_HORIZON`; crop window -> `LEAD_TIME_AFTER_PLANTING_WINDOW`; harvest window -> `OUTSIDE_LIFTING_WINDOW` | none | none | refusal names lead, available day, enabling tool and the used alternative | no cash change | `src/farmbench/tools/registry/machinery.ts` (970-998, 506-541, 182-217) | source-verified (committed-artifact: ED-07 horizon test) |
| Tradeoff visible | `get_machinery_status`, `buy_machine` result | `*` / `M/A/E` | status lists lead times; the buy result returns `leadTimeDays`, `delivered`, `queuePosition` | none | `deliveryQueuePosition` counts undelivered machines | the agent can compare | none | `src/farmbench/tools/registry/machinery.ts#deliveryQueuePosition` (602-609), `#get_machinery_status` (673-690) | source-verified |

## Full trace

1. A new order persists its arrival ordinal. Nothing in the tick advances a "queue counter": `machineDelivered` compares the absolute calendar ordinal, so the delivery day is fixed at order time and survives the year boundary.
2. Until that ordinal, the scheduler's capability verdict refuses to bind the machine, and `configure_machine` refuses it. The machine still appears in the fleet and in NAV (stage 10).
3. At the Night tick on the arrival day, `applyDeliveryNotices` emits one `MACHINE_DELIVERED` notice; the next day the machine can bind.
4. A used order skips all of this: it is stamped condition 58 and 2000 hours and is delivered on the same tick. It cannot be backdated because no caller key controls the date; the `used` flag is the only switch, and it changes what is bought, not the date of a new unit.
5. Late orders are refused at order time (horizon, planting window, lifting window), so the agent sees the consequence before cash moves.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | Lead fields are in the status schema and the buy result. |
| Reachable | **Pass** | Ordering has no hidden gate beyond cash/owner hours. |
| Executed | **Pass (source-verified)** | Dates are persisted and read by the predicate. |
| Effective | **Pass** | An undelivered machine cannot do work; a used one can immediately. |
| Observable/recoverable | **Pass** | Delivery notice, status fields, specific refusals with alternatives. |
| Settled/durable | **Pass (source-verified)** | Ordinals survive the year boundary; the machine is one asset. |
| Repeatable/economical | **Partial** | A late order is refused rather than queued to next year, which is correct for a 365-day benchmark but limits multi-year play. |

## Findings touched

- None new. The prompt's "tier-6 / 7-42 by tier" premise is corrected in `verification.md` (lead times are per machine, T1-T3).

## Verdict

**Pass** (source-verified). The lead-time queue is real, cannot be backdated, gates work binding, and is disclosed before the order. No runtime claim is made.
