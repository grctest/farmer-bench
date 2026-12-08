# Cherry orchard block (`cherry`) readiness audit

Entity: one `cherry` perennial block (Cherry orchard; 1000 chill hours; dormant 355–65;
thin 105–165; bearing age 5; 2,000,000¢/acre establishment; 10,000 lb/acre at 90¢/lb).

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed** (no dispatcher probe authorised).

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).
Enhancement pass counts: 5 confirmed / 1 corrected / 0 invalidated / 0 new (CH-A re-graded Medium -> Low).

- **Technical support: Partially functional.** Establishment, paid pruning/thinning, persisted
  block state, harvest gating, fruit-lot minting, sale, NAV structure and removal all exist and
  are wired to live registry tools (`src/farmbench/tools/registry/perennial-blocks.ts:137-590`).
  Gaps: the profile `chillHours` is dead data, the prune once-per-year guard follows the calendar
  year rather than the wrap-around dormant season, and the block is worn by the generic structure
  wear pass.
- **Economic result: Not monetisable inside one 365-day run, by design.** With `bearingAgeYears: 5`
  a block established in year 0 cannot bear until year 4 (`perennial-blocks.ts:863-864`), so a
  single-season run is a capital/NAV play only. This is honestly disclosed by
  `get_perennial_profiles` (`noMonetizationPath`, `inHorizonSaleOutlet: null`) and by
  `perennialPaybackAlerts` (`observe-alerts.ts:1007-1035`). Multi-year repayment is plausible but
  not proven by one seed.

## Documents

- [stage-01-03-identity-establishment-training.md](stage-01-03-identity-establishment-training.md) — stages 1–3
- [stage-04-pruning.md](stage-04-pruning.md) — stage 4
- [stage-05-06-bearing-yield.md](stage-05-06-bearing-yield.md) — stages 5–6
- [stage-07-08-harvest-sale.md](stage-07-08-harvest-sale.md) — stages 7–8
- [stage-09-10-nav-alerts.md](stage-09-10-nav-alerts.md) — stages 9–10
- [stage-11-12-failures-repeatability.md](stage-11-12-failures-repeatability.md) — stages 11–12
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 · High 0 · Medium 1 · Low 5 (CH-A re-graded Medium -> Low in the enhancement pass; CH-06 is the canonical owner of the wear/NAV caveat, which supersedes apple-orchard L-08)
