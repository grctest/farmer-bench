# Stage 3: Skills, certifications and training — Milker

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Certifications & training | `src/farmbench/engine/workforce.ts:48-51,957-1111` 6000¢ exam, 0.7×skill/0.6, cap 12, 7-day cooldown, +0.1 skill; `CERT_EXAM_IDS` covers sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant. | source-verified | pass |
| Skill factor on milking | `src/farmbench/engine/workforce.ts:1114-1132` `workerSkillFactor` blends seam performance, skill bonus and fatigue debit; consumed by skill-sensitive settlement and care paths. | source-verified | pass |
| No separate wage band | `src/farmbench/engine/labor.ts#settleWorkerPay` and `src/farmbench/engine/labour-management.ts#hireWorker` price by the hired role band; `WORKER_SPECIALTIES.milker` only carries label/minSkill, never pay. | source-verified | pass |
| Health certs | `CERT_EXAM_IDS` includes `vet_assistant` and `livestock_safety`; health-sensitive care qualifications live in `SPECIALTY_FOR_CARE_TASK` (`workforce.ts:110-119`). | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Specialty assignment is distinct from training; pay comes from the hired role band. The exam pass probability normalizes by the 0.6 machine-operator floor, not the 0.5 milker floor — documented, not a defect.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
