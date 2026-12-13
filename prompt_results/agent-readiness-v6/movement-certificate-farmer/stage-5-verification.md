# Stage 5 - Verification

Do movement actions write chain-audit evidence consumed by `get_chain_audit`, annual audits and conduct scoring, and does any public verification action actually sample movement records rather than trusting a stored flag?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Surface | Engine | Persisted | Observation / score | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Record evidence | `record_chain_audit` (order 138.5) | `recordChainAudit`: validates chain/duty, requires `evidenceTool` in the duty's `toolNames`, and promotes `complete` only when `dutyEvidenceFor` finds evidence | `state.chainAudit.records` | next `get_chain_audit` row | `src/farmbench/engine/chain-audit.ts#recordChainAudit` | source-verified |
| Duty evidence | - | `dutyEvidenceFor` scans **completed work orders** (`order.operation === dutyId` or a duty tool name) | work orders | - | `#dutyEvidenceFor` | source-verified |
| Report | `get_chain_audit` | `chainAuditReport`: latest record per chain/duty, summary counts, traceable; reads no movements | - | rows `complete/missing/waived` | `#chainAuditReport` | source-verified |
| Annual audit / conduct | Night / scoring | conduct reads the report summary (`src/farmbench/runner/conduct.ts` line 351); verification reads it (`src/farmbench/engine/verification.ts` line 860) | - | conduct score | `src/farmbench/engine/verification.ts` | source-verified |
| Public sampling action | - | none: `get_chain_audit` is read-only over stored records; `evaluateVerificationCheck` (`src/farmbench/tools/registry/scheduler.ts` line 787) verifies scheduled tasks, not movements | - | - | `src/farmbench/engine/verification.ts#evaluateVerificationCheck` | source-verified |

## Findings

- **F3 (Medium): prior MV-02 confirmed open.** Nothing samples `herd.movements` against `chainAuditReport` evidence. The audit's evidence test is completed work orders, and the read simply displays the stored records, so a movement log cannot independently verify a certificate/duty claim. Fix: add a verification action or extend `chainAuditReport` to cross-check movement rows (certificate issued, premises transitions, dates) for movement-related duties, and mark a duty unverified when the movement ledger disagrees.
- Positive regression: a duty recorded `complete` with a certificate id absent from `herd.movements` reports `unverified`.
- Negative regression: a matching movement keeps the row `complete` and the conduct score unchanged.
