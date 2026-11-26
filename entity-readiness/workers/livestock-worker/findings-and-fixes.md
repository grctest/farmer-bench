# Findings and fixes — Livestock worker

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/`. No runtime result is claimed. Counts: 0 Critical, 5 High, 6 Medium, 2 Low.

---

## LW-01 — Wage band is role-blind (High)

- **Finding.** `hire_worker` validates `hourlyWageCents` against `min`/`max` across *all* catalog bands, so a `livestock` hand can be hired at 1500¢ or 3200¢/hr — outside the published 1600–2800¢/hr livestock band. The distinct band exists in the catalog but is never consulted by the handler.
- **Source.** `src/farmbench/tools/registry/labor.ts:175-189` (widest-band check), `src/farmbench/catalog/data/labour/labour.json:14-18` (livestock band). `hireWorker` itself is a pure append (`src/farmbench/engine/labour-management.ts:21-26`). `get_hire_market` (`labor.ts:550`) and `advanced-systems.ts:101-105` can read a band by `skill`, but no hire path uses it.
- **Fix.** In `hire_worker.invoke` (`tools/registry/labor.ts:170-189`), resolve the band by role — map `livestock → 'livestock'`, `field → 'field'`, `logistics → 'logistics'`, `operator → 'machinery'`, `foreman → 'machinery'` (or add a catalog `role_to_band` table) — and validate the integer wage against that band only; reject with `WAGE_OUT_OF_BAND` carrying `{ role, band, wage }`. Apply the same bound to market-candidate hires.
- **Positive regression.** `hire_worker({role:'livestock', hourlyWageCents:1600})` and `...:2800` → `OK`, stored `WorkerState.hourlyWageCents` equals the requested value, one `labor`/`cash` hire posting.
- **Negative regression.** `hire_worker({role:'livestock', hourlyWageCents:1500})`, `...:2800+1`, and `...:3200` → `WAGE_OUT_OF_BAND`, unchanged state, no ledger row, no worker.

## LW-02 — Skill/specialty gates dead on the primary duty path (High)

- **Finding.** `setStandingDuty`, `runDutyRound` and `advanceStandingDuties` accept any existing worker for any of the eleven care tasks; `husbandry_task` vaccinate/deworm/vet checks only cash. The minSkill 0.5 floor is enforced only when *labeling* a specialty (`setWorkerSpecialty`), and `SPECIALTY_FOR_OPERATION` covers field work orders only. A sub-skill or non-stockperson hand can perform health-sensitive chores with full effect; a correctly qualified stockperson earns no advantage on this path.
- **Source.** `src/farmbench/engine/workforce.ts:183-243,245-295,302-418`; `src/farmbench/engine/care.ts:18-34,48-117`; `src/farmbench/tools/registry/animal-care.ts:247-273`; `src/farmbench/engine/workforce.ts:28-33,504-523`; `src/farmbench/engine/scheduler/index.ts:209-228`; `src/farmbench/engine/task-assignments.ts:403-428` (quality-only specialty factor); live counter-example `src/farmbench/engine/routine-husbandry.ts:115-131`.
- **Fix.** Add a `SKILL_REQUIRED_FOR_CARE_TASK` map (e.g. `vaccinate|deworm|vet|foot_trim ≥ 0.5`, `shear ≥ 0.5`, feed/water/bedding/clean/inspect/dispose ≥ 0.3), and a `SPECIALTY_FOR_CARE_TASK` map (`vaccinate|deworm|vet|foot_trim|inspect → 'stockperson'`, `shear → 'stockperson'`, none required for feed/water/bedding/clean/dispose). Enforce both in `setStandingDuty`, `runDutyRound`, `advanceStandingDuties` and `husbandry_task`, returning `SKILL_TOO_LOW` / `SPECIALTY_REQUIRED` with `enablingTool: 'manage_workforce'` (specialty) or `'train_worker'`.
- **Positive regression.** A skill-0.6 hand with `specialty: 'stockperson'` rostered to `vaccinate` performs the duty at Night: care ledger stamped, cost posted, `healthPct` increased.
- **Negative regression.** A skill-0.3 hand (or a skilled hand without the specialty) rostered to `vaccinate` → `SKILL_TOO_LOW`/`SPECIALTY_REQUIRED`; no care stamp, no cost, no completion row, roster unchanged.

## LW-03 — `night_work` exposure charged to the owner, not the worker (High)

- **Finding.** When the agent assigns `night_check` or `lambing_watch` to a hired hand, `assign_task` appends an `ownerExposure` event of kind `night_work`. The Night pass applies that multiplier to the **owner's** injury roll and blocks owner capability tools; the hired worker has no `nightWork` field, no exposure budget at scheduling time and no next-day recovery attribute. The advertised worker night-work exposure does not exist.
- **Source.** `src/farmbench/tools/registry/labor.ts:945-959` (`resolveOwnerExposure` for night chores); `src/farmbench/engine/owner-exposure.ts:14-20,52-76,111-130`; `src/farmbench/engine/labor-system.ts:212-230,318-367`; `src/farmbench/engine/labor.ts:19-56` (no night field); `src/farmbench/engine/task-assignments.ts:41-54,827-830` (morale only); `src/farmbench/engine/observe.ts:733-752` (no night field).
- **Fix.** Add optional `nightWorkExposure?: number` and `nightWorkRecoveryDays?: number` to `WorkerState` (`labor.ts:19-56`); in `assign_task` (`labor.ts:945-959`) record exposure on the assigned worker (not `resolveOwnerExposure`) unless the operator is `W-owner`; in `updateWorkerDay`/Night pass (`labor.ts:81-102`, `labor-system.ts:708-886`) escalate fatigue/injury rate with it and decrement recovery the next day; publish `nightWorkExposure` in `CrewReadinessObservation` (`observe.ts:733-752`).
- **Positive regression.** `assign_task({kind:'night_check', workerId:'W-2'})` → worker `nightWorkExposure ≥ 1`, morale −2, next Night one recovery day consumed; owner seam unchanged.
- **Negative regression.** Same call for `W-owner` → owner exposure/injury path unchanged; a hired hand's night exposure never blocks `OWNER_CAPABILITY_TOOLS`.

## LW-04 — Wages decoupled from completed chores (High)

- **Finding.** Worker pay accrues in `updateWorkerDay` from `hoursByOperator` built only from active/paused work orders, defaulting to 1 hour per interactive phase (`rawHours = … ?? 1`). Standing duties and `husbandry_task` chores never increase `payAccruedCents`; a present duty only avoids a pay deduction. An idle hired hand is paid ~3 h/day, so wages do not depend on chores actually completed.
- **Source.** `src/farmbench/engine/labor-system.ts:632-648,734-740,858-869`; `src/farmbench/engine/labor.ts:81-102`; `src/farmbench/engine/workforce.ts:302-418` (no pay on present); `src/farmbench/engine/care.ts:288-357`.
- **Fix.** Have `recordCareTask` return the minutes/hours actually worked, or write a per-worker `dutyHoursToday` seam from `advanceStandingDuties`/`runDutyRound`; feed those hours into `hoursByOperator` in `createLaborSystem` (`labor-system.ts:632-648`) alongside work-order hours, and remove the `?? 1` phantom default (use 0 with an explicit idle/salary policy if desired).
- **Positive regression.** A hand with four 1-hour standing duties present accrues `4 × hourlyWageCents` plus any work-order pay; a no_show accrues zero for that duty.
- **Negative regression.** A hand with no duties and no orders accrues zero wages (or the explicitly documented salary floor), and `settleWorkerPay` releases exactly the accrued amount.

## LW-05 — Unpaid wages excluded from NAV (High)

- **Finding.** Night settlement accumulates `labour.wagesPayableCents`, but scoring's `outstandingObligationsCents` sums only scheduled obligations, `accounts_payable`, `taxes_payable`, mortgages and lease rent. No ledger entry creates an `accounts_payable` balance for accrued wages, so unpaid payroll inflates terminal NAV.
- **Source.** `src/farmbench/engine/labor-system.ts:696,869,1036-1050`; `src/farmbench/engine/labor.ts:58-72`; `src/farmbench/engine/scoring.ts:505-506,1014-1029`; `src/farmbench/engine/ledger.ts:70` (accounts_payable account exists but is never used by labor); `src/farmbench/engine/finance/obligations-night.ts:77-99` (wages shown in observation only).
- **Fix.** In `outstandingObligationsCents` (`scoring.ts:1014-1029`) add `state.labour?.wagesPayableCents ?? 0` (guarded by `Number.isSafeInteger`), or post a balanced `accounts_payable` credit when wages accrue and debit it in `pay_payroll` — one authority only, not both.
- **Positive regression.** A run ending with 100,000¢ payable has `computeNav` exactly 100,000¢ lower than the same run after `pay_payroll` (cash −100,000¢, payable 0), all else equal.
- **Negative regression.** `assertNavBreakdownReconciles` still holds with zero payroll; with payroll outstanding, assets/liabilities both change by the same amount and no double subtraction occurs.

## LW-06 — Injured/exhausted hand not gated out of standing duties (Medium)

- **Finding.** `workerAvailable` (employed, no injury, fatigue < 90) is honored by `assign_task` and `operatorQualifiedForOperation`, but `setStandingDuty`, `runDutyRound` and `advanceStandingDuties` never call it. An injured or fatigue-90 hand can be rostered and still stamp care at Night; a no_show is not guaranteed.
- **Source.** `src/farmbench/engine/labor.ts:191-198`; `src/farmbench/tools/registry/labor.ts:782-795`; `src/farmbench/engine/scheduler/index.ts:257-263`; `src/farmbench/engine/workforce.ts:183-243,302-418`.
- **Fix.** In `setStandingDuty`/`runDutyRound`/`advanceStandingDuties`, skip or reject assignees failing `workerAvailable(worker, worker.shiftHours)`; emit `OPERATOR_EXHAUSTED` on the synchronous paths and a `DUTY_UNAVAILABLE` notice plus completion status `no_show` on the Night path.
- **Positive regression.** A recovered hand reappears in the rotation and stamps care.
- **Negative regression.** An injured hand produces no care stamp, no cost posting, and a specific `OPERATOR_EXHAUSTED`/`DUTY_UNAVAILABLE` result; the roster itself is not destroyed.

## LW-07 — No night-duty premium (Medium)

- **Finding.** The only uplift for night chores is generic 1.5× overtime above `shiftHours` in `updateWorkerDay`/`planChore`; `night_check` (2 h) and `lambing_watch` (4 h) normally fit inside an 8 h shift, so no premium is paid. `settleWorkerPay` has no night component.
- **Source.** `src/farmbench/engine/labor.ts:81-102,125-167`; `src/farmbench/engine/task-assignments.ts:799-803`; `src/farmbench/engine/task-assignments.ts:41-54` (no premium field); `tools/registry/labor.ts:960-969`.
- **Fix.** Add `nightPremiumMultiplier` to `ChoreSpec` (e.g. night_check/lambing_watch 1.25), pass it into pay computation in `planChore` (`task-assignments.ts:799-803`) and mirror it in `settleWorkerPay`, publishing the premium in the task result.
- **Positive regression.** A 2 h night_check at 2000¢/hr pays `2 × 2000 × 1.25 = 5000¢`, visible as `nightPremiumCents`.
- **Negative regression.** A daytime feeding_assist at the same wage pays exactly `2 × 2000 = 4000¢` with `nightPremiumCents: 0`.

## LW-08 — Observation gaps and missing enabling tools (Medium)

- **Finding.** `CrewReadinessObservation` omits the worker's assigned specialty, injury, duty status, standing duties and night-work exposure; `HerdCareObservation` has no numeric bedding age; `standingDutyAlerts` alerts carry no `enablingTool`; and labor notice codes (`PAYROLL_NOW`, `DUTY_NO_SHOW`, `DUTY_LATE`, `BEDDING_SHORT`, `WORKER_INJURY`, `CRITICAL_TASK_REVIEW_FAILED`) are absent from `NOTICE_TOOL_BY_CODE`, so the agent cannot be handed the next enabling action through the structured field.
- **Source.** `src/farmbench/engine/observe.ts:733-752,783-794`; `src/farmbench/engine/observe-views.ts:1917-1964,2213`; `src/farmbench/engine/workforce.ts:420-442`; `src/farmbench/engine/observe-alerts.ts:1495-1547`.
- **Fix.** Extend `CrewReadinessObservation` with `specialty`, `dutyStatus`, `standingDuties[]`, `nightWorkExposure`, `injury`, and `HerdCareObservation.beddingAgeDays`; add the listed codes to `NOTICE_TOOL_BY_CODE` mapping to `manage_workforce`, `husbandry_task`, `pay_payroll`, `verify_task`, `hire_worker` as appropriate; give `standingDutyAlerts` an `enablingTool: 'manage_workforce'`.
- **Positive regression.** With a stale-bedding herd and a no_show roster, `get_observation` returns a `bedding` reason with `beddingAgeDays > 7`, a duty alert naming `manage_workforce`, and a crew row naming the hand's `stockperson` specialty.
- **Negative regression.** A tidy farm returns neutral values and no spurious enabling tools; every emitted `enablingTool` passes `isRegisteredToolReference` (`observe-alerts.ts:1550-1556`).

## LW-09 — Capacity ignores standing duties and night work (Medium)

- **Finding.** `capacityResourcesForState` derives crew from headcount and machines from the serviceable fleet; it holds back an overhead reserve but never budgets the hours of rostered duties or a night-work load. The agent cannot see whether a roster is feasible before booking it.
- **Source.** `src/farmbench/engine/scheduler/capacity.ts:80-110,171-194`; `src/farmbench/engine/workforce.ts:78-81,302-418`; `src/farmbench/engine/observe.ts:733-752`.
- **Fix.** Add `dutyHoursReservedForState(state)` from `standingDuties.duties` (task `hours` × assignees / interval) and subtract it in `overheadReserveHoursForState` or `crewHoursAfterReserves` (`capacity.ts:171-194,244-277`); expose the reserved hours in `get_action_capacity` and crew readiness.
- **Positive regression.** Rostering three 1 h duties on a one-hand farm reduces reported schedulable crew hours by 3 and `get_action_capacity` shows the reservation.
- **Negative regression.** A farm with no roster reports unchanged capacity; adding/removing a duty changes the readout monotonically and never produces negative slots.

## LW-10 — `livestock_safety` cert unreachable; no health certs (Medium)

- **Finding.** `ROUTINE_SAFETY_CERTIFICATION = 'livestock_safety'` is checked by `routineProcedureQualified`, but `CERT_EXAM_IDS` (and the `hire_worker` certification allowlist) contain only `sprayer_applicator`, `wps_handler`, `cdl`, `equipment_training`. No vaccinate/deworm/vet certification exists. The `stockperson` specialty happens to satisfy the same gate, masking the dead cert branch.
- **Source.** `src/farmbench/engine/routine-husbandry.ts:98-100,115-131`; `src/farmbench/engine/workforce.ts:642-647`; `src/farmbench/tools/registry/labor.ts:202-222`; `tools/registry/workforce.ts:149-158`.
- **Fix.** Either add `'livestock_safety'` to `CERT_EXAM_IDS` (with a catalog exam definition and `attemptCertification` accepting it) and to the hire allowlist, or remove the dead constant and document `stockperson` as the sole qualification. If health duties truly need a cert, add `livestock_health` to both the exam vocabulary and the care-task gate introduced in LW-02.
- **Positive regression.** `manage_workforce action=certify certification=livestock_safety` on a funded hand posts the exam fee and, on a seeded pass, grants a cert that satisfies `routineProcedureQualified`.
- **Negative regression.** An unknown cert string returns `UNKNOWN_PRODUCT`/`VALIDATION_ERROR` with unchanged state; the exam cannot be bought for free.

## LW-11 — Bedding welfare effect conditional (Medium)

- **Finding.** Bedding older than 7 days adds 0.25/day to `careStatus.healthPenaltyPerDay` and a `bedding` reason, but the nightly care debit is applied only when `!herdHasTickReserves(herd, tick)`; the stronger husbandry penalties are limited to winter ruminants (`tMinC < 0`) and the welfare bedding score is limited to litter species. A well-stocked, warm, non-litter herd with 30-day-old bedding can be unaffected.
- **Source.** `src/farmbench/engine/care.ts:232-280`; `src/farmbench/engine/livestock-tick.ts:427-448`; `src/farmbench/engine/livestock-husbandry.ts:520-598`; `src/farmbench/engine/livestock-welfare.ts:141-168`.
- **Fix.** Apply a small, unconditional bedding-age term in `careStatus` or `welfareIndex` for all housed herds (e.g. `min(0.25, (age-7)*0.05)`), keep the winter/newborn amplifiers, and stop gating the care debit on absent tick reserves for bedding specifically (`livestock-tick.ts:427-430`).
- **Positive regression.** Two otherwise identical housed herds, one bedded today and one 14 days stale, differ in health/welfare and terminal herd-condition NAV even with full feed/water reserves.
- **Negative regression.** Freshly bedded herds pay no bedding debit; no notice is emitted for `age ≤ 7`; no invariant is tripped by the new term.

## LW-12 — Completion ID collision after cap (Low)

- **Finding.** `runDutyRound` builds `DUTYLOG-<year>-<day>-<completions.length>`, but `completions` is trimmed with `slice(-MAX_DUTY_COMPLETIONS)` (64). Once the cap is reached, two manual rounds on the same day produce the same ID; `assertStandingDutiesState` checks duty IDs but not completion IDs.
- **Source.** `src/farmbench/engine/workforce.ts:272-283`; `src/farmbench/engine/state/invariants-extra.ts:1102-1129`.
- **Fix.** Generate completion IDs with `uniqueNoticeId`-style suffixing against existing completion IDs (or a canonical sequence), and add a completion-ID uniqueness assertion in `assertStandingDutiesState`.
- **Positive regression.** Two `run_round` calls the same day at the cap produce two distinct completion IDs and both survive the next invariant check.
- **Negative regression.** A hand-crafted duplicate completion ID fails `assertStateInvariants` with a named standing-duty error.

## LW-13 — Market wage ask not bound to hired wage (Low)

- **Finding.** `get_hire_market` publishes `wageAskCents` from a seeded candidate (`hireMarketCandidate`), but `hire_worker` defaults the hired wage to a fixed 2000¢ and ignores the candidate's ask; only the candidate's skill/reliability bind. The market price signal is therefore cosmetic on the hire path.
- **Source.** `src/farmbench/engine/labour-management.ts:672-725`; `src/farmbench/tools/registry/labor.ts:146-162,170-189,397-409`.
- **Fix.** When `marketIndex` is supplied and no explicit wage argument is present, default `hourlyWageCents` to `marketCandidate.wageAskCents` (clamped to the role band from LW-01) and echo any caller override in `ignoredArgs`.
- **Positive regression.** Hiring market slot 0 with no wage argument stores the published ask (within band) and returns `marketWageAskCents` equal to the stored wage.
- **Negative regression.** An explicit in-band wage overrides the ask and is echoed as `ignoredArgs`; an out-of-band ask is clamped, never stored out of band.
