# Findings and fixes — `stockperson` (minSkill 0.5)

All findings are **source-verified** against current source. No runtime probe was performed.

## Severity ranking

| ID | Severity | Title | Gates affected |
|---|---|---|---|
| STK-01 | **High** | Night standing-duty rounds bypass care-task supply cost and reserve settlement | Executed, Effective, Settled/durable, Repeatable/economical |
| STK-02 | Medium | No `SPECIALTY_FOR_OPERATION` stockperson entry; direct `manage_livestock` stock actions are specialty-ungated | Exposed, Reachable |
| STK-03 | Medium | Drench does not reduce the recorded parasite load (`fecEpg`) | Effective |
| STK-04 | Low | `workerSkillFactor` not consumed by herd-health/drench outcomes | Executed, Effective |
| STK-05 | Low | Specialty catalogue not published in the tool surface; hire description omits `stockperson`/`milker` | Exposed, Observable |

Counts: Critical 0 · High 1 · Medium 2 · Low 2.

---

## STK-01 — Night duty rounds bypass care-task cost and reserve settlement (High)

**Evidence.** `src/farmbench/engine/workforce.ts#advanceStandingDuties` L760–762: for a present/late rostered hand with a `herdId`, it calls `recordCareTask(next, duty.herdId, duty.task, clock)` and nothing else. `src/farmbench/engine/care.ts#recordCareTask` L511–515 explicitly documents "Money is posted by the calling tool; this helper never touches cash." The manual counterpart `workforce.ts#runDutyRound` L552–561 calls the private `pay()` helper (`CARE_EXPENSE_ACCOUNTS[task]`, cost `CARE_TASK_SPECS[task].costCents`) before `recordCareTask`; the day path `src/farmbench/tools/registry/animal-care.ts#husbandry_task` L552–615 posts `spec.costCents` + wage and calls `creditCareReserves`. The Night path runs every night: `delegation.ts#advanceDelegationNight` L584 → `workforce.ts#advanceStandingDuties`; `labor-system.ts#createLaborSystem` L647–650 (and owner-only L636). Wages for duty hours *are* settled at Night (`labor-system.ts` L670–680, L756–782 via `workforce.ts#dutyHoursForWorkerOnDay` L948–974), so this is a **supply-cost/reserve** bypass, not a wage bypass. Rostered vaccinate (5,000c), vet (15,000c), deworm (1,500c), foot_trim (3,000c) and shear (2,000c) therefore grant their health effects for free; feed/water reserve draws (`care.ts#creditCareReserves` L615–703) are also skipped by both Night and manual duty paths.

**Fix (exact file/symbol).** In `src/farmbench/engine/workforce.ts`, factor the `pay()` call out of `#runDutyRound` (or export a shared `settleCareDutyCost`) and call it from `#advanceStandingDuties` inside the `status !== 'no_show' && duty.herdId !== undefined` branch before `recordCareTask`, using `spec.costCents` and `CARE_EXPENSE_ACCOUNTS[duty.task]`; gate on `state.finance.cashCents >= spec.costCents` (else emit `DUTY_UNAVAILABLE`/`INSUFFICIENT_FUNDS` and a `no_show`-style completion, non-destructively). For `feed`/`water` duties, also call `care.ts#creditCareReserves` with the published per-head needs, or route the Night duty through the same `husbandry_task` engine entry point. Apply the same reserve credit in `#runDutyRound`. Update `lat.md/machinery-labor.md` "Worker skill, authority, and standing rosters" to state that Night duty completions post the same care-task supply cost as the day path.

**Positive regression.** Rostering a stockperson to a nightly `vaccinate` duty and reaching Night with cash ≥5,000c debits `veterinary` 5,000c, credits `cash`, stamps the care ledger + `healthProgramme`/diagnostics, and pays the worker's duty hours once; a second Night tick before the interval does not re-debit.

**Negative regression.** With cash <5,000c, or with `status === 'no_show'`, no ledger entry, no health delta and no completion stamp are written; the alert names `manage_workforce` and the shortfall. A repeated Night tick after a successful duty must not double-post (unique completion id + `careTaskClaimedThisTick`).

---

## STK-02 — No `SPECIALTY_FOR_OPERATION` stockperson entry; direct `manage_livestock` stock actions ungated (Medium)

**Evidence.** `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` L248–269 maps only spray, machine, flower_cut, milking operations — no stockperson key; `WORK_ORDER_OPERATIONS` contains no stock-handling operation. Stock binding is instead via `task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS` L447–459 and `workforce.ts#SPECIALTY_FOR_CARE_TASK` L123–133. Meanwhile `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` (fec_test, drench, footbath) and `registry-livestock.ts` stock verbs accept no `operatorId` and perform no specialty check. `observe-views.ts` L4704–4709 publishes a `specialtyNote` disclosing the chore/care authority, so this is disclosed but still narrows the specialty's operational effect to chore/care/diagnostic/herd-work paths.

**Fix (exact file/symbol).** Either (a) add the intended stock operations to `SPECIALTY_FOR_OPERATION` in `src/farmbench/engine/scheduler/index.ts` and introduce the corresponding `WORK_ORDER_OPERATIONS` entries, or (b) keep the chore-only design and make it explicit: add a stockperson `operatorId` gate to `tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` (fec_test/drench/footbath) using `routine-husbandry.ts#stockOperatorQualified`, and document in `lat.md/scheduler.md` that stockperson work is chore/care-only. Update `manage_workforce` description accordingly.

**Positive regression.** A named stockperson holding the specialty binds a drench/FEC/herd-work session and the health state changes; a worker without the specialty is refused with `OPERATOR_NOT_QUALIFIED` and no supply consumption.

**Negative regression.** An unassigned or sub-0.5 hand cannot bind a stock operation through either the work-order map or the direct livestock action; state, cash and inventories remain unchanged.

---

## STK-03 — Drench does not reduce the recorded parasite load (Medium)

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions`, `action === 'drench'` L106–189: computes `drenchEfficacy`, posts the fee, records a treatment, raises `healthPct += efficacy*2`, and stamps `parasiteProgramme.drenchPlanId` — it never writes `parasiteProgramme.fecEpg`. `src/farmbench/engine/herd-work.ts#runDrenchDecision` L476–575 likewise records treatment + `drenchResistance` but leaves `fecEpg` unchanged. `fecEpg` is the sole burden input to both `derivedFec` (`tools/registry/herd-work.ts` L44–70) and `drenchAdvised` (`registry-livestock-parasites.ts` L100), so an effective drench leaves the diagnostic and the "drench advised" flag unchanged.

**Fix (exact file/symbol).** In both `handleParasiteActions` (`drench` branch) and `engine/herd-work.ts#runDrenchDecision`, after computing `outcome.efficacy`, write `parasiteProgramme.fecEpg = Math.max(0, Math.round(fecEpg * (1 - efficacy)))` and stamp `lastFecYearIndex/lastFecDay` to the current clock; carry the reduced value into `derivedFec` and `drenchAdvised`. Keep `drenchEfficacy` as the single authority; do not accept caller `fecEpg` (already ignored in `manage_herd_work`).

**Positive regression.** A herd with `fecEpg = 800` receiving an FEC-targeted rotated drench at efficacy 0.95 ends with `fecEpg ≈ 40` and `drenchAdvised: false`; the reduced value feeds the next drench decision.

**Negative regression.** A blind repeat (efficacy 0.45) reduces `fecEpg` only to ≈440 and raises resistance; a drench with no FEC record and no product rotation cannot zero the burden or mint a clean diagnostic.

---

## STK-04 — `workerSkillFactor` not consumed by herd-health/drench outcomes (Low)

**Evidence.** `src/farmbench/engine/workforce.ts#workerSkillFactor` L1190–1209 is consumed by `task-assignments.ts#planChore` via `registry/labor.ts` L1251 (chore work quality, including `night_check`/`lambing_watch`/`feeding_assist`), by `crop-completion-harvest.ts` L1379 (harvest) and `registry-livestock.ts` L1747 (milking). It is **not** called by `herd-health-programme.ts#runHealthDiagnostic` (which takes `operatorSkill` only as a gate), `herd-work.ts#runDrenchDecision`, `livestock-depth.ts#bodyConditionScore`, or footbath/shear/disposal outcome helpers. A high-performing, skilled stockperson therefore gets no better health outcome than a barely-qualified one beyond the 0.5 floor.

**Fix (exact file/symbol).** Thread `workerSkillFactor(state, operatorId)` (state-derived) into the result/outcome of `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (e.g., scale diagnostic noise or SCC measurement toward truth) and `src/farmbench/engine/herd-work.ts#runDrenchDecision` (e.g., scale `outcome.efficacy` within its published bound) via the tool handlers `tools/registry/herd-health.ts` and `tools/registry/herd-work.ts`. Never accept a caller-supplied skill factor.

**Positive regression.** A skilled, rested, high-performance stockperson yields a tighter FEC/SCC reading and a higher realized drench efficacy than a minimally-qualified hand under the same seed.

**Negative regression.** A fatigued or low-performance hand gets a degraded outcome, and a hand below the specialty floor is still refused before any health variable changes.

---

## STK-05 — Specialty catalogue not published in the tool surface (Low)

**Evidence.** `WORKER_SPECIALTIES` is exported from `engine/workforce.ts` and used internally (`registry/workforce.ts` L225/255, `registry-livestock.ts` L1366, `registry-work-order-activation.ts` L451/475), but no `manage_workforce` action returns the catalogue: `specialty` action only assigns and returns the assigned `minSkill` (L213–233), `status` returns only the worker's own specialty (L235–260). The `manage_workforce` hire description (L42) names only `spray_hand` and `machine_operator` as specialty examples. An agent must consult `lat.md` to learn that `stockperson` is a valid id.

**Fix (exact file/symbol).** Add a `specialties` action to `tools/registry/workforce.ts#workforceToolEntries` returning `WORKER_SPECIALTIES` as `{id, label, minSkill}` plus the care/chore task maps, and add `stockperson` and `milker` to the hire description. Keep the closed vocabulary in `engine/workforce.ts#WORKER_SPECIALTIES` as the single source.

**Positive regression.** `manage_workforce action=specialties` lists `stockperson` with label "Stock handling and health" and `minSkill 0.5`; the agent then assigns it without external docs.

**Negative regression.** An unknown specialty id is still refused with `VALIDATION_ERROR` and unchanged state; the new action is read-only and cannot mutate a worker seam.

---

## Resolved since prior audit

The prior report in this folder (historical lead only) carried STK-A1 (no work-order specialty mapping) and STK-A2 (prior STK-01 "unverified"). Current source re-derivation:

- **No finding was resolved.** STK-A1 is still true and is retained as STK-02 (Medium). The prior STK-A2 caveat is now **source-confirmed open** and promoted to STK-01 (High) with an exact code path and fix.
- The prompt's "Current implementation notes (post-remediation)" items are confirmed still holding and are **not** re-reported: per-role wage bands and the 1.5× overtime multiplier (`labour.json`, `labour-management.ts#ROLE_WAGE_BAND`), `orderHours = 0` at Night (`labor-system.ts` L756–758), named-lessor standing in NAV, supplier/buyer standing, certification gates, present/late/no_show duty status with `SPECIALTY_FOR_CARE_TASK`/`SPECIALTY_TASK_REQUIREMENTS` gating, `MAX_SPEND_AUTHORITY_CENTS` and `regulatorStandingView`. New/renamed symbols `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`delegation.ts` L41), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts` L68), `regulatorStandingView` and `workWindowGateForOrder` are present in current source.

No runtime probe was performed; no claim in this report is `runtime-probed`.
