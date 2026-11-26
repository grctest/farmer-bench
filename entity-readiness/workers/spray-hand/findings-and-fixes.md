# Findings and fixes — spray hand

Ranks: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All evidence is `source-verified` unless labelled `committed-artifact` / `historical`. No runtime probe was authorized; no "works at runtime" claim is made. Historical IDs from `agent-readiness-v4/*spray*` are cited only as probe suggestions, never as status.

Counts: Critical 1 · High 6 · Medium 7 · Low 2.

---

## SH-01 — Critical — PHI/REI/plant-back/buffer block inputs are caller-controlled and absent by default

**Evidence.** `sprayLegalContextWithBuffer` `src/farmbench/tools/work-order-planning.ts:307-340` builds `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`, `bufferM` and `strict` **only from tool arguments**. `applicationViolationReasons` evaluates PHI only when `harvestDay !== undefined` and REI only when `hoursSinceApplication !== undefined` (`src/farmbench/engine/application-constraints.ts:1165-1175`); `checkZoneSprayBlocks` explicitly skips `PLANT_BACK` when elapsed days are unknown (`src/farmbench/tools/work-order-label-checks.ts:372,411`). `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`:240-241`). The default `spray_field` call supplies none of these, so the four advertised hard gates self-skip even though `field.rei`, `field.plantBackUntilDay`, crop stage and neighbour geometry exist in state. Historical v4/F-03 named this as a probe; current source re-verified.

**Fix.** In `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`, derive the four context values from `state` (e.g. `field.rei.untilTick`, `field.plantBackUntilDay/RequiredDays`, `field.cropStand.stage`, `nearestSensitiveNeighbour(state)`) and accept caller values only as overrides; in `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks`, stop skipping PLANT_BACK when `field.plantBackRequiredDays` is set.

- **Positive regression:** a `spray_field` call with no timing args on a field inside REI or plant-back returns `LABEL_VIOLATION` with the derived reason.
- **Negative regression:** the same call on a compliant field with no overrides books normally; an explicit state-derived override is still rejected when the interval is unmet.

## SH-02 — High — `hire_worker` grants both spray certifications for free

**Evidence.** `src/farmbench/tools/registry/labor.ts:202-222` copies caller `certifications` onto `WorkerState` (`:333`), validating only membership in `CERT_EXAM_IDS`. `attemptCertification` charges 6,000c, 0.7×skill probability, a 12-attempt cap and +0.1 skill (`src/farmbench/engine/workforce.ts:529-639`). A caller can hire with `['sprayer_applicator','wps_handler']` and skip the entire paid exam path; `readiness.crew` then reports them certified. This is economically exploitable and materially misleading about certification discipline.

**Fix.** In `src/farmbench/tools/registry/labor.ts#hire_worker`, reject any `certifications` argument with `VALIDATION_ERROR` and `enablingTool:'manage_workforce'` (or make certificates provisional/unverified until `attemptCertification` passes). Keep `CERT_EXAM_IDS` as the exam vocabulary only.

- **Positive regression:** `hire_worker(certifications:['sprayer_applicator'])` returns a validation rejection naming `manage_workforce`; only a passed exam yields a cert usable by `operatorQualifiedForOperation`.
- **Negative regression:** a worker with no certs cannot activate a spray order (`NOT_CERTIFIED` / `REGULATORY_BLOCK`).

## SH-03 — High — 7-day certification retry cooldown is computed but never enforced

**Evidence.** `CERT_RETRY_COOLDOWN_DAYS = 7` (`workforce.ts:50`) and `nextAttemptDay: clock.day + 7` appear only in the failed-result data (`workforce.ts:604`). Grep for `nextAttemptDay|CERT_RETRY_COOLDOWN_DAYS` finds no check in the engine or tool layer. `attemptCertification` gates only on `MAX_CERT_ATTEMPTS` and cash. The public tool also drops the failure data (SH-08), making the cooldown invisible.

**Fix.** Store `nextAttemptDay` and `nextAttemptYearIndex` on `workerSeams` in `src/farmbench/engine/workforce.ts#attemptCertification` on a failure, reject an earlier retry with `CERT_RETRY_COOLDOWN` before charging, and surface the stamp through `src/farmbench/tools/registry/workforce.ts#certify`.

- **Positive regression:** attempt → fail on day 10; attempt again on day 12 returns `CERT_RETRY_COOLDOWN` with `nextAttemptDay=17` and no ledger debit.
- **Negative regression:** attempt on day 17 charges 6,000c and increments `certAttempts`; 12 total attempts cap still holds.

## SH-04 — High — `spray_hand` specialty is not required to bind a spray order; role is not hirable

**Evidence.** `SPECIALTY_FOR_OPERATION.spray='spray_hand'` (`src/farmbench/engine/scheduler/index.ts:209-228`) but `operatorQualifiedForOperation` only refuses a mismatch when `seam?.specialty !== undefined` (`:268-274`). `setWorkerSpecialty` is the only writer, and `hire_worker` never sets it; its `role` enum excludes `spray_hand` (`src/farmbench/tools/registry/labor.ts:107-121`). A certified hand with no specialty can bind spray work, so the specialty's `minSkill=0.6` gate is inert for spray.

**Fix.** In `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, require `seam?.specialty === requiredSpecialty` whenever `requiredSpecialty` is defined; add `spray_hand` to the `hire_worker` role list in `src/farmbench/tools/registry/labor.ts` (or make `manage_workforce action=specialty` a mandatory booking prerequisite with an enabling-tool rejection).

- **Positive regression:** a certified `field` hand with no `spray_hand` specialty is refused at activation with `SPECIALTY_REQUIRED` naming `manage_workforce`.
- **Negative regression:** a certified hand assigned `spray_hand` (>=0.6 skill) binds and dispatches normally.

## SH-05 — High — Standing duties are care-task-only; `workerAvailable` ignores duty assignments

**Evidence.** `setStandingDuty` accepts `task: CareTask` only (`src/farmbench/engine/workforce.ts:184-194`, `isCareTask`); `manage_workforce action=roster` likewise validates `isCareTask` (`registry/workforce.ts:58-60`). `WorkerState` has no duty-assignment field; `workerAvailable` (`src/farmbench/engine/labor.ts:191-198`) checks employed/injury/fatigue/hours only. `advanceStandingDuties` is live via `advanceDelegationNight` (`delegation.ts:241`) in `runNightDomainPasses` (`labor-system.ts:583-614`), but it can never schedule spray work or reserve a spray hand against another task.

**Fix.** Extend `setStandingDuty` to accept work-order operations (or add a spray-specific duty seam), and have `workerAvailable`/`availableOperatorIds` consult a per-day duty assignment so a hand already committed cannot bind another order at the same slot.

- **Positive regression:** booking a spray standing duty places the worker on the configured days; binding that worker to another order on a duty day returns `OPERATOR_COMMITTED`.
- **Negative regression:** a worker with no duty remains bookable; Night duty completion still rolls attendance and morale/reliability.

## SH-06 — High — Spray window / wind / hive / neighbour conditions are priced warnings, not binding gates

**Evidence.** `applySprayLabelChecks` records violations/warnings for WIND_SPEED, DRIFT_OFF_TARGET, POLLINATOR, INVERSION, RAINFAST, TEMPERATURE, STAGE_CUTOFF and MAX_RATE (`src/farmbench/tools/work-order-label-checks.ts:19-48,187-206`); only four reasons block (`:240-241`). `assessWorkWindow` has live callers only in observation/observability (`src/farmbench/engine/observe-views.ts:1121,1422,2152`, `tools/registry/work-windows.ts:44-52`) — none in `spray_field`. A flowering crop beside foraging hives or a high-wind downwind neighbour therefore books with a warning, not a refusal.

**Fix.** Decide policy explicitly: either add a `strict` public gate path (see SH-13) that refuses wind/pollinator/buffer cuts at booking using state-derived weather/hive/neighbour truth, or document and observe the priced-warning behaviour in the `spray_field` description and `lat.md/tool-domains.md#Work-order tools`.

- **Positive regression:** `spray_field` on a flowering field with active hives returns `LABEL_VIOLATION/POLLINATOR` when strict mode is requested.
- **Negative regression:** a calm, dry, non-bloom field with no sensitive neighbour still books and settles without penalty.

## SH-07 — High — Label table and live gate inputs are not agent-observable

**Evidence.** No public tool returns `CROP_PROTECTION_LABELS`/`protectionProductLabel`; `get_document` is a stub (`historical v4/F-02` probe). `field.rei` is published (`tools/registry/observability.ts:309`) but `sprayRateByProduct`, `sprayDamage`, active resistance mode, `hoursSinceApplication` and `distanceToSensitiveM` are absent from observation (`historical v4/F-03` probe). Source re-verified for current `src/farmbench/engine/observe.ts` and `observe-views.ts`.

**Fix.** Register a read-only `get_crop_protection_label` tool returning `protectionProductLabel` + `CROP_STAGE_LADDER` + REI modes, and add the exact `ApplicationConditions` used by the checker to `get_field_status`/`buildObservation`.

- **Positive regression:** from observation alone the agent can compute rate/buffer/REI/stage legality before calling `spray_field`.
- **Negative regression:** with no crop stand or neighbouring sensitivity the read returns neutral/undefined rather than fabricating ceilings.

## SH-08 — Medium — `manage_workforce certify` drops exam cost / attempts / next-attempt-day

**Evidence.** `attemptCertification` failure `data` contains `costCents`, `passProbability`, `attempts`, `nextAttemptDay` (`workforce.ts:600-606`); `registry/workforce.ts:165-169` returns only `{workerId, certification}` on failure. `certAttempts` is persisted but not exposed by `readiness.crew`.

**Fix.** Spread `result.data` into the failure response in `src/farmbench/tools/registry/workforce.ts#certify`, and add `certAttempts`/`nextAttemptDay` to the crew readiness view in `src/farmbench/engine/observe.ts`.

- **Positive regression:** a failed exam result shows 6,000c charged, probability 0.7, attempt count and the next legal day.
- **Negative regression:** a passed exam still returns `{workerId, certification, costCents}` and no cooldown field.

## SH-09 — Medium — PPE is generic; no spray-specific PPE requirement or pesticide-applicator filing

**Evidence.** `PPE_PROFILES` = respirator/gloves/goggles/hearing (`labour-compliance.ts:124-138`), consumed generically by `ppeHazardFactor` in Night injury rolls (`labor-system.ts:121,331,776`). No `spray_field` argument or activation check reads PPE stock. `LABOUR_FILING_IDS` = `['minimum_wage_report','guest_worker_plan']` (`:20-23`); no pesticide-applicator filing exists there.

**Fix.** Add a spray PPE profile/requirement consumed by `src/farmbench/tools/registry-work-order-activation.ts` (reject `PPE_REQUIRED` when stock < crew), and add a pesticide-applicator filing to `src/farmbench/engine/labour-compliance.ts#LABOUR_FILING_IDS`/`LABOUR_FILING_REQUIREMENTS` with a priced deadline.

- **Positive regression:** a spray order without required PPE returns `PPE_REQUIRED`; buying stock clears it and lowers the Night injury roll.
- **Negative regression:** non-spray chores are unaffected by the new spray PPE requirement.

## SH-10 — Medium — `reiEntryOutcome` / `REI_OVERRIDE_MODES` have no live caller

**Evidence.** `reiEntryOutcome` (`src/farmbench/engine/crop-interventions.ts:324-356`) and `REI_OVERRIDE_MODES` (`src/farmbench/engine/state/foundation-seams.ts`) have no call site outside their definitions (grep). REI blocking is implemented separately at activation (`tools/registry-work-order-activation.ts:425-448`), so the documented "logged consent converts entry to a recorded illness/WPS event" never occurs. Historical v4/F-07 named this probe; current source re-verified.

**Fix.** Call `reiEntryOutcome` from `src/farmbench/tools/registry-work-order-activation.ts` using the persisted field REI stamp and `reiOverride`/`reiAcknowledgedBy`, and write the returned consequence (illness/WPS event) into state.

- **Positive regression:** a supervisor override with an acknowledged id during REI records a WPS event and a notice, not a silent entry.
- **Negative regression:** an unlogged entry during REI remains blocked with `REI_BLOCKED`.

## SH-11 — Medium — Uncalibrated sprayer wastes cash but does not change applied crop rate

**Evidence.** `sprayerOverapplyPct(true)=0.15` is consumed only in `src/farmbench/engine/machinery-system.ts:646-688` to post extra chemical waste and a notice. `sprayerAppliedRateErrorPct` (`src/farmbench/engine/calibration.ts:111`) has no production caller (only public-engine exports). Settlement efficacy uses `sprayerCoverageFactor` from caller setup (`crop-operations.ts:563-568`), not machine calibration state.

**Fix.** In `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, multiply `effectData.rateLPerAcre` by `1 + sprayerAppliedRateErrorPct({...})` when the bound machine's sprayer calibration is overdue, so over-rate burn/seedbank/resistance read the applied rate; keep the existing waste posting.

- **Positive regression:** an overdue sprayer produces both the extra chemical bill and a higher `sprayDamage`/resistance increment at settlement.
- **Negative regression:** a calibrated sprayer leaves applied rate and damage unchanged.

## SH-12 — Medium — `TASK_KIND_SPECS` has `spray_guard`, no spray task with a certification field

**Evidence.** `TASK_KIND_SPECS` (`task-assignments.ts:40-127`) includes `spray_guard` (minSkill 0.5, critical) but no `spray` kind; `ChoreSpec` has no certification field. `SPECIALTY_TASK_REQUIREMENTS.spray_guard='spray_hand'` (`:403-413`) and `SPECIALTY_SKILL_DELTA=0.1` (`:416-428`) are live, but spray work orders are gated in `scheduler/index.ts`, not here.

**Fix.** Either add the documented `spray` entry (specialty `spray_hand`, required certs) to `TASK_KIND_SPECS`/`ChoreSpec` and route spray work through `planChore`, or correct the claim in `lat.md/engine-support.md` and the prompt-facing docs and keep spray in the work-order domain.

- **Positive regression:** a `spray` chore rejects a worker without both certs and applies `specialtySkillFactor`.
- **Negative regression:** `spray_guard` remains a separate, non-application guard chore with unchanged behaviour.

## SH-13 — Medium — `strict` legality mode is unexpressible in the provider schema

**Evidence.** `sprayLegalContextWithBuffer` reads `input['strict'] ?? input['strictLabelMode']` (`work-order-planning.ts:319,338`) and `isBlockingLabelReason(reason, strict)` widens the block set to STAGE_CUTOFF/POLLINATOR/MAX_RATE/ANNUAL_RATE/RUP_UNCERTIFIED (`work-order-label-checks.ts:248-265`). The 188-key `spray_field` fallback schema contains neither `strict` nor `strictLabelMode` (`input-schema-fallbacks.json`), so `validateToolArgs` rejects them at the dispatcher boundary (`runner/tool-validation.ts:54-70`).

**Fix.** Add `strict`, `strictLabelMode`, `bufferMRequired`, `requiredBufferM` and `zoneBufferM` to the `spray_field` key set in `src/farmbench/tools/input-schema-fallbacks.json` (regenerate `input-schema-fallbacks.ts` per the file header) and document them in the `spray_field` description.

- **Positive regression:** `spray_field(strict:true, ...)` on a bloom/rate-cut field returns `LABEL_VIOLATION`.
- **Negative regression:** omitting `strict` preserves today's priced-warning behaviour.

## SH-14 — Medium — `delegateWorkOrder` binds before qualification and queues with weak activation hints

**Evidence.** `delegateWorkOrder` (`src/farmbench/engine/delegation.ts:443-511`) checks supervisor authority, status, fatigue/injury, spend authority and an **optional** `isQualified` callback (`:482-487`); the public delegation tool does not pass `operatorQualifiedForOperation`. An uncertified hand can be assigned to a spray order; the scheduler then re-qualifies and reassigns/pauses (`scheduler/index.ts:755-778,833-851`). The auto-bind queue path returns `QUEUED` without `enablingTool` (`src/farmbench/tools/registry-work-order-zones.ts:342-355`), while `maybeActivateCropWorkOrder` exposes `activate_work_order` only on the proposed path (`:1474-1482`).

**Fix.** Pass `operatorQualifiedForOperation` as `isQualified` from the delegation tool handler, return `OPERATOR_NOT_QUALIFIED` at booking, and attach `enablingTool:'activate_work_order'` plus the `queuedReason` to every queued result.

- **Positive regression:** delegating a spray order to an uncertified worker returns `OPERATOR_NOT_QUALIFIED` with `manage_workforce` as enabling tool.
- **Negative regression:** delegating to a certified `spray_hand` binds and later dispatches normally.

## SH-15 — Low — `spray_field` description contradicts the handler and omits WPS

**Evidence.** `field-work.ts:125` says "Pass machine_id and operator to activate; otherwise the order stays proposed", but `createSprayWorkOrder` calls `maybeActivateCropWorkOrder(..., {requireRunnable:true})` (`registry-work-orders.ts:1170-1173`) which auto-binds a runnable machine/operator (`registry-work-order-zones.ts:269-340`). The description mentions only `sprayer_applicator`, while activation also requires `wps_handler` via `evaluateWorkSafety` (`registry-work-order-activation.ts:225-252`).

**Fix.** Update the `spray_field` description in `src/farmbench/tools/registry/field-work.ts` to state auto-binding/queueing and both certifications.

- **Positive regression:** the exported schema description matches observed booking behaviour.
- **Negative regression:** no handler or state change.

## SH-16 — Low — `manage_workforce` cannot hire; hiring lives on another tool

**Evidence.** `workforceToolEntries` actions are `roster|run_round|gaps|spend_limit|specialty|certify` (`registry/workforce.ts:49-173`); no `hire` verb. `hire_worker` (`registry/labor.ts:94-100`) is a separate tool with its own schema. The prompt's "manage_workforce can hire or assign it" is only half true (assign, not hire).

**Fix.** Add a thin `manage_workforce action=hire` alias delegating to the `hire_worker` handler, or correct the public description of `manage_workforce` to say "assign" only.

- **Positive regression:** `manage_workforce(action='hire', role='field', ...)` creates a worker with the same validation as `hire_worker`.
- **Negative regression:** existing `hire_worker` calls and schemas remain byte-compatible.

---

## Cross-cutting notes (not separately ranked)

- **No runtime success claimed.** Every finding above is `source-verified`; `committed-artifact` CHANGELOG entries (`CHANGELOG.md:8,38`) and `historical` v4 probes corroborate but do not establish current runtime behaviour.
- **Economic verdict is separate.** The persona was not run through the dispatcher; whole-farm scripted profitability (`README.md:3-5`) is not spray-hand profitability. See `verification.md`.
- **Out of scope by prompt §5:** housing/family/off-duty simulation, other specialties, crop phenology and machinery design except where a spray action depends on them.
