# Stage 6 - Export meter and power

**Verdict: Fully functional** (share, price, once-only posting, grid gate, lien gate). The standing-receivable friction is EN-WIN-04.
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the 50% export share, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport` and `sell_power_export` post the same metered truth once, with no caller override and no cash while the grid is down?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `sell_power_export` (132.4) and alias `settle_power_export` (132.5) (`src/farmbench/tools/registry/diversification.ts:298-321`). |
| Handler | `settlePowerExportTool` (`:99-144`): echoes `priceCents`, `tariffCentsPerKwh`, `exportKwh`; lien gate over `power_export` and every site id (`:82-95`). |
| Engine | `creditPowerExportMeter` (`src/farmbench/engine/power-system.ts:524-565`); `powerExportQuoteCents` (`:596-616`); `settlePowerExport` (`:634-759`). |
| Upstream | `settleEnergyContracts` credits `round(kwhGenerated x 0.5)` only (`diversified-enterprises.ts:909`, `:1008-1011`). |
| Once key | `power-export-settlement:<year>:<sequence>` (`:619-624`), checked `:672-694`, posted `:705-718`; meter zeroed only on success (`:738`). |
| Grid gate | `!power.gridUp` -> `GRID_DOWN`, meter and cash intact (`:661-671`); tool maps to `PRECONDITION_FAILED` (`diversification.ts:133-138`). |
| Persisted | Meter, cumulative exports/credits, year/day stamps, credit sequence - invariant-checked (`invariants-extra.ts:351-391`). |
| Observation | `get_power_status` (`operations.ts:874-944`): export quote, grid share, settlement day, last export day, enabling tool; observation `energyExport` slice (`observe-views.ts:1346-1357`). |
| Ledger / NAV | Balanced cash/other_income posting at the engine export tariff. |
| Exact symbols | `ENERGY_GRID_EXPORT_SHARE`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `POWER_EXPORT_CENTS_PER_KWH`. |

## Trace

1. Contract settlement credits the meter with the wind site's export share; no other production caller exists (`creditStandalonePowerSurplus` is advisory with no tool caller).
2. The quote prices the meter at the default 8c/kWh export tariff.
3. Settlement refuses a down grid, a replayed sequence, or an empty meter, then posts once and zeroes the meter.
4. The meter survives outages, storms and enterprise retirement.

## What holds

- No double pay of one metered credit (ledger key beats a forged stamp).
- Caller price/kWh args ignored and echoed.
- Outage refuses without minting; lien blocks without touching cash.
- Meter fields invariant-bounded.

## Gaps

- Standing receivable with no settlement prompt (EN-WIN-04).
- `get_power_status` names the alias `settle_power_export` rather than the canonical `sell_power_export` (both registered; folded into EN-WIN-11).
- `catalogPowerPrices` has no production caller supplying a catalog (EN-WIN-10).

## Finding links

EN-WIN-04 (Medium), EN-WIN-10 (Low), EN-WIN-11 (Low).
