# Conservation-lease farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — all four tools, annual cash posting, duties, clawbacks, Night breach detection and status views are live; however the published NAV bucket is excluded from NAV total, partial-acre easements do not stop planting, and a cash-poor breacher pays no clawback. Economic viability: **Not verifiable** by source alone.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

Scope: annual land enterprises only (conservation easement, hunting lease). Crop production, energy conversion and land purchase/sale are out of scope except where an enrollment changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Fully functional |
| 2 | Enrollment | stage-2-enrollment.md | Partially functional |
| 3 | Cropping stop | stage-3-cropping-stop.md | Not functional for partial acres |
| 4 | Notices and duties | stage-4-notices-and-duties.md | Partially functional |
| 5 | Termination and expiry | stage-5-termination-and-expiry.md | Partially functional |
| 6 | Opportunity cost | stage-6-opportunity-cost.md | Partially functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Current symbol owners
`engine/land-enterprises.ts`: `LAND_ENTERPRISES:33`, `publishedLandEnterpriseBands:53`, `enrollLandEnterprise:132`, `terminateLandEnterprise:289`, `honourLandEnterpriseDuty:357`, `advanceLandEnterpriseNight:422`, `sweepExpiredLandEnterprises:250`, `landEnterpriseAlerts:513`, `landEnterpriseStatusView:600`, `landEnterpriseNavBucket:640`. Night caller `engine/events.ts:655`. Registry `tools/registry/land-enterprises.ts:19`. NAV assembly `engine/scoring.ts:596,678,680-702`.
