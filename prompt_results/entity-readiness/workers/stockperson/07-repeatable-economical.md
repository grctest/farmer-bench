# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

**Section-3 stages covered:** 12 (economics/profit/invariants/repeatability), 10 (guard paths).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Repeatable specialty assignment | `setWorkerSpecialty` L991–1011 idempotent (upsert on seam); `invariants-extra.ts` L1793–1794 validates on every gate | source-verified |
| Repeatable duty rotation | `workforce.ts#advanceStandingDuties` L713–718 rotates by per-duty completion count; spray duty roundCount L604–683; `standingDutyAlerts` after interval | source-verified |
| Guard: sub-floor assignment | `setWorkerSpecialty` returns `SKILL_TOO_LOW` with original state | source-verified |
| Guard: missing specialty | `planChore` `OPERATOR_NOT_QUALIFIED`; `careTaskBlocker` `SPECIALTY_REQUIRED`; `herd-health` `OPERATOR_NOT_QUALIFIED`; `herd-work` `OPERATOR_NOT_QUALIFIED` — all return unchanged state | source-verified |
| Guard: injured/exhausted/quit | `workerAvailable` L499–510; `rollInjury`/`rollWorkerIllness`/quit in `labor-system.ts`; `delegateWorkOrder` `OPERATOR_EXHAUSTED` | source-verified |
| Guard: overloaded muster | `planChore` `OPERATOR_EXHAUSTED` via `workerWithinDailyShiftCap` L1053–1065; `animal-care.ts` phase crew-hours gate L489–525; `herd-work.ts#herdWorkCompletionGate` L233+ | source-verified |
| Guard: failed review | `settleWorkerPay` withholding + `verifyTask` release; no cash mint | source-verified |
| No cash mint on rejection | `TOOL_REGISTRY` handlers return `{state, code, data}` without ledger on failures; `MAX_SPEND_AUTHORITY_CENTS` bound; `delegatedJobCostCents` L75–89 | source-verified |
| Fixed-seed horizon | `core/calendar.ts` 365 days/4 phases/1460 ticks; `simulation.md#Phase clock` 40 rounds/day; terminal-state reachability from static config | source-verified |
| Economics inputs | role-band wages (`labour.json` livestock 1600–2800 c/h), care costs (`CARE_TASK_SPECS`), `HEALTH_TASKS` costs, treatment/withdrawal, payroll penalty/comp; NAV via ledger | source-verified |
| Profitability not established | no stockperson-specific revenue or band; avoided losses live in herd systems; no runtime probe | source-verified (scope statement) |

## Trace

- **Public tool/action & schema:** `manage_workforce {action:'specialty'|'roster'|'run_round'|'gaps'}`, `train_worker`, `assign_task`, `run_herd_diagnostic`, `manage_herd_work`, `pay_payroll`, `verify_task`, `delegate_work_order`; seasonal repeats use the same tools.
- **Registration/availability:** unchanged across cycles; `available` predicates are state-derived and do not consume the seam.
- **Handler → engine mutation:** all mutations are seam upserts + balanced ledger entries; completion ids are unique per (year, day, duty), so a second cycle does not collide; `recordHerdDiagnostic` dedupes by kind/source/day.
- **Scheduler/Night caller:** Night systems run on every tick of every day (`tick.ts#CANONICAL_SYSTEM_ORDER`); duty hours are day-scoped (`dutyHoursForWorkerOnDay`), so a second phase tick does not re-accrue them.
- **Persisted state/invariants:** specialty, skill, morale, performance, duty completions, health programme and diagnostics persist across ticks/years through canonical JSON/hash state identity; zero-valued or complete runs stay bit-identical where seams are absent (design invariant in `workforce.ts` header L4–7).
- **Observation/alert:** deadlines/alerts are clock-derived (365-day absolute ordinal) so they reappear correctly next season; enabling tools are registered-name validated.
- **Ledger/NAV:** wages, training/exam fees, care supply costs (day paths), payroll penalty and comp post once; Night roster path under-posts care supply cost (STK-01).
- **Exact symbols:** `setWorkerSpecialty`, `advanceStandingDuties`, `standingDutyAlerts`, `workerAvailable`, `planChore`, `payrollPenaltyCents`, `scoreFarmRun`, `absoluteRunDay`, `MAX_SPEND_AUTHORITY_CENTS`.
- **Evidence class:** source-verified for static/guard paths; **runtime behavior not re-probed** — no fixed-seed 365-day dispatcher run was executed, so terminal-state reachability and second-season persistence are not claimed as runtime-probed.

## Assessment

**Partial.** Static repeatability is sound: assignment is idempotent, rotations advance by completion count, guards fail safely without mutating state or minting cash, and the 365-day/1460-tick horizon is fixed by the calendar. **STK-01** undermines economic repeatability: a stockperson can repeat free Night vaccinate/vet/deworm rounds each season, avoiding the advertised supply costs. Technical support is present; economic viability cannot be established from source alone and was not probed.

## Findings raised here

STK-01 (High, economic repeatability). No new finding from the guard-path review.
