# Findings and fixes

Ranked. Source-verified in the current tree. No source modified.

## V-A (High) — Chain-duty evidence is not scoped to the year or field

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/chain-audit.ts:100-114` (`dutyEvidenceFor`), consumed at `:138-146`.
- **Why:** a duty is accepted as `complete` if **any** completed work order ever matched its operation/tool names. There is no `yearIndex` or field check, so year-1 completed work can mark the same duty complete in year 2, and a completed order on one field can satisfy a duty inspected on another. `traceable` (`:94-98`) then gates traceability-dependent sales, so stale evidence can clear a compliance gate.
- **Exact fix:** scope `dutyEvidenceFor` to `order.dueYearIndex/year` (or completion year) equal to `state.clock.yearIndex` and, where the duty names a field, to the inspected field. Add an explicit `evidenceYearIndex` to the record.
- **Positive regression:** a duty completed in year 1 is reported `missing` in year 2 until year-2 work completes.
- **Negative regression:** current-year completed work on the named field still records `complete` and `traceable` becomes true when all duties are current.

## V-B (Medium) — Outcome retention can erase an open issue and grant clean-audit credit

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/verification.ts:689` (`MAX_VERIFICATION_OUTCOMES`), `:786-788` (slice), `:858-912` (`verificationFieldsFor`), `:916-918` (`cleanAuditCreditCents`).
- **Why:** outcomes are capped at 200 by dropping the oldest. `auditReady` inspects only the retained list; once an `ISSUE_FOUND` record is evicted, `openIssue` and the `every PASS` test can become true, and the 5000c clean-audit credit may post even though the issue was never resolved.
- **Exact fix:** before evicting, collapse per `(workOrderId, checkKind)` to the latest record and keep unresolved issues pinned; or compute `auditReady` from a persisted per-order summary that is not subject to raw-record eviction. Require an explicit `reworkComplete` before an issue leaves the audit-ready computation.
- **Positive regression:** 210 passed checks followed by one open issue keep `auditReady=false` and post no credit.
- **Negative regression:** after a rework re-check with `reworkComplete=true`, the credit posts once.

## V-C (Low) — Caller-filed log claim survives only for direct engine-API callers

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/verification.ts:305-315` (`evaluateVerificationCheck`), `scheduler.ts:784-804`.
- **Why:** `claimedRecorded` is evaluated only when `input.state === undefined`. The public `verify_field` handler always passes `state` (`scheduler.ts:803`), so unbound manual log rows cannot satisfy the check there. The function is re-exported through `src/farmbench/public/engine-core.ts:225`, so embedders calling it without state can still be fooled by `loggedActions.includes(action)`.
- **Exact fix:** remove the `claimedRecorded` fallback entirely and require a bound `workOrderId`, or make `state` a required parameter.
- **Positive regression:** calling the exported helper without state and with a manual `spray` row yields `missing_record:spray`.
- **Negative regression:** a completed, auto-logged order still passes.

## V-D (Low) — Invalid chain-audit input is a silent no-op

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/chain-audit.ts:127-137` (`recordChainAudit`).
- **Why:** an unknown `chainId`/`dutyId` or an `evidenceTool` not in `duty.toolNames` returns the unchanged state. The tool therefore reports... the registry returns whatever the engine returns; no error code reaches the agent, so a mistyped duty looks like a successful filing.
- **Exact fix:** return a discriminated error (`UNKNOWN_CHAIN_DUTY`, `EVIDENCE_TOOL_NOT_VALID`) that the foundation tool maps to a tool code and `enablingTool: get_lifecycle_duties`.
- **Positive regression:** a valid audit records a row.
- **Negative regression:** `dutyId: 'typo'` returns an explicit error and no state change.
