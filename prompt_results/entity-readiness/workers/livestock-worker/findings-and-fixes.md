# Findings and fixes — livestock worker (`livestock` role)

All findings below are **source-verified** against the current codebase. No runtime probe, tests, or model API was run. Severity scale: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift).

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | LW-01 |
| Medium | 3 | LW-13, LW-14, LW-17 |
| Low | 2 | LW-15, LW-16 |

---

## LW-01 — High — Night standing-duty rounds bypass care-task cost and domain settlement (re-confirmed)

**Defect (source-verified).** `advanceStandingDuties` (`src/farmbench/engine/workforce.ts:693-852`) is the live Night materializer of standing duties — reached from `advanceDelegationNight` (`engine/delegation.ts:584`), which `createLaborSystem` calls at Night (`engine/labor-system.ts:647-650,528,628,1174`). For a `present`/`late` attendance it calls `recordCareTask(next, duty.herdId, duty.task, state.clock)` (`:760-762`) but **never calls `pay(...)` and never calls `creditCareReserves(...)`**. `recordCareTask` explicitly "never touches cash" (`engine/care.ts:511-515`). By contrast the manual path `runDutyRound` (`workforce.ts:527-585`) posts `CARE_TASK_SPECS[task].costCents` via `pay()` to `CARE_EXPENSE_ACCOUNTS[task]` and returns `costCents` in its result. Consequently rostering vaccinate (5,000c), vet (15,000c), foot_trim (3,000c), shear (2,000c), deworm (1,500c), dispose (2,500c) or pen_cleaning (1,200c) and letting the Night pass perform it produces the care stamp and health delta for free. This is an economically exploitable asymmetry between two live paths on the same duty, and it also means the Night path can create a care ledger with empty reserves for feed/water (see LW-15). It is not a cash mint, so High rather than Critical.

**Exact fix.**
- In `src/farmbench/engine/workforce.ts#advanceStandingDuties`, inside the `status !== 'no_show'` branch before the `recordCareTask` call, add the same cost posting used by `runDutyRound`:
  `if (spec.costCents > 0 && !careTaskClaimedThisDay(next, duty.herdId, duty.task)) next = pay(next, state.clock, CARE_TASK_SPECS[duty.task].costCents, \`${label} (duty ${duty.id})\`, CARE_EXPENSE_ACCOUNTS[duty.task]);`
  where `spec = CARE_TASK_SPECS[duty.task]`. Import `careTaskClaimedThisDay` and `CARE_EXPENSE_ACCOUNTS` from `engine/care.ts` (both already used by `runDutyRound`'s module). The per-day guard preserves once-only settlement if a manual round already charged the same herd/task/day.
- Preferable structural alternative: have `advanceStandingDuties` delegate the `present` case to the existing `runDutyRound` logic (extract its settle-and-record body into a shared helper used by both paths), so there is a single cost/settlement authority. Keep the `no_show`/`late` pay-deduction branch in `advanceStandingDuties`.
- For feed/water duties, also call `creditCareReserves(next, duty.herdId, duty.task, { inventoryLotId })` using the same feed-lot resolver as `tools/registry/labor.ts#applyChoreEffect` (`:173-185`) — this is LW-15's fix and can be landed with this one.
- Do not change the `DutyCompletionRecord` status semantics or the `no_show` pay deduction.

**Positive regression scenario.** Hire a livestock worker, roster `vaccinate` with interval 1 on a known herd, and let the Night close run. Assert a balanced `professional_fees`/`veterinary`/care-expense debit of exactly 5,000c and a `cash` credit of 5,000c appears once (matching `runDutyRound`'s memo/account), herd care ledger stamped, cash reduced by 5,000c plus wages; a second Night over the same day does not post a second care cost.

**Negative regression scenario.** Call `manage_workforce(run_round)` for that vaccinate duty in an interactive phase first (already posts 5,000c), then run the Night close on the same day: only one 5,000c care posting exists; `careTaskClaimedThisDay` suppresses the duplicate. A `no_show` Night round posts no care cost and no care stamp.

---

## LW-13 — Medium — Repeated night-work exposure is cleared after a single recovery night

**Defect (source-verified).** The `assign_task` writer increments `worker.nightWorkExposure` per muster chore but **assigns** `nightWorkRecoveryDays: 1` unconditionally (`tools/registry/labor.ts:1399-1404`). At Night, `createLaborSystem` consumes one recovery day and, when the counter reaches zero, clears the whole exposure (`engine/labor-system.ts:922-948`). Two muster chores in one day (e.g. `night_check` 2h + `lambing_watch` 4h, both under the 12h shift) therefore book `nightWorkExposure = 2` but only one recovery night, so the second exposure never earns its +5 fatigue debit (`NIGHT_WORK_FATIGUE_PER_CHORE`, `labor-system.ts:101-114`). The worker seam also carries a separate monotonically increasing `nightExposureCount` (`labor.ts:1381-1387`) which is published in `readiness`, so the count is observable but the fatigue consequence is under-booked.

**Exact fix.**
- In `tools/registry/labor.ts#assign_task` worker update (`:1399-1404`), set `nightWorkExposure: exposure + 1` and `nightWorkRecoveryDays: Math.min(MAX_NIGHT_RECOVERY_DAYS, Math.max(currentRecoveryDays, exposure + 1))`, where `exposure = (worker.nightWorkExposure ?? 0) + 1`; publish a bounded constant (e.g. `MAX_NIGHT_RECOVERY_DAYS = 7`) in `engine/labor.ts` and validate it in `assertFoundationWorkerState`.
- In `engine/labor-system.ts#createLaborSystem` (`:922-948`), decrement exposure by the number of recovery nights actually consumed rather than zeroing it: `nightWorkExposure: Math.max(0, nightExposure - (recoveryDue ? 1 : 0))` when `remainingRecoveryDays === 0` only if the counter is truly exhausted; keep the existing `nightExposureCount` as the cumulative audit field.

**Positive regression scenario.** In one day assign `night_check` and `lambing_watch` to the same fit stockperson (skill ≥ 0.6, named escalation contact, within shift cap). Assert `nightWorkExposure = 2` and `nightWorkRecoveryDays = 2`; after the first Night, exposure = 1 and fatigue gains +5; after the second Night, exposure = 0.

**Negative regression scenario.** Assign a single `night_check`: exposure = 1, recovery = 1, cleared at the next Night with exactly one +5 debit. A daytime `feeding_assist` chore books no night exposure.

---

## LW-14 — Medium — Health-sensitive standing duties have no `verifyTask` review or recovery path

**Defect (source-verified).** Standing duties persist as `StandingDutiesState.completions` of `DutyCompletionRecord` (`{ status: 'present'|'late'|'no_show' }`, `workforce.ts:135-161`), not as `TaskAssignmentState`. `verifyTask` (`engine/delegation.ts:266-364`) only resolves `state.taskAssignments` (or a `haul` work order), and `TASK_KINDS` (`engine/state/foundation-seams.ts:79-96`) has no `vaccinate`, `deworm`, `foot_trim`, `vet`, `inspect`, `bedding` or `dispose`. Therefore a late/no_show or failed health duty cannot be reopened, reviewed `ok`/`bad`, or have withheld pay released through `verify_task`; `workerPerformanceTier`, `setAutonomyPolicy` and the foreman critical-override score (`FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9`, `delegation.ts:40-41`) never see it. The only duty-side consequences are the pay deduction, morale/reliability drift, a `DUTY_*` notice, and the nightly reliability EWMA (`rollWorkerReliabilityNight`).

**Exact fix.** Two acceptable options:
- (a) Add an optional `reviewState?: 'reviewed_ok'|'reviewed_bad'` to `DutyCompletionRecord` in `engine/workforce.ts` and extend `verifyTask` (`engine/delegation.ts#verifyTask`) to accept a `completionId` target, applying the same owner/foreman authority rules (`canSupervise`, `supervisorAvailable`, `set_autonomy_policy` grant) and feeding `workerPerformance`/withheld-pay release via a shared helper. Update `assertStandingDutiesState` (`invariants-extra.ts:1744-1800`) to validate the new field, and add `completionId` to the `verify_task` schema (`input-schema-fallbacks.json#verify_task`).
- (b) If care duties are intentionally owner-authorized rather than reviewable, make that explicit: add `enablingTool: 'run_herd_diagnostic'` (or `manage_workforce run_round`) to `DUTY_NO_SHOW`/`DUTY_LATE` notices in `advanceStandingDuties`, and surface `reviewable: false` plus the paid-review route in `readiness[].standingDuties` (`observe-views.ts:4713-4723`). Do not advertise `verify_task` as the recovery for a duty completion.

**Positive regression scenario.** (a) A `vaccinate` duty stamped `late` is reviewed `bad` by the owner; the worker's `reviewState`/`performanceScore` degrades and any withheld pay is released only after a subsequent `ok` review. (b) A no_show vet duty notice names `run_herd_diagnostic` and the roster's `overdueDutyIds` highlights the gap.

**Negative regression scenario.** A `feeding_assist` lifecycle ticket remains reviewable via `verify_task` exactly as today; terminal tickets still return `TASK_NOT_REVIEWABLE`. A foreman without `set_autonomy_policy` still returns `AUTONOMY_POLICY_BLOCKED`.

---

## LW-17 — Medium — no_show/late duty notices omit the reassignment/next-action tool

**Defect (source-verified).** `advanceStandingDuties` emits `NOTICE-DUTY-NO_SHOW` / `NOTICE-DUTY-LATE` with the message `"${duty.task} duty ${status} for ${workerId}: ${unpaidCents} cents unpaid, morale and reliability reduced"` (`workforce.ts:816-829`). The specific unmet care chore is named (so the prior LW-A2 half of the gap is resolved), but unlike `DUTY_UNAVAILABLE` (`:719-738`, which includes `${blocker.code} (${blocker.enablingTool})`) there is no `data.enablingTool` identifying how to reassign or re-run the missed duty. `readiness` exposes `overdueDutyIds` and `manage_workforce`, but no one-off duty-reassignment verb exists; the only roster change is a full `setStandingDuty` rebook.

**Exact fix.** In `workforce.ts#advanceStandingDuties` (`:816-829`), add `enablingTool: 'manage_workforce run_round'` (and, for a no_show herd duty, `action: 'reassign'` guidance naming the duty id) to the notice `data`, mirroring the `DUTY_UNAVAILABLE` shape. In `observe-views.ts#readiness` standing-duty rows, add a `nextAction` string when `standingDutyAlerts` contains the duty id. No state mutation is needed.

**Positive regression scenario.** A `bedding` duty no_show produces a notice naming `bedding`, the worker, the unpaid cents, and `enablingTool: 'manage_workforce run_round'`; the readiness row for that duty carries `nextAction: 'manage_workforce run_round'`.

**Negative regression scenario.** A `present` duty emits no reassignment hint and no `DUTY_*` notice; only the completion record is written.

---

## LW-15 — Low — Standing-duty feed/water does not credit care reserves from inventory

**Defect (source-verified).** `creditCareReserves` (`engine/care.ts:615-...`) is called by the one-off chore path (`tools/registry/labor.ts:181-183`) and `tools/registry/animal-care.ts:607`, but neither `runDutyRound` (`workforce.ts:548-561`) nor `advanceStandingDuties` (`workforce.ts:760-762`) calls it. A roster-fed herd can therefore have a fresh feed/water ledger while `feedReserveKg`/`waterReserveL` remain empty. `careStatus` still emits `feed_reserve_empty`/`water_reserve_empty` (`care.ts:432-434`) and the nightly tick gates health on real reserves (`livestock-tick.ts:569-576`), so no phantom production is created; this is a path divergence and observation ambiguity rather than a mint.

**Exact fix.** In both `runDutyRound` and the `present`/`late` branch of `advanceStandingDuties`, after `recordCareTask`, call `creditCareReserves(next, duty.herdId, duty.task, { ...(feedLot ? { inventoryLotId: feedLot.id } : {}) })` using the shared feed-lot resolver currently inlined in `tools/registry/labor.ts#applyChoreEffect` (`:173-185`). Extract that resolver into `engine/care.ts` so all three callers share it. Keep the existing one-day credit cap in `creditCareReserves`.

**Positive regression scenario.** Roster `feed` with an on-hand hay/forage lot, run the duty, assert `care.lastFedDay` updated and reserve credited from that lot up to one day's need, with an inventory value debit matching `CARE_FEED_VALUE_CENTS_PER_KG`.

**Negative regression scenario.** A roster `feed` with no feed inventory credits no reserve and leaves `feed_reserve_empty` in `get_herd_status`; a `vaccinate` duty is unaffected by `creditCareReserves`.

---

## LW-16 — Low — `SPECIALTY_FOR_OPERATION` does not cover stockperson care duties (symbol drift)

**Defect (source-verified).** The audit prompt asserts that `WORKER_SPECIALTIES.milker`/`stockperson` minSkill 0.5 is "enforced by `SPECIALTY_FOR_OPERATION`". In current source, `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (`:248-269`) contains `milking: 'milker'` but no stockperson entry; stockperson gating for care duties lives in `engine/workforce.ts#SPECIALTY_FOR_CARE_TASK` (`:123-133`) read by `careTaskBlocker` (`:277-305`), and for muster chores in `engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS` (`:447-459`) read by `planChore` (`:966-984`). The 0.5 floor itself is applied by `SKILL_REQUIRED_FOR_CARE_TASK`, `setWorkerSpecialty` and `FIELD_WORK_MIN_SKILL = 0.5` in `operatorQualifiedForOperation`. The behavior exists, but the named authority in the prompt/docs points at the wrong map for stockperson; an agent or auditor following that symbol will conclude stockperson is unenforced.

**Exact fix.** Add a clarifying alias in `engine/workforce.ts`: `export const SPECIALTY_FOR_LIVESTOCK_CARE = SPECIALTY_FOR_CARE_TASK;` and re-export it from `engine/scheduler/index.ts` next to `SPECIALTY_FOR_OPERATION` with a doc comment: "milker is enforced here for the `milking` work-order operation; stockperson is enforced by `SPECIALTY_FOR_CARE_TASK` / `SPECIALTY_TASK_REQUIREMENTS`, not by `SPECIALTY_FOR_OPERATION`." (For `lat.md` alignment, the docs owner should update `lat.md/machinery-labor.md`; this audit does not edit docs.) No behavior change.

**Positive regression scenario.** An auditor reading `scheduler/index.ts` finds the alias/comment and can trace `stockperson → SPECIALTY_FOR_CARE_TASK → careTaskBlocker` with minSkill 0.5.

**Negative regression scenario.** The `milking` work-order operation still requires `milker` via `SPECIALTY_FOR_OPERATION`; adding a bogus stockperson entry there does not bypass `careTaskBlocker`.

---

## Resolved since prior audit

- **LW-A1 (prior Medium: "no night premium path found") — resolved.** `TASK_KIND_SPECS.night_check`/`lambing_watch` publish `nightPremiumMultiplier: 1.25` (`task-assignments.ts:63,71`) and `planChore` books `nightPremiumCents` into pay (`:1071-1075`); it settles through `settleWorkerPay`. The residual exposure-counting issue is now LW-13, not a missing premium.
- **LW-A2 (prior Medium: "no-show only on duty path") — partially resolved.** `DUTY_NO_SHOW`/`DUTY_LATE` notices now name the exact unmet task (`workforce.ts:816-829`); the missing enabling tool is now LW-17.
- **LW-A3 / prompt LW-01 (historical "not re-confirmed") — re-confirmed and raised to High.** See LW-01 above.
- Prompt-listed resolved items still hold: per-role wage bands with caller override refused (`labor.ts:430-486`), overtime multiplier (`labor.ts#updateWorkerDay`), `orderHours = 0` at Night (`labor-system.ts:756-758`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:68,891`), `regulatorStandingView` present in `engine/reputation.ts`, standing duties using present/late/no_show status, and the 7-day bedding window being a real nightly health debit (`care.ts:415-417`; `livestock-tick.ts:564-578`).
- The prompt's historical LW-02..LW-12 could not be individually reconstructed from the archived folder (which held only LW-A1..LW-A3); current findings are re-derived from source and numbered LW-13 onward, preserving LW-01 for the re-confirmed Night-cost gap.
