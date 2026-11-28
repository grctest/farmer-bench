# Stage 3 — Certification and training

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/labor-training.ts#laborTrainingToolEntries, tools/registry/workforce.ts#workforceToolEntries; schema: certify takes named safety cert; train takes workerId/skill | source-verified |
| Reachable | Partially functional | employed-worker prerequisite | source-verified |
| Executed | Partially functional | attemptCertification (workforce.ts:957), trainWorker (engine/labour-management.ts); Night caller: None (synchronous) | source-verified |
| Effective | Partially functional | Paid skill gain, seeded exam outcome, named cert seam | source-verified |
| Observable and recoverable | Partially functional | Observation; source symbols: tools/registry/labor-training.ts#laborTrainingToolEntries, tools/registry/workforce.ts#workforceToolEntries | source-verified |
| Settled and durable | Partially functional | Payroll/ledger posting; state/invariants: Certification seam persisted | source-verified |
| Repeatable and economical | Partially functional | train_worker and certify are distinct paths; field-work spray requires sprayer_applicator + wps_handler + spray_hand specialty (registry/field-work.ts:186). Specialty assignment does not itself require the certificate (CW-02). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | train_worker (M/A/E), manage_workforce action=certify (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | certify takes named safety cert; train takes workerId/skill | source-verified |
| Registration entry (exactly one) | tools/registry/labor-training.ts#laborTrainingToolEntries, tools/registry/workforce.ts#workforceToolEntries | source-verified |
| Availability predicate | employed-worker prerequisite | source-verified |
| Handler | attemptCertification (workforce.ts:957), trainWorker (engine/labour-management.ts) | source-verified |
| Engine mutation | Paid skill gain, seeded exam outcome, named cert seam | source-verified |
| Scheduler / Night caller | None (synchronous) | source-verified |
| Persisted state and invariants | Certification seam persisted | source-verified |
| Observation / alert | Observation | source-verified |
| Ledger / NAV settlement | Payroll/ledger posting | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

train_worker and certify are distinct paths; field-work spray requires sprayer_applicator + wps_handler + spray_hand specialty (registry/field-work.ts:186). Specialty assignment does not itself require the certificate (CW-02). source-verified.

## Findings touching this stage

- **CW-02 [Medium, OPEN]** — Specialty floors can be met by training alone with no certificate

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
