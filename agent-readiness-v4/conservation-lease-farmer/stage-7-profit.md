# Stage 7 — Profit (v4)

**Works now (context improved).** Enrollment/duty/termination post real balanced ledger entries and move cash (`src/farmbench/engine/land-enterprises.ts:172-205,280-296,427-446`). The reference baseline `docs/reference/scripted-year-baseline.json` now enforces a published floor (`scripts/check-reference-year.ts`, `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`): seeds 2/3 are profitable (+945,707c / +1,469,650c) and seed 1 is −478,835c. `lat.md/validity-evidence.md:11` records that a higher calibrated floor still needs external cost/yield data.

**Still-open (CL-06).** `NavBreakdown` (`src/farmbench/engine/scoring.ts:36-67`) and `FORCED_LIQUIDATION_HAIRCUTS` (`:533-551`) have no land-enterprise/lease-receivable bucket, so an enrollment is valued only as its one-time cash credit; the annual income stream and obligation are invisible to NAV. On seed 1 the easement still cannot lift the run out of the red. No NEW/regressed profit defect.

**Fix.** Add a land-enterprise receivable bucket to NAV and `NavBreakdownSchema` (`src/farmbench/runner/results.ts:74`); leave the profitability floor to the external calibration decision.
