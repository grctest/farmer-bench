# Stage 1 — Practice mapping

Verdict: **Partially functional** (distinct program practices, but distinct evidence actions are not enforced).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits` — exactly one registration each (source-verified) |
| Reachable | Pass | Programs load from `catalog/data/ecosystem-markets/programs.json` with practices `cover_crop`, `nutrient_management`, `habitat_strip` (source-verified) |
| Executed | Pass | `ecosystemEnrollmentRecord` calls `ecosystemPracticeEligible` and rejects a mismatched practice (`engine/ecosystem-markets.ts:132`) (source-verified) |
| Effective | Fail | `requiredActionsForPractice` (`engine/verification.ts:203`) maps all three practices to `['plant']` (no 'spray'/'ipm'/'harvest' token), so one plant action backs all three (source-verified) |
| Observable/recoverable | Pass | `get_ecosystem_markets` discloses records and status (source-verified) |
| Settled/durable | Pass | Distinct `programId` and unique record ids; payment derived per program (stage 3) |
| Repeatable/economical | Not verifiable | No fixed-seed run; stacking exploit is source-derivable |

## Trace

`catalog/data/ecosystem-markets/programs.json` defines `eco-carbon-cover` (`carbon`, `cover_crop`, price 1800), `eco-water-quality` (`water_quality`, `nutrient_management`, price 900), and `eco-biodiversity` (`biodiversity`, `habitat_strip`, price 2200). `ecosystemPracticeEligible` (`engine/ecosystem-markets.ts:89`) requires `program.practice === practice` plus crop eligibility, so a record cannot name another program's practice. However `ecosystemFieldPracticeEligible` (`:213`) builds required actions with `requiredActionsForPractice` (`:203`): all three practice tokens fall through to `['plant']`. `evaluatePracticeEvidence` (`engine/verification.ts:572`) then accepts the same `plant` log entry for each of three records. Finding **F101-01 (High)** is recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
