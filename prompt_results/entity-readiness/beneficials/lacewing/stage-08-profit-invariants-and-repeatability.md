# Stage 8 — Profit, invariants and repeatability (`lacewing`)

**Gate: technical partial; economics not verifiable.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Release cost single-posted | `beneficials.ts#releaseBeneficials` (157–186) | source-verified |
| Quality response live | `agronomy.ts#fieldPestQuality` (586–587, 1148) | source-verified |
| Lot path unreachable | BEN-02 evidence | source-verified |
| Invariants | `invariants.ts#assertStateInvariants` | source-verified |

## Complete trace

Technical support: partial. The cash release posts one balanced charge, persists a bounded active release, and changes harvested quality through a live suppression seam; expiry/cap are deterministic. But BEN-02 removes the persisted input-lot path from the agent's reach, and BEN-07 leaves provenance unexposed. Economic viability: not verifiable — no authorized fixed-seed 365-day run; 2,200¢/acre and source-derived quality response do not establish profitability (BEN-01 basis caveat). Repeatability designed via active-only cap and year-stamped windows, not re-run. Evidence: source-verified; runtime not probed.
