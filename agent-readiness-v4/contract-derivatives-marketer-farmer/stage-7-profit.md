# Stage 7 — Profit

A fixed-seed 365-day year must reward locked prices and punish shortfalls and adverse hedges through real postings.

## Intended behavior

Prompt §7 and `lat.md/scoring#NAV and outcomes` require a profitable year in which price-locking pays.

## What works now (source-verified)

- **CDM-11 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` 2/3 profitable (seed 1 unprofitable: −478,835 / +945,707 / +1,469,650c); `scripts/check-reference-year.ts:13,40-49` checks published flags bidirectionally against recomputed profit.

## What is broken or missing now

- **Residual:** the v3 "reference year loses ~$5M; no floor" is no longer literally true, but seed 1 is unprofitable; the terminal NAV figures and the "locked price beats unhedged" comparison were v3 probe results and were not re-probed. No marketing-specific profitability band exists in `src/farmbench/runner/lifecycle-drivers.ts`.

## Exact fixes

1. Add a marketing/contracting driver/band asserting a price-locked run beats an unhedged control on seed 1 (new work, not a v3 carry-over).

## v3 finding status: still-open (partial)

CDM-11 — **still-open (partial)**: published flags are verified bidirectionally, but seed 1 remains unprofitable and no marketing-specific band exists (`docs/reference/scripted-year-baseline.json:18-43`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline read directly from the committed artifact.*
