# Stage 2 - Evidence authority

Goal: `ecosystemEvidenceValid` rejects hand-built `practiceVerified` or `loggedActions` flags and stale dated records.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | verification tool binds caller `fieldId`/`loggedActions`/`practice` to operations-log rows | committed-artifact |
| Reachable | pass | needs an enrolled record and evidence object | committed-artifact |
| Executed | pass | `ecosystemEvidenceValid(evidence, record, state)` requires non-empty field id and actions, `practice === record.practice`, a real field, `record.acres <= field.acres`, and each action present in the operations log with `filedByAgent` and matching `targetId` (`src/farmbench/engine/ecosystem-markets.ts:201-227`) | source-verified |
| Effective | **partial** | the operations-log match ignores `yearIndex`/`day`, so a record filed in a previous crop year satisfies a current-year claim; and `requiredActionsForPractice` falls back to `['plant']` (or a keyword) for an unknown practice (`:230-241`) | source-verified |
| Observable / recoverable | pass | `invalid_evidence` reason returned; no mutation | committed-artifact |
| Settled / durable | pass | rejected record is stamped `status: 'rejected'` with zero credits | source-verified (`:560-580`) |

## Trace

- Owner symbols: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (201), `#requiredActionsForPractice` (230), `#verifyEcosystemCreditsForYear` (~474).
- Invariants: one verification per crop-program-field year.
- Ledger: none at verification.

## Findings

- **ECO-01 (Medium)** practice evidence is not year-bound.
- **ECO-02 (Medium)** unknown practices fall back to a generic action set.
- See `findings-and-fixes.md`.
