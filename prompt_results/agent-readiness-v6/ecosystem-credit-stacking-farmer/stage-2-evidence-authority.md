# Stage 2 — Evidence authority

**Verdict:** Partially functional. The live verification path binds evidence to a real field, agent-filed actions and record acres, but evidence carries no date and one helper still accepts shape-only evidence (F101-02/F101-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Live state-bound check | `ecosystem-markets.ts#verifyEcosystemCreditsFromState:336`, `#ecosystemEvidenceValid:174` (with state) | source-verified | pass |
| Reject forged loggedActions | `ecosystemEvidenceValid:191-199` requires each action to match a real operations-log entry (agent-filed, same field) | source-verified | pass |
| Evidence recency | `verification.ts#PracticeEvidenceRecord:563-567` — no `yearIndex`/`day` | source-verified | **F101-02** |
| Shape-only helper | `ecosystem-markets.ts#verifyEcosystemCreditsForYear:303` calls `ecosystemEvidenceValid(evidence, record)` without `state` | source-verified | **F101-03** |
| Live tool builds evidence from state | `advanced-systems.ts:1561-1572` revalidates caller fields against log | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** verify tool requires real record/program; evidence fields optional but revalidated.
- **Effective:** hand-built `practiceVerified`/`loggedActions` cannot pass the live path; the shape-only helper is safe only because the live path pre-checks.
- **Observable/recoverable:** failure reasons (`invalid_evidence`, `no_filed_practice`, `already_verified_this_year`) specific and non-destructive.
- **Settled/durable:** no credit issued on rejection; records unchanged.
- **Repeatable/economical:** a prior-year entry can back a current-year claim (F101-02), so evidence freshness cannot be relied on in a 365-day stack.
- **Finding links:** F101-02, F101-03.

## Renewal (current source)

Renewed 2026-11-30: F101-02/03 open — no evidence recency and a shape-only verify path. Current symbols: `requiredActionsForPractice`, `verifyEcosystemCreditsFromState`, `certificationEvidenceCorroborated`, `recordLoanDefaultConsequences`. Historical stage analysis above is retained.
