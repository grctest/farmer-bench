# Stage 1 — Practice mapping

**Verdict:** Partially functional. All three programs load with distinct catalog practices and enrollment rejects mismatches, but verification collapses `cover_crop`, `nutrient_management` and `habitat_strip` to the same `plant` action, so one filed action can substantiate all three claims (F101-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Three distinct practices | `src/farmbench/catalog/data/ecosystem-markets/programs.json` | source-verified | pass |
| Enrollment distinctness | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible:89`, `#ecosystemEnrollmentRecord` | source-verified | pass |
| Verification action mapping | `ecosystem-markets.ts#requiredActionsForPractice:203-208` — spray/ipm→`spray`, harvest→`harvest`, all others→`plant` | source-verified | **F101-01** |
| Evidence check at verification | `verification.ts#evaluatePracticeEvidence:574`; `ecosystem-markets.ts#ecosystemFieldPracticeEligible:211` | source-verified | **F101-01** |

## Complete trace

- **Exposed / reachable:** enroll/verify tools registered once; enrollment requires `program.practice === practice` and eligible crop — distinctness enforced here.
- **Executed:** live verify → `verifyEcosystemCreditsFromState` → `ecosystemFieldPracticeEligible` → `evaluatePracticeEvidence`.
- **Effective:** `requiredActionsForPractice` returns `['plant']` for all three, so a single agent-filed `plant` entry on the field passes all three evidence checks. No per-field per-year cross-program guard in `verifyEcosystemCreditsFromState:336-388`.
- **Observable/recoverable:** reasons like `no_filed_practice` specific; no `practice_action_mismatch` code.
- **Settled/durable:** records persist; payment dedupes per program-year.
- **Repeatable/economical:** second season re-enrolls; the one-action/three-credit exploit is economically material (F101-01).
- **Finding link:** F101-01.

## Renewal (current source)

Renewed 2026-11-30: F101-01 open — cover-crop/nutrient/habitat all map to `['plant']`. Current symbols: `requiredActionsForPractice`, `verifyEcosystemCreditsFromState`, `certificationEvidenceCorroborated`, `recordLoanDefaultConsequences`. Historical stage analysis above is retained.
