# Stage 5 — Verification (records farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`verify_field`, `record_chain_audit`, `get_chain_audit`, `get_records_status`: checks consume persisted work/log evidence, rework priced, duties validated against the published registry, clean-audit credit reaches an outcome.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `verify_field` entry; `record_chain_audit:176`/`get_chain_audit:144` at `foundation.ts`. | source-verified |
| Reachable | Duty ids validated against `allDuties():428`. | source-verified |
| Executed | `evaluateVerificationCheck:253`; `recordChainAudit:115`; `recordVerificationOutcome:700`. | source-verified |
| Effective | `verificationFieldsFor:787` reads `operationsLogCoverage:250`; missing-record findings are priced. | source-verified |
| Observable/recoverable | Status reads expose readiness and enabling tools. | source-verified |
| Settled/durable | `cleanAuditCreditCents:851` posted once via `postLedgerEntry:141`. | source-verified |
| Repeatable/economical | Audits repeat without duplicating duty rows; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `verify_field`, `record_chain_audit(chainId,dutyId,status,evidenceTool,note)`, `get_chain_audit`, `get_records_status`.
- **Registration/availability:** `foundation.ts:144,176`; verification entries; `TOOL_REGISTRY:579`.
- **Handler:** chain-audit and verification tool handlers.
- **Engine mutation:** `chain-audit.ts#recordChainAudit:115`; `verification.ts#evaluateVerificationCheck:253`, `#recordVerificationOutcome:700`.
- **Scheduler/Night caller:** scoring consumes `verificationFieldsFor` at `scoring.ts:939`; credit posts once.
- **Persisted state/invariants:** duty evidence, verification outcomes; `assertStateInvariants:115`.
- **Observation/alert:** `get_chain_audit`, `get_records_status`, `buildObservation:2702`.
- **Ledger/NAV:** `cleanAuditCreditCents:851` is a real credit, not notice-only.
- **Exact symbols:** `src/farmbench/engine/verification.ts:253,700,787,851`; `src/farmbench/engine/chain-audit.ts:115`; `src/farmbench/engine/lifecycle-chains.ts:428,473`.

## Positive path
Complete all duties and verification checks; assert audit-ready and one clean-audit credit.

## Negative / guard path
Record an unknown duty id or missing evidence; assert rejection/rework finding and no credit.

## Findings raised in this stage
None. The coverage defects in stage 3 can degrade the input to this stage, but verification itself is source-wired.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.
