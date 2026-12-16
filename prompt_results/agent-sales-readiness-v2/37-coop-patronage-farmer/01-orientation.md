# Stage 1 — Orientation

Question: do observation and finance reads expose membership, equity balance and patronage due?

## What works

- **source-verified** `get_coop_equity` returns equity, haircut value, shares, haircut pct and rejoin cooldown; caller `equityCents`/`haircutPct` are ignored (`src/farmbench/tools/registry/finance.ts:2075-2110`).
- **source-verified** Observation publishes the co-op slice with `valueCents: coopEquityValueCents(coop.equityCents)` (`observe.ts:4560`) and the delivery buyer `coop_contract` standing.
- **source-verified** Scheduled capital calls are ordinary scheduled items and appear in the payable/upcoming views; the finance tool `coop_capital_call` reports outstanding calls and deferral counts.
- **source-verified** The co-op failure state (`failedYearIndex`) and standing penalties are persisted and visible.

## What is missing for an agent

- **source-verified** Patronage *due* is not shown before day 365: the eligible bushels and expected split are computed only inside `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:81-87`). An agent cannot plan around the year-end distribution.
- **source-verified** The 50/50 split and 15% haircut constants are not echoed in the observation slice.

Fix: publish `eligibleBushels`, `projectedPatronageCents` and the split in the co-op readout.
