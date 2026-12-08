# Strawberry planting block (`strawberry`) readiness audit

Entity: one `strawberry` perennial block (Strawberry planting; 400 chill hours; dormant 340–60;
thin 90–150; bearing age 1; 600,000¢/acre establishment; 14,000 lb/acre at 110¢/lb). It is the only
perennial that can bear inside a 365-day horizon, and its yield/price are tagged
`FAST_BEARING_PERENNIAL_PROVISIONAL`.

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Establishment, prune/thin, the one-year bearing gate,
  graded harvest, provisional marking, sale, NAV structure and removal are all wired to live tools
  (`src/farmbench/tools/registry/perennial-blocks.ts:137-590`). Gaps: `chillHours` is dead data, the
  profile's `realizableValueCentsPerAcre` is computed on the *unhaircut* basis while the actual lot is
  haircut 50%, and the prune once/year guard is not season-aligned.
- **Economic result: In-year sale is possible but unverified/marginal.** Per acre, first-year gross is
  ≈14,000 lb × 110¢ × factor ≈ 1.41M¢ at factor 0.92, halved by the provisional haircut to ≈0.71M¢,
  against 600,000¢ establishment plus annual care. The band is a plan estimate, not a sourced trial;
  one seed does not establish profitability.

## Documents
- [stage-01-03-identity-establishment-training.md](stage-01-03-identity-establishment-training.md)
- [stage-04-pruning.md](stage-04-pruning.md)
- [stage-05-06-bearing-yield.md](stage-05-06-bearing-yield.md)
- [stage-07-08-harvest-sale.md](stage-07-08-harvest-sale.md)
- [stage-09-10-nav-alerts.md](stage-09-10-nav-alerts.md)
- [stage-11-12-failures-repeatability.md](stage-11-12-failures-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts
Critical 0 · High 0 · Medium 5 · Low 3

## Enhancement pass
Verdict: **Partially functional** (unchanged; no stage verdict changed). All 7 original findings
re-verified against current source: 7 confirmed, 0 corrected, 0 invalidated, 1 new (`NEW-01`,
Medium). Counts: 7/0/0/1. Runtime not re-probed; every disposition is source-verified.
