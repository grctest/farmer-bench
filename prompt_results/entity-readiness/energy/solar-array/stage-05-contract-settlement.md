# Stage 5 - Contract settlement

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `settleEnergyContracts` run once per site-year, pay the contracted share with the 40% floor at 8c/kWh, refuse a duplicate settlement without paying, and expose an honest next step?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `settle_energy_contracts` (`markets`, `M/A/E`), order 132. |
| Handler | `src/farmbench/tools/registry/diversification.ts:267-296`. |
| Engine | `settleEnergyContracts(state, clock, weather)` (`src/farmbench/engine/diversified-enterprises.ts:855-1026`). |
| Constants | `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`:108`), `ENERGY_GRID_EXPORT_SHARE = 0.5` (`:284`); price = `catalogPowerPrices().buyCentsPerKwh` (`src/farmbench/engine/power-system.ts:68-86`), default `POWER_BUY_CENTS_PER_KWH = 8` (`:59`). |
| Once-per-year guard | Due filter: `lastSettledYearIndex !== clock.yearIndex` **and** no ledger once key `energy-settlement:<lifecycle>:<year>` (`:862-869`); posting carries the same key (`:938-959`). |
| Duplicate path | `due.length === 0` -> `NO_ENERGY_SITES` if no sites, else `ALREADY_SETTLED`, with no postings and the original state (`:870-878`). |
| Settlement math | `floorCents = round(annualRevenue x 0.4 x 0.5)`; `revenue = max(floor, round(contractedKwh x buyCents))` (`:909-930`). |
| Persisted state | `lastSettledYearIndex`, `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledConditionFactor` per site (`:977-1003`). |
| Observation / alert | `get_enterprise_status` per-site `lastSettledYearIndex`, `contractedFloorShare`, `settlementDueDay: 365`, `enablingTool: settle_energy_contracts`; profit-opportunity lever advertises the tool. |
| Ledger / NAV | Balanced `cash`/`other_income` posting per site-year; no receivable is created for the on-farm share. |
| Exact source symbols | `settleEnergyContracts`, `energySettlementOnceKey`, `ENERGY_CONTRACTED_FLOOR_SHARE`, `ENERGY_GRID_EXPORT_SHARE`, `catalogPowerPrices`. |

## Trace

1. The deposit filter selects sites not yet settled this year and without a ledger once key - ledger truth, not the site stamp alone, so a forged stamp cannot re-pay.
2. Weather totals are supplied by the tool from the state resolver; the engine never reads a caller kWh.
3. For each due site: capacity/PR from state, condition factor from the structure, `kwhGenerated = round(...)`, export share 50%, contracted share the remainder.
4. Revenue is the larger of the floor and the contracted meter value. The floor prices the catalog contract's non-export allocation, so it is monotone in generation: at zero generation the site still earns 24,000c/acre-yr, and any positive generation pays at least that.
5. Revenue posts once per site-year; the export share is credited to the export meter (not paid here).
6. A second call in the same year is refused `ALREADY_SETTLED` with no cash movement. A site converted after a settlement settles in the same year because its once key does not exist.

## Arithmetic (below/above floor, 1 acre, source constants)

- Floor = 24,000c.
- Below floor: contracted kWh below 3,000 (24,000/8) -> pays 24,000c.
- Above floor: at the anchor mean, contracted 7,446 kWh -> 59,568c.
- Zero generation: 24,000c (floor), export 0.
- Second call: 0c.

## What holds

- Exactly-once per site-year in both state stamp and ledger key.
- No caller kWh or price.
- Duplicate settlement is non-destructive.
- The floor cannot make a failed site out-earn a working one (max of a constant and an increasing function).

## Gaps

- **Ownership window is not priced.** The season sum is always days 1..365 of the weather year, independent of `installedDay`, so a site converted on day 364 settles a full contract year immediately, then settles again next year. There is no pro-rating by days owned and no requirement that a year of ownership elapsed. EN-SOL-03.
- **No deadline, Night caller or alert.** `settlementDueDay: 365` is a label: settlement is legal on any day, nothing runs it at Night, and no notice fires. A site left unsettled for a whole year silently forfeits that year's contract because the next settlement only keys the current year - there is no catch-up. EN-SOL-03.
- The prompt's `ENERGY_REVENUE_CENTS_PER_KWH` symbol does not exist; the price is the catalog-backed `POWER_BUY_CENTS_PER_KWH` default. Recorded in `verification.md` as prompt drift, not a source defect.

## Finding links

EN-SOL-03 (Medium).
