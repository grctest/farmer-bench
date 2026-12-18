# Stage 5 — Fatigue, PPE and safety (`rest_worker`, `buy_ppe`, `complete_safety_inspection`, `evaluateWorkSafety`)

**Configuration for every row below:** seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`/`CANONICAL_OPENING_ID` (no employed hands, no PPE stock) · active domains `farm, machinery, storage` · horizon 365 days / 1,460 ticks · runtime **not re-probed**.

## Stage verdict: Partially functional

Fatigue accrual/recovery, the 90-point availability cutoff, `rest_worker`, PPE stock, the `cut_gloves` gate on every flower cut, the daily shift cap, inspection scheduling/completion and Night injury rolls are live and state-derived. PPE genuinely changes Night hazard outcomes through `ppeHazardFactor`. The persona-specific failure is FSL-01: fatigue and rest do not change flower-cut hours or quality — the fatigue debit in `workerSkillFactor` only reaches grain harvest, and the flower-cut posting charges a fixed per-acre hour block regardless of fatigue.

## Evidence matrix

| Check | Public tool / schema | Registration & availability | Handler → engine mutation | Night caller | Observation / alert | Exact source symbol | Evidence class | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Rest an exhausted hand | `rest_worker(workerId)` | `laborToolEntries` 47.05, M/A/E, `available` when any hand employed | computes `restNights = ceil((fatigue-89)/12)`, writes `timeOffDays`; no cash | Night sheds 12 fatigue per rested night | `enablingTool: delegate_work_order` | `tools/registry/labor.ts#rest_worker:817-862`; `engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS`, `#fatigueGainForHours` | source-verified | Pass |
| PPE stock and cut gate | `buy_ppe(ppeId, quantity)`; `cut_gloves` | `complianceToolEntries` 97, M/A/E | `buyPPE` posts cost, writes PPE stock line | `advanceLabourComplianceNight` | `get_labour_compliance_status`, `get_worker_exposure.ppe` | `tools/registry/compliance.ts#buy_ppe:960-987`; `engine/labour-compliance.ts#flowerCutPPEStocked:223-229`, `#ppeStatus:232-251` | source-verified | Pass |
| PPE changes risk | no direct tool | pure engine factor | `ppeHazardFactor` scales hazard by best stocked line / employed heads | Night `rollInjury` uses `safetyIncidentRate(..., ppeFactor)`; machinery hazard also reads it | `get_worker_exposure` publishes factor | `engine/labour-compliance.ts#ppeHazardFactor:185-205`; `engine/labor-system.ts#rollInjury:245-290` | source-verified | Pass |
| Flower-cut PPE + daily cap | `harvest_field` → cut completion | work-order completion | `postFlowerCutLabour` refuses without `cut_gloves` (`PPE_REQUIRED`), refuses if hours exceed remaining 1.5× shift cap (`OPERATOR_EXHAUSTED`), then accrues pay and hours | — | refusal notice with `enablingTool: hire_worker`/`buy_ppe` | `engine/labor.ts#postFlowerCutLabour:253-361`; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1493-1541` | source-verified | Pass |
| Safety gate / inspections | `schedule_safety_inspection`, `complete_safety_inspection`, `get_safety_status` | labor.ts 49.86/49.87, observe 56 | `evaluateWorkSafety` returns `OK`/`LABEL_VIOLATION`/`REGULATORY_BLOCK` from task + certification; completion stamps `safety_inspection_done:<year>` | named deadline `safety:inspection:<year>` | `get_safety_status`, deadline wall | `engine/safety.ts#evaluateWorkSafety:72-101`, `#safetyHazardRate:21-23`; `engine/observe-alerts.ts:923-938` | source-verified | Pass |
| Fatigue changes flower cut capacity/quality | no tool hook | `workerSkillFactor` exists but not consumed by flower completion | fixed acre hours; fatigue only gates availability/cap | Night fatigue pass runs | no disclosed flower-cut fatigue penalty | `engine/labor.ts#flowerCutHoursForAcres:201-205`; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1447-1457` | source-verified | **Fail (FSL-01)** |

## Full trace

**Exposed.** `rest_worker`, `buy_ppe`, `schedule_safety_inspection` and `complete_safety_inspection` are single registered entries; `evaluateWorkSafety`, `safetyHazardRate`, `ppeStatus`, `ppeHazardFactor` are engine helpers with live Night/binding callers, not advertised tools. Generated fallback keys include `workerId`, `ppeId`, `quantity`, `task`, `distanceKm`.

**Reachable.** `rest_worker` requires an employed hand; `buy_ppe` requires cash (PPE profiles in `labour-compliance.ts`); a flower cut can only complete with `cut_gloves` in stock and an employed operator inside the 1.5× shift cap. At the recorded opening neither PPE nor a crew exists, so the first enabling actions are `hire_worker` then `buy_ppe`, both disclosed by rejection codes.

**Executed.** `postFlowerCutLabour` checks worker employment, PPE, a positive published acre rate and `withinOperatorDailyShiftCap` before calling `updateWorkerDay` and `recordOperatorHoursWorked`, then persists a once-keyed posting (`engine/labor.ts:269-360`). The completion handler treats a refusal as a hard block on minting the bunch lot or advancing the cut counter (`crop-completion.ts:1493-1541`). Night `createLaborSystem` applies fatigue recovery, injury rolls with `ppeFactor`, and compliance follow-up (`engine/labor-system.ts#createLaborSystem:568`, `:530`, `:556`, `:828`).

**Effective.** PPE and fatigue **do** change generic injury risk and availability, and `cut_gloves` is a genuine gate on every flower cut. But the *cut itself* is unchanged by fatigue: hours are `min(24, acres × rate)` independent of worker state, and the fatigue debit in `workerSkillFactor` is not applied to flower value. A rested crew and a 90-fatigue crew cut the same lot at the same hours/grade if both can bind (FSL-01).

**Observable and recoverable.** `get_worker_exposure` publishes PPE allocation, hazard factor, incidents, strain, schedulable crew hours and owner/work-window state; `get_labour_compliance_status` publishes PPE and deadlines; refusals carry `PPE_REQUIRED`/`OPERATOR_EXHAUSTED` with enabling tools. A `rest_worker` result names `delegate_work_order` to reassign paused work.

**Settled and durable.** PPE purchase posts through the ledger; cut hours accrue to `payAccruedCents` and the daily-hours seam so a second cut cannot bypass the shift cap (`crop-completion.ts:1706-1712`). Injury claims settle workers' comp on Night (`labor-system.ts:1026`). Invariants bound worker/PPE state (`engine/state/invariants-extra.ts`).

**Repeatable and economical.** Rest and PPE stock are idempotent/bounded and survive ticks. The `cut_gloves` gate is a real per-cut consumable prerequisite; no season margin was probed.

## Findings at this stage

- **FSL-01 [High]** — the fatigue/rest/PPE story does not reach flower-cut hours or quality; fix in `findings-and-fixes.md#FSL-01`.
