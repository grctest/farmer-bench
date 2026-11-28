# Stage 2 — Evidence authority

**Verdict:** Partially functional. The live verification path binds evidence to a real field, agent-filed actions and record acres, but evidence carries no date and one helper still accepts shape-only evidence (F101-02/F101-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Live state-bound check | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState:336`, `#ecosystemEvidenceValid:174` (with `state`) | source-verified | pass |
| Reject forged loggedActions | `ecosystemEvidenceValid:191-199` requires each action to match a real `operationsLog` entry (`filedByAgent`, same action, same field) | source-verified | pass |
| Evidence recency | `src/farmbench/engine/verification.ts#PracticeEvidenceRecord:563-567` has only `action`/`targetId`/`filedByAgent` — no `yearIndex`/`day` | source-verified | **F101-02** |
| Shape-only helper | `ecosystem-markets.ts#verifyEcosystemCreditsForYear:300-305` calls `ecosystemEvidenceValid(input.evidence, input.record)` **without** `state` | source-verified | **F101-03** |
| Live tool builds evidence from state | `advanced-systems.ts:1542-1558` — caller fields are re-validated against the log | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** verify tool requires a real record and program; evidence fields are optional but re-validated.
- **Effective:** hand-built `practiceVerified`/`loggedActions` cannot pass the live path; the shape-only helper is safe only because the live path pre-checks.
- **Observable/recoverable:** failure reasons (`invalid_evidence`, `no_filed_practice`, `already_verified_this_year`) are specific and non-destructive.
- **Settled/durable:** no credit issued on rejection; records unchanged.
- **Repeatable/economical:** a prior-year entry can back a current-year claim (F101-02), so evidence freshness cannot be relied on in a 365-day stack.
- **Finding links:** F101-02, F101-03.
