# Stage 8: Settlement and evidence

## What lands where

| Value | Where it lands | Source | Evidence |
| --- | --- | --- | --- |
| Manual credit payment | `cash` + `other_income` | `tools/registry/advanced-systems.ts:1828-1844` | source-verified |
| Auto credit payment | `cash` + `other_income` | `engine/ecosystem-markets.ts:696-708`; `engine/financial-lifecycle.ts:262-278` | source-verified |
| Clawback | `fines` debit / `cash` credit | `tools/registry/programs.ts:1232-1249` | source-verified |
| Buyer/processor standing | reputation record | `tools/registry/programs.ts:1258-1266` | source-verified |
| NAV value | scoring ecosystem bucket (0.5 haircut) | `engine/scoring.ts:814-815, 843` | source-verified |
| Expiry notice | `notices` | `engine/ecosystem-markets.ts:711-756` | source-verified |

## Verdict for the stage

**Partially functional.** A fixed-seed 365-day year can show real credit cash, a scored NAV value before settlement, a real clawback with standing loss, and expiry notices. There is no double-payment between manual and automatic paths. The remaining friction is the observation slice hiding the quote/evidence, and two auto-settlement paths with different valuation authorities. Source-derived under seed 42, current ruleset, "standard diversified farm", 365 days; not runtime-probed.
