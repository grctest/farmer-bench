# Stage 6 — Monetization and NAV

**Current state: works.**

Every diversified revenue path posts cash: agritourism gross, ancillary/custom work (even when capped), energy-contract settlement, biogas revenue, and digestate as a nutrient return rather than a cash sale. Structures (energy/digester) enter NAV and the forced-liquidation haircut (`src/farmbench/engine/scoring.ts`); the decommission liability posts to `accounts_payable` and enters both NAV bases via `outstandingObligationsCents` (`src/farmbench/engine/diversified-enterprises.ts:396-412`). Energy/digester settlement is stamped once per year. Benchmark profitability is now 2/3 (seed 1 unprofitable at −478,835¢; seeds 2–3 +945,707/+1,469,650¢) with published flags verified bidirectionally against recomputed profit (`docs/reference/scripted-year-baseline.json:16-44`; `scripts/check-reference-year.ts:40-55`). Source/artifact-verified, runtime not re-probed.
