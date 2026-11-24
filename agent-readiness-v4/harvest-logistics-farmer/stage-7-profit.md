# Stage 7 — Profit

A fixed-seed 365-day year must reward coordinated harvests and punish starved combines and late cancellations.

## Intended behavior

Prompt §7 and `lat.md/scoring#NAV and outcomes` require a profitable year in which coordination pays.

## What works now (source-verified)

- **HL-7 still-open (partial):** `docs/reference/scripted-year-baseline.json:18-43` 2/3 profitable (seed 1 unprofitable: −478,835 / +945,707 / +1,469,650c); `scripts/check-reference-year.ts:13,40-49` checks published flags bidirectionally against recomputed profit.

## What is broken or missing now

- **Residual:** no `harvest_logistics_year` driver/band, and the v3 "coordination has zero NAV effect / crew strictly worse" result was not re-probed. With HL-3/HL-4/HL-5 still open, starvation, straw and crew coordination still have no modeled payoff in current source.

## Exact fixes

1. Implement HL-3/HL-4/HL-5 and add a `harvest_logistics_year` reference artifact with a NAV regression; do not add a logistics bonus constant.

## v3 finding status: still-open (partial)

HL-7 — **still-open (partial)**: published flags are verified bidirectionally, but seed 1 remains unprofitable and no logistics band exists (`docs/reference/scripted-year-baseline.json:18-43`; `CHANGELOG.md:3`).

*v3 fixed-seed probes were not re-run in v4; baseline read directly from the committed artifact.*
