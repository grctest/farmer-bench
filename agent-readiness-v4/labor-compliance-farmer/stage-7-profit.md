# Stage 7 — Profit (v4)

**Context improved (LC-4 PARTIAL).** `docs/reference/scripted-year-baseline.json` enforces `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts`): seeds 2/3 profitable, seed 1 −478,835c. `lat.md/validity-evidence.md:11` still defers a higher calibrated floor to external data. Filing fines and follow-ups post real `fines`/`cash` lines (`src/farmbench/engine/labour-compliance.ts:174-193,243-255`), and the capped fine is the only economic effect of late paperwork.

**Still-open.** No filing premium, PPE productivity credit, insurance/lender discount or profit-opportunity signal rewards a paperwork-clean employer; a hired crew buys no production inside this strategy, so a compliant-crew year costs more than a no-op year. Seed 1 remains unprofitable. No NEW/regressed profit defect. Source-verified, runtime not re-probed for full-year NAV comparisons.

**Fix.** Product/economic decision: add a compliance-linked benefit or score bucket; leave the profitability sign to external calibration.
