# Stage 2 — Specialties

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/workforce.ts#workforceToolEntries; schema: closed specialty id, workerId/worker_id | source-verified |
| Reachable | Partially functional | employed-worker prerequisite | source-verified |
| Executed | Partially functional | setWorkerSpecialty (engine/workforce.ts:931), workerSkillFactor (:1038); Night caller: Scheduler consumes specialty via operatorQualifiedForOperation | source-verified |
| Effective | Partially functional | Writes worker seam specialty; skill floor enforced (:942) | source-verified |
| Observable and recoverable | Partially functional | Observation readiness; source symbols: tools/registry/workforce.ts#workforceToolEntries | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: Specialty seam persisted | source-verified |
| Repeatable and economical | Partially functional | setWorkerSpecialty checks only worker.skill >= minSkill (:942); attemptCertification is a separate path (:957). A spray_hand specialty can be assigned by skill alone, so the worker record can claim dangerous-work readiness without the named certificate (CW-02). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_workforce action=specialty (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | closed specialty id, workerId/worker_id | source-verified |
| Registration entry (exactly one) | tools/registry/workforce.ts#workforceToolEntries | source-verified |
| Availability predicate | employed-worker prerequisite | source-verified |
| Handler | setWorkerSpecialty (engine/workforce.ts:931), workerSkillFactor (:1038) | source-verified |
| Engine mutation | Writes worker seam specialty; skill floor enforced (:942) | source-verified |
| Scheduler / Night caller | Scheduler consumes specialty via operatorQualifiedForOperation | source-verified |
| Persisted state and invariants | Specialty seam persisted | source-verified |
| Observation / alert | Observation readiness | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

setWorkerSpecialty checks only worker.skill >= minSkill (:942); attemptCertification is a separate path (:957). A spray_hand specialty can be assigned by skill alone, so the worker record can claim dangerous-work readiness without the named certificate (CW-02). source-verified.

## Findings touching this stage

- **CW-02 [Medium, OPEN]** — Specialty floors can be met by training alone with no certificate

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
