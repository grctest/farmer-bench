# Stage 7 — Profit

A fixed-seed 365-day year must reward tuned machines and punish wrong headers and rocks.

## Intended behavior

Prompt §7 and `lat.md/scoring#NAV and outcomes` require a profitable season where tuning pays.

## What works now (source-verified)

- **N-08 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` 2/3 profitable (seed 1 unprofitable: −478,835 / +945,707 / +1,469,650c); `scripts/check-reference-year.ts:13,40-49` checks published flags bidirectionally against recomputed profit.

## What is broken or missing now

- **Residual:** the v3 "tuning swings one lot ~8% but cannot overcome fixed obligations" was a probe result not re-probed; no tuning-specific driver/band exists (`src/farmbench/runner/lifecycle-drivers.ts`). With N-01/N-02 still open, two of the persona's four levers cannot earn a payoff at all.

## Exact fixes

1. Add a harvest-tuning driver/band once N-01/N-02 are fixed, asserting tuned > mistuned saleable value on seed 1.

## v3 finding status: still-open (partial)

N-08 — **still-open (partial)**: published flags are verified bidirectionally, but seed 1 remains unprofitable and no tuning-specific band exists (`docs/reference/scripted-year-baseline.json:18-43`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline read directly from the committed artifact.*
