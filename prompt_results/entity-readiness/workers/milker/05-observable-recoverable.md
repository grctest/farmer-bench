# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Specialty/skill/fatigue/hours disclosed | readiness rows: `specialty`, `qualifiedOperations`, `parlorQualified`, `skill`, `fatigue`, `hourlyWageCents`, `noShowProb`, `injury/illness`, `lastHoursWorked` (`observe.ts:1770-1810`, `observe-views.ts:4698-4746`) | source-verified |
| Cadence/milkings/tank/SCC/withdrawal disclosed | `parlourCrew` and `get_dairy_status` (`observe-views.ts:5347-5379`, `animal-care.ts:2301-2356`); herd withdrawal clocks `observe-views.ts#herdWithdrawalClocks` | source-verified |
| Next enabling tool for an unqualified parlor is wrong | `parlourCrew` emits `delegate_work_order` when `qualifiedCrew === 0`; no tool creates a milking work order — MILK-02 | source-verified |
| Specific non-destructive rejections | `SPECIALTY_REQUIRED`, `WORKER_UNAVAILABLE`, `MACHINE_OUT_OF_SERVICE`, `MILK_HOLD`, `ANTIBIOTIC_SCREEN_POSITIVE`, `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`, `TANK_FULL`, `PARLOR_BUSY`, `PARLOR_OVER_CAPACITY` each return `{state, code, data}` with an `enablingTool` and no cash mutation (`registry-livestock.ts:1288-1297, 1327-1355, 1435-1450, 1503-1531, 1629-1714`) | source-verified |
| Retry/recovery paths exist | `manage_workforce action=specialty` → re-qualify; `hire_worker`; `rest_until_fit`; `repair_machine`; `lease_machine`; `buy_machine`; `manage_dairy cool_tank/treat_mastitis`; `sell_product` frees tank space; `end_day` clears `PARLOR_BUSY` | source-verified |
| Review authority for parlor results is dead | `verifyTask` only reviews `state.taskAssignments`; collect creates none; `TASK_KIND_SPECS.milking` unreachable — MILK-04 | source-verified |
| Missed milkings/no-show alerts absent | `missedMilkings` persisted and priced but no notice; `noShowProbFor` not on collect — MILK-06 | source-verified |
| Health-review recovery | `verifyTask` owner reopen of a failed critical task releases withheld wages (`delegation.ts:347,406-444`); `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` bounds foreman override (`:41,343`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_observation`/`get_herd_status`/`get_worker_performance`/`manage_workforce action=status|gaps`; recovery tools `manage_workforce action=specialty|hire|certify`, `train_worker`, `rest_until_fit`, `repair_machine`, `lease_machine`, `buy_machine`, `manage_dairy action=cool_tank|treat_mastitis|bind_tank|service_cooler`, `verify_task`, `set_autonomy_policy`.
- **Registration and availability:** read tools phase `'*'`, observability slices; write recovery tools M/A/E and domain-gated; enabling-tool references validated by `validateRegisteredToolReference`/`noticeEnablingTool` (`lat.md/tools.md`, `lat.md/compliance-trade.md`) — but the parlour hint points to a *registered* tool whose action has no target order, so reference validation alone cannot catch MILK-02.
- **Handler:** `manageWorkforce.invoke` case `status`/`specialty`/`certify`; `manageDairy.invoke` case `get_dairy_status`; `collectProduct` rejection branches; `verifyTask` for lifecycle tickets (not collect).
- **Engine mutation:** none on a rejection (returned state is the input state for all gate refusals above); on recovery, seam specialty, worker rest days, machine condition, herd treatment/withdrawal, tank temperature and escrow release mutate real state.
- **Scheduler/Night caller:** Night missed-milking computation and mastitis signal (`livestock-tick.ts:1048-1080`), duty attendance/no-show (`workforce.ts:610-616,752-758`), delegation auto-verify (`delegation.ts#advanceDelegationNight`), injury/quit notices (`labor-system.ts:901-908,968-981`).
- **Persisted state and invariants:** `workerSeams` (specialty, reviewThreshold, autoVerify, withheldPayCents), `labour.workers` (injury/illness/reviewState), herd treatment/mastitis/tank fields, notices; `assertWithholdingReconciled` (`labor.ts:449-474`) guards pay release.
- **Observation/alert:** `buildObservation` alerts/deadlines/notices plus `profit-opportunities` levers; `get_dairy_status` enabling tool selection at `animal-care.ts:2340-2354` correctly chooses `manage_livestock action=treat` / `milk_screen` / `manage_workforce action=specialty`; only `parlourCrew` uses the dead `delegate_work_order` hint (MILK-02).
- **Ledger/NAV settlement:** no cash on rejections; a blocked milk lot pays zero with a posted disposal; review release moves `withheldPayCents` back into `wagesPayableCents` (`delegation.ts:406-444`).
- **Exact symbols:** `buildObservation`, `parlourCrew`, `get_dairy_status`, `verifyTask`, `delegateWorkOrder`, `manage_workforce#status`, `validateRegisteredToolReference`, `assertWithholdingReconciled`, `noShowProbFor`.
- **Evidence class:** source-verified; runtime alert delivery not re-probed.

## Section-3 stages covered

Stage 5 (delegation/review authority) — dead for parlor (MILK-04); Stage 10 (failure modes) — specific codes and non-destructive returns confirmed in source, but no-show/missed-milking alert gaps (MILK-06) and no runtime probe (MILK-07); Stage 11 (observation and next enabling tool) — partial (MILK-02, MILK-05).

## Assessment

**Partial.** State disclosure and rejection codes are strong: the agent can see specialty, skill, cadence, fatigue, hours, tank temperature, SCC, mastitis, withdrawal and a per-herd next action, and every gate refusal is specific and state-preserving. Recovery is materially weakened by the wrong `delegate_work_order` hint (MILK-02), the absence of a reviewable parlor task (MILK-04) and missing missed-milking/no-show notices (MILK-06).
