# Mite-seasonality farmer - environmental readiness audit

Audit of FarmBench Varroa seasonality and treatment for a honey-focused apiary: mite pressure
should track warm brood-rearing months and treatment must be effective, guarded and consequential.

## Fixed evidence setup

- Seed `42`, current ruleset, "standard diversified farm", 365 days.
- Runtime: **not re-probed** (no provider, dispatcher probe, tests, check chain or lat CLI).

## Overall verdict

**Partially functional.** Mite growth is genuinely seasonal, treatment knocks mites down and
imposes a real 56-day withdrawal, forced treatment condemns standing honey and docks standing, mite
load feeds colony health and winter loss, and condemned honey is blocked from sale with a recovery
tool. The remaining problems are observability and threshold consistency: the mite alert ignores
season, four different mite thresholds are used across the alert, tool, health and winter-risk
paths, and the tool never publishes a forward threshold-day projection.

**Technical result:** the treatment loop works; the advisory layer is inconsistent.
**Economic result:** not re-probed; no fixed-seed profitability claim is made.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).
Re-derived against current `src/farmbench`: 3 findings confirmed, 1 corrected (F39-3 scope), 0
invalidated, 1 new (NEW-01, Low). Mite growth, treatment, withdrawal, condemnation and sale-block
mechanics re-verified in source; runtime not re-probed. See
[verification.md](verification.md#enhancement-pass).

## Stages

1. [Orientation](stage-1-orientation.md)
2. [Mite growth](stage-2-mite-growth.md)
3. [Treatment](stage-3-treatment.md)
4. [Forced treatment](stage-4-forced-treatment.md)
5. [Colony impact](stage-5-colony-impact.md)
6. [Sale](stage-6-sale.md)
7. [Profit](stage-7-profit.md)

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs read

`lat.md/livestock.md`, `lat.md/precision-agronomy.md`, `lat.md/weather.md` and the other non-test
`lat.md` pages, plus the root `README.md`.
