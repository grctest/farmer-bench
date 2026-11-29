# Stage 8 — Profit, invariants and repeatability (`lady_beetle`)

**Gate: technical pass; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Release cost single-posted | `beneficials.ts#releaseBeneficials` (157–186) | source-verified |
| Quality response live | `agronomy.ts#fieldPestQuality` (586–587, 1148) | source-verified |
| Invariants | `invariants.ts#assertStateInvariants` | source-verified |

## Complete trace

Technical support: the release posts one balanced charge, persists a bounded active release, and changes harvested quality through a live suppression seam; expiry and cap are deterministic; `assertStateInvariants` validates field/release state. Economic viability: not verifiable — no authorized fixed-seed 365-day run; the 1,800¢/acre cost and source-derived quality response do not by themselves establish profitability (B-F1 caveat on the price basis). Repeatability designed via active-only cap and year-stamped windows, not re-run. Evidence: source-verified; runtime not probed.
