# 03 — Certification and training

**Verdict: Partially functional (source-verified; runtime not re-probed).** Both paths exist and charge real cash; they do **not** grant identical credentials, and `train_worker`'s own description is out of date with its handler (CW-08).

## Public surface traced

| Path | Tool / action | Cost | Skill gain | Credential | Ledger account | Symbol |
|---|---|---|---|---|---|---|
| Training only | `train_worker` (no `certification` arg) | `TRAINING_COST_CENTS` = 12,500c ($125) | +0.1, cap 2.0 (`MAX_WORKER_SKILL`) | **none** | debit `professional_fees` / credit `cash` | `laborTrainingToolEntries` → `trainWorker` |
| Training with `certification` | `train_worker certification=<id>` | `CERT_EXAM_COST_CENTS` = 6,000c | +0.1 on pass only | **the named cert on pass** | same | `attemptCertification` |
| Exam | `manage_workforce action=certify` | 6,000c | +0.1 on pass only | the named cert on pass | same | `attemptCertification` |

- Closed exam ids (`CERT_EXAM_IDS`): `sprayer_applicator`, `wps_handler`, `cdl`, `equipment_training`, `livestock_safety`, `vet_assistant`.
- Pass probability: `certExamPassProbability = CERT_EXAM_BASE_PASS_PROB (0.7) × min(1, skill / floor)` where floor = 0.6 for spray/WPS, 0.5 for livestock_safety/vet_assistant, else 0.6 (`WORKER_SPECIALTIES`).
- Seeded draw: `bernoulli(p, seed, 'labour.cert', clock.day, "${certification}:${workerId}", attempts)` — deterministic on the run seed (`src/farmbench/engine/workforce.ts#attemptCertification`).
- Failure: commits the 6,000c fee, increments `certAttempts`, stamps `nextAttemptDay`/`nextAttemptYearIndex` = today + `CERT_RETRY_COOLDOWN_DAYS` (7) using absolute-day arithmetic so a year-end retry rolls into `yearIndex + 1`. Cap `MAX_CERT_ATTEMPTS` = 12 (`RECORD_CAP_EXCEEDED`).
- Batch rule: `invokeBatch` refuses any batch of >1 calls that contains a certification exam (`manage_workforce action=certify`, or `train_worker` with `certification`/`cert`) so a failed exam can commit its fee and cooldown instead of being rolled back (`src/farmbench/runner/dispatcher.ts#isCertificationExamCall`).

## Credentials and gates

| Gate | Required certificate(s) | Where enforced |
|---|---|---|
| Spray (`spray`) | `sprayer_applicator` **and** `wps_handler` | `operatorQualifiedForOperation` (spray branch); `activateOperationWorkOrder` (`NOT_CERTIFIED` / `REGULATORY_BLOCK`) |
| Equipment operations (`till`, `plant`, `harvest`, `fertilize`, `roll`, `mulch`, `stone_pick`, `bale_*`, `mow/rake_forage`, `haul` machinery transport, `irrigate_run`, `construct`) | `equipment_training` | `workforce.ts#equipmentOperationSafetyGate` → `evaluateWorkSafety({ task: 'equipment_operation' })`; wired into `operatorQualifiedForOperation` (final branch) and `activateOperationWorkOrder` (CD-02) |
| Long hauls (`haul`, `transport_machine`) | `cdl` only when the destination exceeds `FARM_CDL_EXEMPT_MILES` (150) | `task-assignments.ts#cdlGateForHaul` → `evaluateWorkSafety({ task: 'truck_transport', cdlRequired })` |
| Owner | **exempt** from certificate gates (documented inline: "owner exempt from certs") | `operatorQualifiedForOperation` early return; `activateOperationWorkOrder` `operatorId !== 'W-owner'` block |
| `equipment_training` vs specialty | the grant of a matching specialty does **not** satisfy the equipment gate (CW-02) | `equipmentOperationSafetyGate` |

## Trace

- **Exposed.** `train_worker` (order 95, `M/A/E`) and `manage_workforce` (order 98.1, `M/A/E`) are both registered, provider-visible and non-placeholder; exported provider schema carries `certification`/`cert` on both.
- **Reachable.** `train_worker` requires an employed worker; `certify` requires an employed worker, a valid id and not-already-held (`ALREADY_CONTAINED`). Cash is checked before any ledger write (`INSUFFICIENT_FUNDS`). Cooldown is checked before the fee (`CERT_RETRY_COOLDOWN`).
- **Executed.** Handler → `attemptCertification` → ledger posting (`professional_fees` debit, `cash` credit) → `finance.cashCents = accountBalanceCents(ledger,'cash')` → worker `certifications` + `skill` + `training` stamp. Rejections return the input state unchanged except the failure branch, which intentionally commits fee + cooldown.
- **Effective.** Certificates are actually read by the qualification gates above; the pass rate is seeded and skill-scaled; skill gain feeds `workerSkillFactor` (harvest) and `gradeTaskWork` (chores).
- **Observable and recoverable.** Observation `readiness.crew[]` publishes `certifications`, `certAttempts`, `nextAttemptDay`, and `certExamPassProbabilities` per unearned cert. `CERT_RETRY_COOLDOWN` returns `nextAttemptDay`/`nextAttemptYearIndex`; `INSUFFICIENT_FUNDS` names `borrow_operating_line` (training path) but the cert path in `attemptCertification` returns bare `INSUFFICIENT_FUNDS` with no `enablingTool` (minor observation).
- **Settled and durable.** Ledger posts once per call; `certAttempts` and `nextAttemptDay` persist on `state.workerSeams`; the pass path appends to `worker.certifications`. Deductible from cash only once because the dispatcher's idempotency key hashes tool+args+phase+round.
- **Repeatable.** A failed exam retries after 7 days up to 12 attempts. A second attempt for a held certificate returns `ALREADY_CONTAINED` with no charge.

## Evidence matrix

| Gate | Result | Symbol | Evidence |
|---|---|---|---|
| Paid skill gain, cap 2.0, no credential from training-only | ✅ | `trainWorker`, `TRAINING_COST_CENTS`, `MAX_WORKER_SKILL` | source-verified |
| Seeded exam outcome, skill-weighted | ✅ | `attemptCertification`, `certExamPassProbability` | source-verified |
| Named safety certificates (4 in `SAFETY_CERTIFICATIONS`) | ✅ | `safety.ts#SAFETY_CERTIFICATIONS` | source-verified |
| Cert gates on dangerous work (spray, equipment, CDL) | ✅ | `operatorQualifiedForOperation`, `equipmentOperationSafetyGate`, `cdlGateForHaul` | source-verified |
| Ledger settlement of fees | ✅ | `postLedgerEntry` in both handlers | source-verified |
| Both paths grant the same credential | ❌ **No** (by design) | `train_worker` cert branch delegates to `attemptCertification` | source-verified |
| `train_worker` description matches handler | ❌ (CW-08) | `labor-training.ts` description vs invoke | source-verified |
| Failed exam commits fee + cooldown even in a batch | ✅ | `dispatcher.ts#isCertificationExamCall` | source-verified |

## Findings

- **CW-08 (Low)** — `train_worker`'s description says "A named certification is not granted here; it requires a paid, seeded exam through `manage_workforce(action=certify)`", yet supplying `certification` routes to `attemptCertification` and returns `OK` with `examPassed: true`. Also the handler checks `cashCents < TRAINING_COST_CENTS` (12,500) before the cert branch (which costs 6,000), and returns `SKILL_CAPPED` before the cert branch, so a max-skill hand cannot take an exam via `train_worker`. See [findings-and-fixes.md](findings-and-fixes.md).

