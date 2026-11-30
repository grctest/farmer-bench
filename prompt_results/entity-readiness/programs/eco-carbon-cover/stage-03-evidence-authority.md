# Stage 3 — Evidence authority (`eco-carbon-cover`)

**Bottom line: PASS (now-fixed).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `verify_ecosystem_credits` (`advanced-systems.ts:1667-1687`) schema: `recordId` required, optional `fieldId`/`field_id`, `loggedActions`, `practice`; no `practiceVerified` field. |
| Reachable | PASS | Resolves record from `state.ecosystemMarkets.records` and program from catalog (`:1690-1706`). |
| Executed | PASS | Calls `verifyEcosystemCreditsFromState(state, { record, program, evidence })` at `:1713-1721`; result replaces the record (`:1723-1734`). |
| Effective | PASS | `ecosystemEvidenceValid(evidence, record, state)` (`:349-355`) requires field existence, `record.acres <= field.acres`, and every logged action to match a machine-filed `operationsLog` row on that field (`:174-200`); `ecosystemFieldPracticeEligible` re-checks field/practice (`:356-370`). |
| Observable | PASS | Returns `accepted`, `reasons` (`REJECTED` on failure), and the verified/rejected record (`:1735-1743`). |
| Settled | PASS | Verification writes `creditsIssued`, `creditUnit`, `settlementQuoteCents` (`ecosystem-markets.ts:271-283,315-328`). |
| Repeatable | PASS by source | `verifyEcosystemCreditsForYear` returns the same record when `lastVerificationYearIndex === input.yearIndex` (`:306-308`), preventing a second credit issue in one year. |

**Now-fixed.** Hand-built `practiceVerified` or `loggedActions` flags cannot mint credits: the tool ignores any such extra key (closed schema) and the engine reads persisted operations-log evidence. The prompt premise of an unwired `verifyEcosystemCreditsFromState` is resolved.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **evidence authority**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EC-01 (No one-enrollment-per-field/season dedupe) EC-02 (No cross-program acre-year stacking gate) EC-03 (Short-term term keeps catalog 10-year permanence). No runtime provider or full test suite was run.
