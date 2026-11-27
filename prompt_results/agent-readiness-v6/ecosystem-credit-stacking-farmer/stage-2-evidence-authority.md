# Stage 2 — Evidence authority

Verdict: **Partially functional** (caller forging blocked; recency not enforced).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `verify_ecosystem_credits` tool in `advancedSystemsToolEntries` (source-verified) |
| Reachable | Pass | Requires an enrolled/verified record, a program and a field (source-verified) |
| Executed | Pass | Handler at `tools/registry/advanced-systems.ts:1557` calls `verifyEcosystemCreditsFromState` (source-verified) |
| Effective | Partial | `ecosystemEvidenceValid` rejects hand-built `practiceVerified`/`loggedActions` flags via state-bound `filedByAgent` + field + action checks, but accepts prior-year entries (source-verified) |
| Observable/recoverable | Pass | `REJECTED` code with `reasons` (e.g. `invalid_evidence`, `no_filed_practice`) (source-verified) |
| Settled/durable | n/a | Verification write only |
| Repeatable/economical | Partial | `verifyEcosystemCreditsForYear` dedupes once per year but has no evidence-date guard |

## Trace

The live handler builds `evidence.loggedActions` from caller args, but `verifyEcosystemCreditsFromState` (`engine/ecosystem-markets.ts:336`) calls `ecosystemEvidenceValid(evidence, record, state)` (`:174`) which requires every action to match an `operationsLog` entry with `filedByAgent: true`, `targetId === fieldId` and `action` equal, plus a real field with `record.acres <= field.acres`. `practiceVerified: true` is injected only *after* this state-bound check. `evaluatePracticeEvidence` (`engine/verification.ts:572`) filters on `filedByAgent` and `targetId` and requires every action in `requiredActionsForPractice`, but `PracticeEvidenceRecord` (`:561`) carries only `action`, `targetId`, `filedByAgent` — `yearIndex`/`day` are dropped — so a year-0 plant entry can back a year-2 claim. `verifyEcosystemCreditsForYear` (`:300`) additionally calls `ecosystemEvidenceValid` **without** state (shape-only), a latent seam for non-live callers. Findings **F101-02 (Medium)** and **F101-03 (Low)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
