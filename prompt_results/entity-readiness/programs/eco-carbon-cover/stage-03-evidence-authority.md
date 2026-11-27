# Stage 3 — Evidence authority (`eco-carbon-cover`)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| State-backed verifier | `verifyEcosystemCreditsFromState(state, {record, program, evidence})` | `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState:336–388` |
| Evidence binding | `ecosystemEvidenceValid` requires field exists, `record.acres <= field.acres`, non-empty logged actions with a matching agent-filed operations-log entry and practice equal to record practice | `ecosystem-markets.ts:174–200` |
| No caller flag | `verify_ecosystem_credits` schema has `additionalProperties:false` and no `practiceVerified` property | `tools/registry/advanced-systems.ts:1520–1531` |
| One verification/year | `verifyEcosystemCreditsForYear` returns the record unchanged when `lastVerificationYearIndex === yearIndex` | `ecosystem-markets.ts:300–329` |
| Live caller | `tools/registry/advanced-systems.ts:1557` calls the state-backed verifier | source-verified |

## Complete trace

- **Tool/schema**: `verify_ecosystem_credits { recordId, fieldId?, field_id?, loggedActions?, practice? }`; unknown keys rejected at the boundary.
- **Reachability**: an enrolled record must exist; evidence is checked against persisted operations.
- **Execution**: on success the record becomes `verified` with `creditsIssued`, `settlementQuoteCents` and verification stamps; on failure `rejected` with `creditsIssued:0`.
- **Scheduler/Night**: no Night dependency at verification.
- **Persisted state/invariants**: record status/credits/quotes persisted and validated by ecosystem state invariants.
- **Observation**: handler returns `accepted`, `reasons` and the updated record.
- **Ledger/NAV**: no cash at verification; quote stored for settlement.
- **Evidence limitation**: no dispatcher probe of a hand-built `practiceVerified` claim; the schema absence is source-verified.
- **Conclusion**: all gates pass; caller-supplied `loggedActions` cannot forge evidence because each action must match the agent-filed operations log.
