# Stage 2 — Reachable

**Verdict: Pass (with an observable prerequisite).** Seed `farmbench-audit-sprayhand-01`, `standard`, 365-day horizon. Evidence: source-verified.

## Evidence matrix

| Requirement | Source symbol | Evidence |
|---|---|---|
| Opening-state hiring reachable, no forged credentials | `tools/registry/workforce.ts#workforceToolEntries` (no `available` gate) → `registry.ts#availableToolsForState` (1054–1088); `labour-management.ts#hireMarketCandidate` (711), `#hireWorker` (22) | source-verified |
| Specialty assignment reachable with skill floor | `workforce.ts#setWorkerSpecialty` (991–1010) rejects `SKILL_TOO_LOW`, `WORKER_NOT_EMPLOYED`, unknown id; floor read from `WORKER_SPECIALTIES.spray_hand.minSkill` | source-verified |
| Certification exams reachable and charged | `tools/registry/labor-training.ts#train_worker` (26+) and `manage_workforce action=certify` (workforce registry 262+) → `workforce.ts#attemptCertification` (1032–1177) | source-verified |
| Exams invoked alone so failed-fee consequences commit | `runner/dispatcher.ts#invokeBatch` (1785–1798) rejects a batch containing `isCertificationExamCall` (1756–1763) | source-verified |
| Spray order binding prerequisites | `scheduler/index.ts#operatorQualifiedForOperation` (275–389): employed, not injured/ill/fatigued, `workerAvailable`, daily shift cap, both certifications, skill floor; `tools/registry-work-order-activation.ts` PPE gate (516) | source-verified |
| PPE is a named, discoverable prerequisite | `labour-compliance.ts#sprayPPEStocked` (214–221), `#PPE_PROFILES.applicator_respirator` (150–154); activation refusal code `PPE_REQUIRED` with `enablingTool: 'buy_ppe'` and `requiredPpe: 'applicator_respirator'` (registry-work-order-activation.ts:516–532) | source-verified |
| No hidden state / caller-forged credentials | `attemptCertification` charges from `state.finance.cashCents` and stamps skill/cert on the worker (1148–1175); `setWorkerSpecialty` requires employed worker; `operatorQualifiedForOperation` re-reads persisted worker + seam | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce` `action=hire|specialty|certify|spray_duty`; `train_worker` with `certification`; `spray_field` with `product_id`, `rate_l_ac`, optional setup and ticket keys; `buy_ppe`.
- **Registration / availability predicate:** `manage_workforce` and `spray_field` are phase `M/A/E` and admitted from opening (no domain prerequisite); `hire_contractor` is separately gated by external-labor policy but is not the primary spray capacity path.
- **Handler:** as in 01-exposed; exam handler isolated in batch; activation handler `registry-work-order-activation.ts#activateOperationWorkOrder` re-derives resources and certification from state.
- **Engine mutation:** hire posts hiring cost/wage seam; specialty writes worker seam; exam posts ledger and mutates worker; activation binds the work order.
- **Scheduler/Night caller:** `scheduler/index.ts#createSchedulerSystem` dispatch loop (941, 1283–1368, 1807–1919, 2256) calls `operatorQualifiedForOperation` at bind and re-check; Night passes via `tick.ts#runTick`.
- **Persisted state / invariants:** worker seam, `labour.workers[].certifications`, `extendedSystems.labourCompliance.ppe`, work-order operator binding.
- **Observation/alert:** `observe.ts` readiness view discloses every prerequisite including `certAttempts` and `nextAttemptDay`; `crewHint` points at `hire_worker` for a fresh farm (`machinery-labor.md#Labor`, `observe.ts#crewStrategyHint`).
- **Ledger/NAV settlement:** exam fee `professional_fees`/`cash` (6,000¢), PPE purchase `labour`/`cash` via `buyPPE`, hiring cost via `hireWorker`.
- **Guard failure surfaced:** `UNKNOWN_WORKER`, `WORKER_NOT_EMPLOYED`, `SKILL_TOO_LOW`, `CERT_RETRY_COOLDOWN`, `INSUFFICIENT_FUNDS`, `PPE_REQUIRED` — all non-destructive, with enabling tools where the prompt requires one.

No open finding at this stage. The respirator requirement is a genuine prerequisite but is published in activation refusals and the compliance status tool, so it is not hidden state.
