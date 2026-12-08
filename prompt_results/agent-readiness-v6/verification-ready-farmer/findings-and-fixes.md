# Findings and fixes

Ranked. Source-verified in the current tree. No source modified.

## V-A (High) — Chain-duty evidence is not scoped to the year or field

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/chain-audit.ts:100-114` (`dutyEvidenceFor`), consumed at `:138-146`.
- **Why:** a duty is accepted as `complete` if **any** completed work order ever matched its operation/tool names. There is no `yearIndex` or field check, so year-1 completed work can mark the same duty complete in year 2, and a completed order on one field can satisfy a duty inspected on another. `traceable` (`:94-98`) then gates traceability-dependent sales, so stale evidence can clear a compliance gate.
- **Exact fix:** scope `dutyEvidenceFor` to `order.dueYearIndex/year` (or completion year) equal to `state.clock.yearIndex` and, where the duty names a field, to the inspected field. Add an explicit `evidenceYearIndex` to the record.
- **Positive regression:** a duty completed in year 1 is reported `missing` in year 2 until year-2 work completes.
- **Negative regression:** current-year completed work on the named field still records `complete` and `traceable` becomes true when all duties are current.
- Re-verified: `chain-audit.ts:100-114` (no year/field predicate), `:138-146` (persisted status derives from any-time evidence), `:41-91` (report reads the latest record per duty with no year filter), `:94-98` (`traceable` = all duties complete). Source-verified.
- Fix assessment: Valid as written; a record-level `evidenceYearIndex` also lets `chainAuditReport` treat a prior-year row as `missing` without deleting history.

## V-B (Medium) — Outcome retention can erase an open issue and grant clean-audit credit

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/verification.ts:689` (`MAX_VERIFICATION_OUTCOMES`), `:786-788` (slice), `:858-912` (`verificationFieldsFor`), `:916-918` (`cleanAuditCreditCents`).
- **Why:** outcomes are capped at 200 by dropping the oldest. `auditReady` inspects only the retained list; once an `ISSUE_FOUND` record is evicted, `openIssue` and the `every PASS` test can become true, and the 5000c clean-audit credit may post even though the issue was never resolved.
- **Exact fix:** before evicting, collapse per `(workOrderId, checkKind)` to the latest record and keep unresolved issues pinned; or compute `auditReady` from a persisted per-order summary that is not subject to raw-record eviction. Require an explicit `reworkComplete` before an issue leaves the audit-ready computation.
- **Positive regression:** 210 passed checks followed by one open issue keep `auditReady=false` and post no credit.
- **Negative regression:** after a rework re-check with `reworkComplete=true`, the credit posts once.
- Re-verified: `verification.ts:689` (cap 200), `:786-788` (oldest dropped by `slice`), `:745-754` (`currentVerificationOutcomes` reads only retained rows), `:868-912` (`openIssue` and `every PASS` over retained rows), `:916-918` (credit derived from `auditReady`). Source-verified.
- Fix assessment: Valid as written; pinning unresolved issues is the smaller change, a persisted summary is the more robust one.

## V-C (Low) — Caller-filed log claim survives only for direct engine-API callers

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/verification.ts:305-315` (`evaluateVerificationCheck`), `scheduler.ts:784-804`.
- **Why:** `claimedRecorded` is evaluated only when `input.state === undefined`. The public `verify_field` handler always passes `state` (`scheduler.ts:803`), so unbound manual log rows cannot satisfy the check there. The function is re-exported through `src/farmbench/public/engine-core.ts:225`, so embedders calling it without state can still be fooled by `loggedActions.includes(action)`.
- **Exact fix:** remove the `claimedRecorded` fallback entirely and require a bound `workOrderId`, or make `state` a required parameter.
- **Positive regression:** calling the exported helper without state and with a manual `spray` row yields `missing_record:spray`.
- **Negative regression:** a completed, auto-logged order still passes.
- Re-verified: `verification.ts:305-315` (`claimedRecorded` only when `state === undefined`), `scheduler.ts:780-804` (`state` passed), `public/engine-core.ts:223-228` (re-export). Also `operations-log.ts:199-222`: a caller can bind a manual row only to an existing work order whose operation matches the filed action, so the public path is not caller-forged. The prior High `V-01` claim is therefore not supported at the public tool surface; the residual is the direct-engine-caller fallback (this Low).
- Fix assessment: Valid as written.

## [INVALIDATED] V-D (Low) — Invalid chain-audit input is a silent no-op

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/chain-audit.ts:127-137` (`recordChainAudit`).
- **Why:** an unknown `chainId`/`dutyId` or an `evidenceTool` not in `duty.toolNames` returns the unchanged state. The tool therefore reports... the registry returns whatever the engine returns; no error code reaches the agent, so a mistyped duty looks like a successful filing.
- **Exact fix:** return a discriminated error (`UNKNOWN_CHAIN_DUTY`, `EVIDENCE_TOOL_NOT_VALID`) that the foundation tool maps to a tool code and `enablingTool: get_lifecycle_duties`.
- **Positive regression:** a valid audit records a row.
- **Negative regression:** `dutyId: 'typo'` returns an explicit error and no state change.
- **Invalidated (enhancement pass):** the public `record_chain_audit` handler validates `dutyId`, `chainId` and `evidenceTool` against the published registry and returns `VALIDATION_ERROR` with the allowed values before calling the engine (`foundation.ts:1110-1162`), so no invalid input reaches `recordChainAudit` through the tool. The silent no-op remains only for direct engine callers (`chain-audit.ts:131`, `:136`), which return the unchanged state. The tool-surface claim is no longer true; the residual engine-API gap is Low and is covered by the same scoping note as V-C.

## New findings (enhancement pass)

## NEW-01 - Low - source-verified

- **Severity:** Low (response readout can contradict persisted compliance state).
- **File/symbol:** `src/farmbench/tools/registry/foundation.ts:1143-1147`, `:1164-1181`; `src/farmbench/engine/chain-audit.ts:138-146`, `:148-182`.
- **Why:** the handler echoes the requested `status` in its response, but `recordChainAudit` can persist a different one: requested `complete` without matching completed evidence is stored as `missing` (`chain-audit.ts:138-146`), and `waived` without a note is stored as `missing` (`:139-143`). The response's `record` is `records.at(-1)`, but a same-day duplicate is replaced in place at `duplicateIndex` (`:148-182`), so after filing duty X, then Y, then X again, the returned record is Y's, not X's. An agent reading the response can believe a duty is complete when `get_chain_audit` will report missing.
- **Exact fix:** have `recordChainAudit` return the persisted record (or its id) alongside the state, and echo `record.status` as `status` (or rename the echo to `requestedStatus`) instead of reading `records.at(-1)`.
- **Positive regression scenario:** filing `complete` for a duty with completed evidence returns `status: 'complete'` and the matching record id.
- **Negative regression scenario:** filing `complete` without evidence returns `status: 'missing'` (not `complete`), and filing X, Y, X returns X's updated row rather than Y's.

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
| --- | --- | --- | --- |
| V-A | High | Confirmed | `chain-audit.ts:94-98`, `:100-114`, `:138-146` |
| V-B | Medium | Confirmed | `verification.ts:689`, `:745-754`, `:786-788`, `:868-918` |
| V-C | Low | Confirmed | `verification.ts:305-315`; `scheduler.ts:780-804`; `operations-log.ts:199-222`; `engine-core.ts:225` |
| V-D | Low | Invalidated (tool surface) | `foundation.ts:1110-1162`; residual `chain-audit.ts:131,136` |
| NEW-01 | - | New (Low) | `foundation.ts:1143-1147,1164-1181`; `chain-audit.ts:138-182` |

Counts: confirmed 3, corrected 0, invalidated 1, new 1. Runtime not re-probed; every disposition is source-verified.
