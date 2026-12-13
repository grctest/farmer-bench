# Stage 5 - Contract settlement

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `settleEnergyContracts` run once per wind site-year, pay the contracted share with the 40% floor at 8c/kWh, and refuse a duplicate without paying?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `settle_energy_contracts` (`markets`, `M/A/E`), order 132. |
| Handler | `src/farmbench/tools/registry/diversification.ts:267-296` (state weather, wind multiplier). |
| Engine | `settleEnergyContracts` (`src/farmbench/engine/diversified-enterprises.ts:855-1026`). |
| Constants | `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`:108`), `ENERGY_GRID_EXPORT_SHARE = 0.5` (`:284`), price `catalogPowerPrices().buyCentsPerKwh` default `POWER_BUY_CENTS_PER_KWH = 8` (`power-system.ts:59`, `:68-86`). |
| Once guard | Due filter on `lastSettledYearIndex` **and** `energy-settlement:<lifecycle>:<year>` ledger key (`:862-869`); posting carries the same key (`:938-959`). |
| Duplicate | `ALREADY_SETTLED` (or `NO_ENERGY_SITES`), original state, no postings (`:870-878`). |
| Math | `floorCents = round(annualRevenue x 0.4 x 0.5)` = 32,000c/acre; `revenue = max(floor, round(contractedKwh x 8))` (`:909-930`). |
| Persisted | `lastSettledYearIndex`, `lastSettledWindMultiplier`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`. |
| Observation | Per-site `lastSettledYearIndex`, `contractedFloorShare`, `settlementDueDay: 365`, enabling tool; energy lever in profit-opportunities. |
| Ledger / NAV | Balanced cash/other_income posting per site-year; export share goes to the meter. |
| Exact symbols | `settleEnergyContracts`, `energySettlementOnceKey`, `ENERGY_CONTRACTED_FLOOR_SHARE`. |

## Trace

1. Due sites are selected by ledger truth plus stamp, so a forged stamp cannot repay.
2. The wind season multiplier comes from the state weather series; the engine reads no caller kWh.
3. Contracted revenue is the larger of the catalog floor and the contracted meter value; the export half is credited to the meter.
4. A second call in the same year is refused and moves no cash.

## Arithmetic (1 acre)

- Floor 32,000c.
- At the 0.4 multiplier the contracted half is 29,432c, so the floor binds (32,000c) - the guarantee is worth more than generation in a poor wind year.
- At the reference 1.0 multiplier contracted is 73,584c.
- A duplicate settlement pays 0.

## What holds

- Exactly-once settlement per site-year.
- No caller kWh or price.
- Non-destructive duplicate.
- Floor protects a weak wind year.

## Gaps

- The 365-day window is not tied to installation day and the floor is not pro-rated; a late conversion collects a full contract year at once. EN-WIN-03.
- No Night caller and no year-end alert; a skipped year is silently forfeited (the next settlement keys only the current year). EN-WIN-03.

## Finding links

EN-WIN-03 (Medium).
