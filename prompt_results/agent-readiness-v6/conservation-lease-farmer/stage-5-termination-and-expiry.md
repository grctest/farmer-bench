# Stage 5: Termination and expiry — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — early exit and expiry release fields and cash correctly; id reuse is a gap.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Early clawback | `terminateLandEnterprise` `:289-352`, 20% `EARLY_EXIT_CLAWBACK_SHARE:77`, `INSUFFICIENT_FUNDS` `:304-306` | source-verified | pass |
| Field release | deletes `enterpriseUse`/`enrolledAcres` `:324-336` | source-verified | pass |
| Annual expiry sweep | `sweepExpiredLandEnterprises` `:250-285` removes expired and frees fields at year boundary; `enrollLandEnterprise` sweeps first `:141` | source-verified | pass |
| Re-enrollment after expiry | no duplicate guard once swept; new enrollment allowed `:151-158` | source-verified | pass |
| Scheduled-item cleanup | no scheduled land-enterprise items found in `terminateLandEnterprise` | source-verified | none found |
| ID after termination | same length+1 id reused (F3) | source-verified | gap |

## Complete trace
- **Tool**: `terminate_land_enterprise` (operations, M/A/E) with `enrollmentId/enrollment_id`.
- **Night**: expiry sweep inside `advanceLandEnterpriseNight` `:427` and at enrollment `:141`.
- **Persistence/invariants**: active enrollments bounded and unique (active-only) at `invariants-extra.ts:1599-1627`.
- **Ledger/NAV**: clawback once; no second posting at sweep.
