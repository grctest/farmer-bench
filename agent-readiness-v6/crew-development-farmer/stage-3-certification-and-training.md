# Stage 3 — Certification and training (crew-development)

**Stage verdict:** Fully functional.

**Scope:** `train_worker` vs `manage_workforce action=certify`; paid skill gain, seeded exam outcomes, named safety certificates, certification gates on dangerous work and ledger/payroll settlement.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`workerId`, `certificate`, `specialty`) | source-verified | Aliases exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to handlers. |
| Handler | `src/farmbench/tools/registry/labor-training.ts`, `src/farmbench/tools/registry/workforce.ts` (certify case) | source-verified | Calls `trainWorker`/`attemptCertification`. |
| Engine mutation | `src/farmbench/engine/labour-management.ts#trainWorker`, `src/farmbench/engine/workforce.ts#attemptCertification`, `CERT_RETRY_COOLDOWN_DAYS` (49) | source-verified | Worker/attempt-addressed RNG. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | source-verified | Certificates gate dangerous work. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Worker seams bounded. |
| Observation | `src/farmbench/tools/registry/labor-performance.ts` | source-verified | Skill/cert reads. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Exam/training fees post. |

## Positive path

`train_worker` pays for a seeded skill gain; `attemptCertification` uses an attempt-addressed coordinate with `CERT_RETRY_COOLDOWN_DAYS = 7`, returns `nextAttemptDay`/`costCents` on failure, and named certificates gate dangerous operations through `operatorQualifiedForOperation`.

## Negative / guard path

A failed exam cannot be infinitely retried in one day (cooldown), and certification gates are state-derived, not caller-labeled. No stage-specific defect source-verified.

## Findings

None.
