# Stage 2 — Certification

**Stage verdict: Partially functional.** The seeded exam path is fully wired (`manage_workforce action=certify` and `train_worker certification=...`), with a closed cert allowlist, 6,000c fee, skill-scaled pass probability, retry cooldown, attempt cap and duplicate guard. Certification is enforced at spray, haul, equipment and work-order activation **for hired operators**. Two gaps remain: the only safety-flavoured profit lever points at a credential with no injury effect (WS-06), and the owner bypasses the applicator/equipment certification gates while still being subject to the CDL gate (WS-07). `hire_worker certifications=...` is deliberately rejected and redirected to `manage_workforce` — documented in the tool description, so this is a design decision, not a defect.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `hire_worker` refuses any non-empty `certifications`/`certs` and names `manage_workforce` | `src/farmbench/tools/registry/labor.ts#laborToolEntries` lines 499–514 | source-verified | pass (design) |
| `train_worker certification=...` routes to the same paid seeded exam | `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` lines 64–113 | source-verified | pass |
| `manage_workforce action=certify` calls the same engine exam | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` lines 262–283 | source-verified | pass |
| Allowlist `CERT_EXAM_IDS` has 6 ids; `CERT_EXAM_COST_CENTS = 6,000` | `src/farmbench/engine/workforce.ts#attemptCertification` (line 1032), `#CERT_EXAM_IDS` (line 1180), line 59 | source-verified | pass |
| Seeded exam on `labour.cert`, pass probability = 0.7 × min(1, skill/floor); failure charges fee + cooldown | `workforce.ts#certExamPassProbability` (line 1013), `attemptCertification` lines 1114–1144 | source-verified | pass |
| Duplicate credential refused (`ALREADY_CONTAINED`); attempt cap and absolute-day cooldown | `workforce.ts` lines 1047–1079 | source-verified | pass |
| Failed exam must be invoked alone (batch rejection) | `src/farmbench/runner/dispatcher.ts#isCertificationExamCall` (line 1756), `#invokeBatch` (line 1785) | source-verified | pass |
| Pass grants a real safety certificate and raises skill | `workforce.ts` lines 1148–1176; `isSafetyCertified` in `src/farmbench/engine/safety.ts` line 40 | source-verified | pass |
| Spray binding requires `sprayer_applicator`, WPS handling via `evaluateWorkSafety`, `spray_hand` specialty and `applicator_respirator` PPE | `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` lines 367–402, 438–456, 516–532 | source-verified | pass |
| Haul/transport binding uses state-derived distance and `cdlGateForHaul` | `registry-work-order-activation.ts` lines 536–577; `src/farmbench/engine/task-assignments.ts#cdlGateForHaul` (line 312) | source-verified | pass |
| Dispatch re-checks qualification, specialties, fatigue, injury, spend authority | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (line 275) | source-verified | pass |
| Owner (`W-owner`) returns qualified for every non-haul operation; spray/specialty cert checks live only in the hired-worker branch | `scheduler/index.ts` lines 282–298; `registry-work-order-activation.ts` lines 367–456 | source-verified | **WS-07** |
| `safety_training` lever requires absence of `livestock_safety` and points to `train_worker`; that id is not in `SAFETY_CERTIFICATIONS` | `src/farmbench/engine/profit-opportunities.ts` lines 404–409, 696–701; `safety.ts#SAFETY_CERTIFICATIONS` line 62 | source-verified | **WS-06** |
| Safety-inspection booking/completion tools are registered and priced | `src/farmbench/tools/registry/labor.ts` lines 2136, 2217; `src/farmbench/engine/safety.ts#SAFETY_INSPECTION_COST_CENTS` (line 226) | source-verified | resolved (WSP-2) |
| Certification cost posts a balanced ledger entry and adjusts cash | `workforce.ts` lines 1083–1107; `src/farmbench/engine/ledger.ts#postLedgerEntry` (line 150) | source-verified | pass |

## Complete trace

**Public tool / action + schema.** `hire_worker` (labor, `action:'hire'`, M/A/E, `available: externalLaborAllowed`; provider keys include `role`, `skill`, `certifications`/`certs`, `shiftHours`, `hourlyWageCents`, `workersComp`, `index`). `train_worker` (labor, `action:'train'`, order 95, M/A/E; keys `workerId`, `certification`). `manage_workforce` (labor, `action:'manage_workforce'`, order 98.1, M/A/E; keys `action`, `workerId`, `certification`/`cert`, `specialty`, `assignees`, `intervalDays`, `limitCents`). `schedule_safety_inspection` / `complete_safety_inspection` (labor, 49.86/49.87). Exact key lists: `src/farmbench/tools/input-schema-fallbacks.json#tools.{hire_worker,train_worker,manage_workforce}`.

**Registration and availability predicate.** `tools/registry.ts#TOOL_REGISTRY` (line 844) sorts all domain entries and wraps generated tool schemas; `TOOL_BY_NAME` (line 908) throws on duplicates; `availableToolsForState` (line 1054) applies `available: externalLaborAllowed` to `hire_worker` (external-labor policy) and domain prerequisites. `manage_workforce`/`train_worker` have no state prerequisite beyond a known worker, which the handler checks. `certification` exam calls are isolated by `dispatcher.ts#isCertificationExamCall`. Source-verified.

**Handler.** `labor.ts` line 321 (hire → rejects declared certs), `labor-training.ts` line 32 (train → exam branch lines 64–113, else `trainWorker`), `workforce.ts` tool line 43 with `certify` case at 262. Source-verified.

**Engine mutation.** `workforce.ts#attemptCertification` charges 6,000c, increments `workerSeams.certAttempts`, stamps `nextAttemptDay`/`nextAttemptYearIndex` on failure, and on success writes `worker.certifications` and `worker.skill`; `workforce.ts#setWorkerSpecialty`, `#setSpendLimit`, `#setStandingDuty` for the roster actions. Source-verified.

**Scheduler / Night caller.** `scheduler/index.ts#operatorQualifiedForOperation` (line 275) re-checks certifications and specialties at dispatch; `activateOperationWorkOrder` (line 132) re-checks at booking; Night injury roll `labor-system.ts#rollInjury` (line 245) calls `isSafetyCertified(worker.certifications)` and folds the 0.5 discount through `safetyIncidentRate`. Source-verified.

**Persisted state and invariants.** `state.labour.workers[].certifications`, `state.workerSeams[].{certAttempts,nextAttemptDay,nextAttemptYearIndex,specialty,workersCompCovered}`, `programsState.applications` inspection marker; `assertStandingDutiesState` and `assertStateInvariants` (line 127) validate the seams (via `invariants-extra.ts`). Source-verified.

**Observation / alert.** `get_safety_status` publishes `requiredCertifications` and per-worker `certifications` (observe.ts lines 1480–1487); rejection codes `NOT_CERTIFIED`, `REGULATORY_BLOCK`, `SPECIALTY_REQUIRED`, `PPE_REQUIRED`, `CERT_EXAM_FAILED`, `CERT_RETRY_COOLDOWN` carry enabling tools (`buy_ppe`, `manage_workforce`). Source-verified.

**Ledger / NAV settlement.** Exam fee `professional_fees` debit / `cash` credit; training fee same; inspection fee `insurance` debit / `cash` credit. All through `ledger.ts#postLedgerEntry` and reconciled by `finance.cashCents = accountBalanceCents(ledger,'cash')`. Source-verified.

**Exact source symbols (index):** `tools/registry/labor.ts#hire_worker#set_worker_schedule#schedule_safety_inspection#complete_safety_inspection`; `tools/registry/labor-training.ts#laborTrainingToolEntries`; `tools/registry/workforce.ts#workforceToolEntries`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/workforce.ts#attemptCertification#CERT_EXAM_IDS#MAX_SPEND_AUTHORITY_CENTS`; `engine/safety.ts#evaluateWorkSafety#SAFETY_CERTIFICATIONS#certifiedRateMultiplier`; `engine/task-assignments.ts#cdlGateForHaul`; `engine/scheduler/index.ts#operatorQualifiedForOperation`; `runner/dispatcher.ts#isCertificationExamCall`; `engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`.

## Resolved since prior audit (this stage)

- **WSP-2** — safety-inspection registrations exist and have live handlers/hard costs (`labor.ts` 2136/2217; `safety.ts#scheduleSafetyInspection#completeSafetyInspection`). Source-verified.
- **WSP-4** — `labor-system.ts#rollInjury` folds PPE factor and certification before the Night draw. Source-verified.
