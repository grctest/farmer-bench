# Stage 8 - Profit

Question: does a fixed-seed 365-day layer and/or broiler cycle reconcile feed, bedding,
health, predation, labor and sale revenue to cash, receivables, inventory and NAV, and does a
second cycle hold invariants without treating reference profitability as persona evidence?

## Evidence matrix

| Item | Basis | Source | Evidence |
| --- | --- | --- | --- |
| Layer purchase price | 350c/head | `catalog/data/animals/animals.json` layer row | source-verified (catalog) |
| Broiler purchase price | 400c/head | same, broiler row | source-verified (catalog) |
| Layer daily eggs | 0.85 units/head | `daily_product_units_per_head` | source-verified (catalog) |
| Egg price | 320c/dozen | `catalog/data/products/livestock.json` eggs | source-verified (catalog) |
| Feed value | 30c/kg nominal | `src/farmbench/engine/livestock-reserves.ts:64` | source-verified |
| Layer feed | 0.11 kg/head/day | catalog layer row | source-verified (catalog) |
| Manure handling | 1c/head/Night | `src/farmbench/engine/livestock-constants.ts` (`MANURE_HANDLING_CENTS_PER_HEAD_DAY`) | source-verified |
| Broiler market weight | 3.5 kg | `src/farmbench/engine/livestock-growth.ts:51-62` | source-verified |
| Broiler meat price | 130c/lb | `catalog/data/products/livestock.json` meat-chicken | source-verified (catalog) |
| NAV buckets | inventory/livestock at par (holding), 0.85 forced | `src/farmbench/engine/scoring.ts:1079-1130` | source-verified |
| Fixed-seed run | none | no probe authorized | not verified |

## Source-derived unit economics (arithmetic, not a run)

Layer, 100 head, one full day at catalog prices before premiums/discounts:
`egg revenue 100 x 0.85 / 12 x 320 = 2,267c`, `feed 100 x 0.11 x 30 = 330c`,
`manure 100c` -> gross margin about **1,837c/day**; setup is about **35,990c**
(purchase plus three starter days), so a naive payback is about 20 days. Bedding, health,
labor, predation loss, housing upkeep and any grade discount are excluded.

Broiler, 300 head, one 63-day cycle:
`gross meat 300 x 7.716 lb x 130c = 300,900c`, `purchase 120,000c`,
`feed 300 x 0.11 x 63 x 30 = 62,370c` -> about **118,530c per cycle** before processing
fees and mortality. The 63-day grow-out fits about five cycles in 365 days; the 2,500-head
cap and cash for each purchase are the real limits.

These are catalog-constant margins. They do not include the opening scenario's fixed
obligations (property tax, mortgage interest, leases, wages) and no fixed-seed run was made,
so **persona profitability is unproven**.

## What works

- Both enterprises have every economic input in source: purchase price, feed need and value, daily product units, product price, market weight and manure handling.
- Recurrence is structurally possible: the layer flock lives 540 days (longer than the horizon) and broilers cycle every 63 days, so a second cycle fits.
- Settlement paths (eggs, meat, cull) exist and post to the ledger, and NAV counts inventory and livestock.

## What is broken or missing

- **No fixed-seed 365-day layer/broiler-only margin exists** (the prompt's own open CHK-01): the arithmetic above is static, and no run proves a full cycle reconciles to cash, receivables, inventory and NAV.
- **The two advertised layer upgrades are net-negative** (molt, registration penalty in stages 3 and 6), so the active-management path earns less than a passive baseline flock.
- **The persona inherits the standard diversified opening state's fixed obligations** while running one enterprise; whether the chicken margin covers them is unproven and outside the narrow lens.
- **Broiler processing economics were not traced**; the meat price and payout depend on weight grade and processor capacity, which only a probe or deeper read would confirm.

## Verdict for this stage

Partially functional / economically plausible but unproven: the enterprise margin is positive on catalog constants, and there is no run evidence for the persona.

## Fixes

1. Add a fixed-seed layer-only and broiler-only regression in the harness (once authorized) that reconciles terminal cash + inventory + NAV to the opening state.
2. Make the program upgrades positive (molt reset, production bonus) so active management beats the passive baseline.
3. Publish an enterprise P&L in `get_profit_levers` for poultry after the flock exists.

## Regression scenarios

- Positive: a 365-day layer run ends with eggs sold, feed paid, and the flock still in NAV; the second cycle starts without invariant failures.
- Negative: a flock with no feed loses production/mortality and does not show a profit; a broiler cycle with a missed sale window does not beat the catalog margin.
