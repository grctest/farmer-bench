# Stage 6: Opportunity cost — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — payment is engine-derived from acres and catalog bands; foregone cropping only approximated by fractional scaling.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Payment state-derived | `Math.round(acres * profile.annualPaymentCentsPerAcre)` `:168-170`; no caller price argument | source-verified | pass |
| Bands published | `publishedLandEnterpriseBands` `:53-71`, returned on unknown kind `(registry:33-42)` and in status `:607` | source-verified | pass |
| Croppable acres disclosed | `croppingAcresForLandEnterprise` `land-enterprises.ts:24-28`, status `:613-625` | source-verified | pass |
| Restriction truth caller-proof | `LAND_ENTERPRISES.restrictsCropping` constant `:33-50`; no caller override | source-verified | pass |
| Enrolled acres still plantable | F2 | source-verified | gap |

## Complete trace
- **Economics**: $65/acre easement vs $25/acre hunting lease, 20% early clawback, 20% breach clawback (bounded by cash).
- **NAV**: `landEnterpriseNavBucket` `scoring.ts:596` computes contracted annual value as a haircut bucket, but `assembleNav.total` `scoring.ts:680-702` omits the bucket (F1) — not double-counted with cash, but not reflected in total NAV.
- **Observation**: `get_profit_levers` relevance `landEnterpriseOpportunityRelevance` `:655-665`.
