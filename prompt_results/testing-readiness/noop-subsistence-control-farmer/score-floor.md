# Score floor

Checks NAV holding vs forced-liquidation bases, reproducibility and that the no-op score is not accidentally positive.

## Documented intent
- `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md` (baselines/gates).

## Current source / artifact
- Reference baseline seeds 1–3 are all `profitable:false`; opening NAV 35,181,000¢. `[committed-artifact]`.
- `check-reference-year.ts` defines `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` and uses it only to check that the `profitable` flag matches the sign of `profitCents`; it cannot fail a loss-making year. `[source-verified]` (`scripts/check-reference-year.ts:20–63`).

## Finding
- **NP-4 (still open, Medium):** no positive-profit floor exists; the fixture is now current, so the control is comparable but not a profitability claim. `[source-verified]`, `[committed-artifact]`.

## Resolved
- Earlier F-01/F-02 "drifting baseline / missing grain-sale fix" claims: **resolved** in this tree (fixture regenerated and driver hashes reproduce). `[committed-artifact]`.

## Verdict
Reproducible negative floor: **pass**. Profitability floor: **absent by design**.
