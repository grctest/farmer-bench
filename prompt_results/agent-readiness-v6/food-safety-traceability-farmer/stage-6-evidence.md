# Stage 6 — Evidence (food-safety farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`record_chain_audit`, `get_chain_audit`, `verify_field`, `file_log_entry`: validate records against real duties/completed work, price missing evidence, reach an outcome beyond a notice.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `record_chain_audit`/`get_chain_audit` at `foundation.ts:176,144`; `verify_field` in verification registry. | source-verified |
| Reachable | Duty ids validated against `allDuties()` (`lifecycle-chains.ts:428`). | source-verified |
| Executed | `recordChainAudit:115` persists evidence rows; `evaluateVerificationCheck:253` consumes persisted work/log. | source-verified |
| Effective | `operationsLogCoverage` (`operations-log.ts:250`) feeds `verificationFieldsFor` (`verification.ts:787`) and scoring (`:939`). | source-verified |
| Observable/recoverable | `get_chain_audit` and `get_records_status` list gaps and enabling tools. | source-verified |
| Settled/durable | `recordVerificationOutcome:700` applies `cleanAuditCreditCents:851` once when audit-ready. | source-verified |
| Repeatable/economical | Evidence persists; re-recording is non-duplicating; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `record_chain_audit(chainId,dutyId,status,evidenceTool,note)`, `get_chain_audit`, `verify_field`, `file_log_entry`.
- **Registration/availability:** `foundation.ts:144,176`; verification entries; `TOOL_REGISTRY:579`.
- **Handler:** `foundation.ts` chain-audit handlers; verification tool handlers.
- **Engine mutation:** `chain-audit.ts#recordChainAudit:115` writes validated duty evidence; `verification.ts#evaluateVerificationCheck:253` and `#recordVerificationOutcome:700` persist checks/credit.
- **Scheduler/Night caller:** verification fields consumed in `scoreFarmRun:968`; audit credit posted through ledger once.
- **Persisted state/invariants:** duty evidence rows, log entries; `assertOperationsLogState` (`invariants-extra.ts:1750`).
- **Observation/alert:** `get_chain_audit`, `get_records_status` (`records.ts:55`), `buildObservation:2702`.
- **Ledger/NAV:** `cleanAuditCreditCents:851` is an actual credit, not a notice-only field.
- **Exact symbols:** `src/farmbench/engine/chain-audit.ts:115`; `src/farmbench/engine/verification.ts:253,700,787,851`; `src/farmbench/engine/lifecycle-chains.ts:428,473`; `src/farmbench/engine/operations-log.ts:250`.

## Positive path
File evidence for every chain duty; assert audit-ready status and a posted clean-audit credit.

## Negative / guard path
File evidence for an unknown duty id; assert rejection without state mutation; omit evidence and assert coverage falls.

## Findings raised in this stage
None. Records-side coverage defects are tracked under prompt 38, not this persona.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
