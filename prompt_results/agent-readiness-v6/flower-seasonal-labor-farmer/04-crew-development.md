# Stage 4 — Crew development (`train_worker`, certification, `coach_worker`, `promote_worker`, `get_worker_performance`)

**Configuration for every row below:** seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`/`CANONICAL_OPENING_ID` (no employed hands; hire first) · active domains `farm, machinery, storage` · horizon 365 days / 1,460 ticks · runtime **not re-probed**.

## Stage verdict: Partially functional

Training, certification, coaching, promotion and performance reads are all live, bounded, priced and persisted. Morale/resignation risk and performance are genuine Night seams. The persona-critical failure is FSL-01: none of the gained skill, rolling quality or fatigue reaches **flower-cut** grade or value at settlement, because `applyFlowerHarvestCompletion` does not apply `workerSkillFactor` (grain harvest does) and `postFlowerCutLabour` does not apply the onboarding hours factor. Certification does change *eligibility* via the `flower_cutter` specialty gate, so the crew is not purely a roster — but the advertised quality/speed edge is dead at the cut.

## Evidence matrix

| Check | Public tool / schema | Registration & availability | Handler → engine mutation | Night caller | Observation / alert | Exact source symbol | Evidence class | Gate |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Skill training | `train_worker(workerId, certification?)` — generated schema via common keys | `laborTrainingToolEntries` order 95, M/A/E | `trainWorker` +0.1 skill (cap 2.0); 12,500c `professional_fees`/`cash` posting; unknown certification rejected | Night performance pass scores finished tasks | result `skill`, `costCents` | `tools/registry/labor-training.ts#laborTrainingToolEntries:22-164`; `engine/labour-management.ts#TRAINING_COST_CENTS:114`, `#TRAINING_SKILL_GAIN:117`, `#MAX_WORKER_SKILL:120` | source-verified | Pass |
| Paid certification exam | `manage_workforce(action='certify', certification)`; `train_worker(certification)` | `workforceToolEntries` 98.1; training entry | `attemptCertification` charges a seeded 6,000c exam, pass grants cert + skill, fail commits fee + retry cooldown and must be invoked alone | — | result `examPassed`, `costCents`, `certifications` | `engine/workforce.ts#attemptCertification`, `#CERT_EXAM_IDS:1180-1187`; `tools/registry/labor-training.ts:64-113` | source-verified | Pass |
| Coaching / warning | `coach_worker(workerId)`, `warn_worker(workerId)` | `laborPerformanceToolEntries` 49.51/49.52, M/A/E | `coachWorker`/`warnWorker` move bounded rolling score; requires finished task for coaching | `advanceWorkerPerformanceNight` scores verified/done/failed/refused once | `get_worker_performance` score band | `tools/registry/labor-performance.ts:19-65`; `engine/worker-performance.ts#performanceScore:53`, `#advanceWorkerPerformanceNight:270` | source-verified | Pass |
| Promotion / foreman | `promote_worker(workerId)`, `set_autonomy_policy` | labor.ts order ~47.x; performance 49.53 | role→foreman, review threshold 0..1 and `autoVerify` | `advanceDelegationNight` consults review threshold for critical unreviewed work | `canSupervise`, enabling `assign_report` | `tools/registry/labor.ts#promote_worker:760-812`; `tools/registry/labor-performance.ts:67-107`; `engine/worker-performance.ts#setAutonomyPolicy` | source-verified | Pass |
| Performance / morale live effect | `get_worker_performance` | 49.54, `'*'` | `workerPerformanceReport`, `delegationQuality`, `failedReviewWithholdingCents` | `moraleBand` steps at 70/45/20; `resignationRisk = fatigue/100 + 0.25 if pay late` | performance band, `delegationQualityPct`, withheld pay | `engine/worker-performance.ts#performanceScore:53`; `engine/crew-morale.ts#moraleBand:6`, `#resignationRisk:13` | source-verified | Pass |
| Skill reaches flower cut value | no tool; engine hook | `workerSkillFactor` exported and re-exported by workforce registry | **not consumed** by `applyFlowerHarvestCompletion`; only by grain `applyHarvestCompletion` | — | no flower-cut quality delta disclosed | `engine/workforce.ts#workerSkillFactor:1190-1209`; `engine/crop-completion-harvest.ts:1379`; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1447-1457,1581-1590` | source-verified | **Fail (FSL-01)** |

## Full trace

**Exposed.** Four tool entries cover train, certify (via `manage_workforce`), coach/warn/autonomy and the performance read; each is a single registry entry with handler keys in the generated fallback surface. `workerSkillFactor` is an engine helper re-exported by `tools/registry/workforce.ts:30`, not a separate advertised capability.

**Reachable.** Training needs an employed, non-skill-capped worker and cash; certification needs a worker and a bounded seed; coaching needs a finished task; promotion needs an employed hand. All are reachable after `hire_worker`, which the opening `crewHint` names.

**Executed.** `trainWorker` mutates the worker record and posts a balanced ledger entry (`labor-training.ts:115-160`). `attemptCertification` uses the run seed and a dedicated `labour.cert` stream, committing the fee on failure (`engine/workforce.ts`). `coachWorker`/`warnWorker` write worker-seam scores (`engine/worker-performance.ts`). `promote_worker` rewrites the worker role (`:789-803`). `advanceWorkerPerformanceNight` folds verified/done/failed/refused tasks into the persisted seam; `advanceDelegationNight` preserves that result when standing duties also advance (`engine/labor-system.ts#createLaborSystem:530`, `engine/delegation.ts`).

**Effective.** Skill and performance are real state and change grain harvest value through `workerSkillFactor(state, order.operatorId)` (`engine/crop-completion-harvest.ts:1379`) and milking skill readouts (`tools/livestock/registry-livestock.ts:1747`). For flowers, `applyFlowerHarvestCompletion` calls `harvestQualityOverlay` with stand health only (`:1447-1457`) and computes `valueCentsPerUnit = crop.base_price × quality.valueFactor × flowerCutHoursValueFactor` (`:1585-1590`) — no operator skill, performance or fatigue term. `postFlowerCutLabour` likewise uses `flowerCutHoursForAcres(cropId, acres)` with no `onboardingHoursFactorForWorker` (`engine/labor.ts#flowerCutHoursForAcres:201-205`, `#postFlowerCutLabour:296`). A ramped, coached, tired cutter thus cuts at the same hours and the same grade as a veteran — the exact opposite of the persona's edge (FSL-01).

**Observable and recoverable.** `get_worker_performance` publishes score, delegation quality, review threshold, withheld pay and `verify_task` hint; `get_hire_market`/`hire_worker` disclose ramp days. Rejections are specific (`SKILL_CAPPED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_PRODUCT`, `FOREMAN_NOT_AUTHORISED`) with enabling tools.

**Settled and durable.** Training/certification fees post once through `postLedgerEntry` and the cash balance is recomputed from the ledger (`labor-training.ts:120-151`). Worker seams are invariant-checked. No money is minted by coaching/promotion.

**Repeatable and economical.** Training is capped at 2.0 skill and bounded per worker; coaching/warnings are bounded. A second training cycle works. Economic payoff for the persona is **not** demonstrated because the flower cut does not consume the gained skill (FSL-01) and no season was run.

## Findings at this stage

- **FSL-01 [High]** — flower-cut hours and grade ignore ramp/skill/performance; exact fix and positive/negative regressions in `findings-and-fixes.md#FSL-01`.
