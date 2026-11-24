# Stage 7 — Profit

A fixed-seed 365-day year must reward right-rate N and punish over-application.

## Intended behavior

Prompt §2/§7 require a profitable fertility-precise season. `lat.md/scoring#NAV and outcomes` and `lat.md/validity-evidence#Baselines` treat positive NAV as the outcome.

## What works now (source-verified)

- **NM-7 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` reports seed 1 −478,835c with `profitable: false` (unprofitable), seeds 2–3 +945,707c/+1,469,650c with `profitable: true`. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` as the published-flag threshold and fails closed when a published flag disagrees with recomputed profit (`:40-55`); `lat.md/validity-evidence.md:11` and root `README.md:3,5` document the 2/3 split.

## What is broken or missing now

- **Residual (not re-probed):** the v3 comparison "150 lb N/ac costs ~$3.16k more than no-N with no NAV gain" was a fixed-seed probe result and was not re-run; no MRTN-specific driver/band exists in `src/farmbench/runner/lifecycle-drivers.ts`, so the rate-level payoff remains unproven even though whole-farm profitability is fixed.

## Exact fixes

1. Add an MRTN rate-comparison driver/band asserting a right-rate run beats both no-N and over-application on seed 1 (new work, not a v3 carry-over).

## v3 finding status: still-open (partial)

NM-7 — **still-open (partial)**: published profitability flags are now verified bidirectionally, but seed 1 remains unprofitable and no MRTN-specific band exists (`docs/reference/scripted-year-baseline.json:18-43`; `scripts/check-reference-year.ts:40-55`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline figures were read directly from the committed artifact.*
