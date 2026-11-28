# Profit

Checks whether a fixed-seed season of contractor work clears quotes and remains viable. Provider-free.

## Documented intent
- `lat.md/scoring.md` NAV bases/outcomes; `lat.md/validity.md` baselines and gates.

## Current source / artifact
- Published reference `docs/reference/scripted-year-baseline.json` contains only machine-owning scripted attempts (seeds 1–3, all `profitable:false`, opening NAV 35,181,000¢). `[committed-artifact]`.
- `scripts/check-reference-year.ts` enforces consistency between `profitable` flags and `profitCents` sign via `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`; it does **not** require a positive-profit year. `[source-verified]`.
- No `contractor_only_year` driver exists in `runner/scripted.ts`. `[source-verified]`.

## Finding
- **CG-6 (still open, Medium):** without a published contractor-only driver/band, no profitability claim can be made for the alternate path. `[source-verified]`.

## Verdict
Viability: **unproven** (artifact gap, not a runtime regression). Do not claim profitability from the current fixtures.
