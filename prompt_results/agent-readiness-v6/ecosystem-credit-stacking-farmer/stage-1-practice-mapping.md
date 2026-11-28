# Stage 1 — Practice mapping

**Verdict:** Partially functional. All three programs load with distinct catalog practices and enrollment rejects mismatches, but verification collapses `cover_crop`, `nutrient_management` and `habitat_strip` to the same `plant` action, so one filed action can substantiate all three claims (F101-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Three distinct practices | `src/farmbench/catalog/data/ecosystem-markets/programs.json` (cover_crop / nutrient_management / habitat_strip) | source-verified | pass |
| Enrollment distinctness | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible:89`, `#ecosystemEnrollmentRecord:134` | source-verified | pass |
| Verification action mapping | `ecosystem-markets.ts#requiredActionsForPractice:203-208` — spray/ipm→`spray`, harvest→`harvest`, **all others→`plant`** | source-verified | **F101-01** |
| Evidence check at verification | `src/farmbench/engine/verification.ts#evaluatePracticeEvidence:574`; `ecosystem-markets.ts#ecosystemFieldPracticeEligible:211` | source-verified | **F101-01** |

## Complete trace

- **Exposed:** enroll/verify tools registered once (`advanced-systems.ts:1385,1514`; `programs.ts:776`); no shadow.
- **Reachable:** enrollment requires `program.practice === practice` and eligible crop; distinctness is enforced here.
- **Executed:** live verify calls `verifyEcosystemCreditsFromState` → `ecosystemFieldPracticeEligible` → `evaluatePracticeEvidence`.
- **Effective:** `requiredActionsForPractice` returns `['plant']` for all three practices, so a single agent-filed `plant` entry on the field passes all three evidence checks. No per-field per-year cross-program guard exists in `verifyEcosystemCreditsFromState:336-388`.
- **Observable/recoverable:** reasons like `no_filed_practice` are specific; no `practice_action_mismatch` code exists.
- **Settled/durable:** records persist; payment dedupes per program-year.
- **Repeatable/economical:** a second season re-enrolls; the one-action/three-credit exploit is economically material (F101-01).
- **Finding link:** F101-01.
