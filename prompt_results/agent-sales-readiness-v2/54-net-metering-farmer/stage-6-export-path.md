# Stage 6 - Export path

Persona move: "I have a generator/energy site - how do I sell surplus power back to the grid, and what do I actually get?"

Docs consulted: `lat.md/enterprise-economics.md#Diversified enterprises`, `lat.md/enterprise-economics.md#Final energy settlement guards`, `lat.md/enterprise-economics.md#Energy lifecycle`, `lat.md/machinery-labor.md#Automation and energy entities`, `lat.md/land-water.md#Farm utilities`.

## The tool map (dispatcher search result)

There **is** a grid-export tool family, not an absence:

| Tool | Domain / phase | What it does |
|---|---|---|
| `convert_field_to_energy` (`src/farmbench/tools/registry/diversification.ts`, `:187-256`) | markets, `M/A/E` | Converts an empty field to a solar/wind site; capital is paid up front |
| `settle_energy_contracts` (`:258-296`) | markets, `M/A/E` | Settles a year of metered energy: posts contracted revenue to cash and credits the export meter |
| `sell_power_export` (`:299-308`) | markets, `M/A/E` | Canonical metered-export settlement |
| `settle_power_export` (`:310-320`) | markets, `M/A/E` | Registered alias, same `settlePowerExportTool` |
| `get_power_status` (`operations.ts`, `:973-1043`) | operations, `*` | Quote, meter, tariff, settlement day, standalone surplus |
| `refuel_generator` (`infrastructure.ts`, `:754-830`) | machinery, `M/A/E` | Fuels the backup generator |
| `report_grid_outage` (`operations.ts`, `:930-971`) | operations, `*` | Opens/extends an outage |

## What works

- `settlePowerExport` (`src/farmbench/engine/power-system.ts`, `:632-757`) is a real settlement: it derives the exportable kWh from `state.extendedSystems.power.exportMeterKwh` (`:607-610`), prices it at `POWER_EXPORT_CENTS_PER_KWH = 8` (`:57`), refuses during an outage with `GRID_DOWN` while leaving the meter intact (`:656-669`), refuses a replay with `ALREADY_SETTLED` from the ledger once key `power-export-settlement:<year>:<creditSequence>` plus the sequence stamp (`:620-626`, `:670-692`), and posts `cash` debit / `other_income` credit (`:703-716`). It zeroes the meter and accumulates `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents` and last-export stamps (`:717-746`).
- The export meter is credited from real generation at the annual settlement: `settleEnergyContracts` computes `exportKwh = round(kwhGenerated * ENERGY_GRID_EXPORT_SHARE)` (`src/farmbench/engine/diversified-enterprises.ts`, `:963`, share 0.5 at `:283`), pays the contracted share as cash (`:993-1013`) and calls `creditPowerExportMeter(settledState, exportKwh)` (`:1059-1065`; meter writer `power-system.ts`, `:524-565`).
- Both export tools are lien-gated on `power_export` and every energy-site id - `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (`:82-95`) - so pledged collateral cannot be cashed out.
- The grid-down rule is enforced: "settlePowerExport requires a live grid, not merely a usable generator" (`enterprise-economics.md#Energy lifecycle`; code `:656-669`).

## What is broken or missing

1. **Only energy sites can credit the meter, and only at day 365.** `ENERGY_SETTLEMENT_DAYS = 365` (`diversified-enterprises.ts`, `:280`); `settleEnergyContracts` refuses with `NOT_DUE` when `clock.day < 365` (`:920-932`), and the only caller of `creditPowerExportMeter` is that settlement (`:1064`; the other writer, `creditStandalonePowerSurplus`, has no caller - F54-M1). In a 365-day season the meter can exist only on the final day, so the agent has exactly one day of `M/A/E` rounds to settle and sell.
2. **No automatic settlement.** Neither `settleEnergyContracts` nor `settlePowerExport` is called by any Night pass (repository-wide search: tool handlers only). An agent that ends day 365 without calling both tools receives nothing - there is no fallback.
3. **The meter is not in NAV.** `PowerState.exportMeterKwh` (`power-system.ts`, `:40-41`) is not read by `computeNav`/`forcedLiquidationNav`/`computeDetailedNav` (no reference in `scoring.ts`), and there is no receivable account for it. Unsold export is invisible to the score and is simply lost at season end.
4. **Standalone generator surplus cannot be exported.** `standalonePowerSurplusKwh` caps a hypothetical surplus (`power-system.ts`, `:568-586`) but `creditStandalonePowerSurplus` (`:589-595`) has no caller. `get_power_status` advertises `enablingTool: 'settle_power_export'` for it (`operations.ts`, `:1031-1038`), and `get_enterprise_status` says `creditTool: 'sell_power_export'` while also saying there is no public settlement tool (`diversification.ts`, `:544-551`). Calling the advertised tool with no energy site returns `NO_POWER_EXPORT` pointing at `settle_energy_contracts` (`power-system.ts`, `:693-701`).
5. **It is not net metering.** Export is a fixed 50% of generated kWh, not generation minus farm load; on-farm consumption is never netted (irrigation posts its own `utilities` debit, automation load has no kWh charge).
6. **No buyer, standing or receivable.** The posting is `other_income`; there is no counterparty in `reputation.ts#COUNTERPARTY` for power, so buyer standing never moves.

## Fix

- Credit the export meter continuously (per settlement or per Night) instead of only at day 365, and carry `exportMeterKwh` as a NAV receivable (or auto-settle at the year rollover) so value cannot vanish.
- Auto-settle energy contracts and export at the Night of day 365 (or on year rollover) as a backstop, with a notice naming the tools if manual action is still required.
- Either implement a standalone-surplus settlement (`creditStandalonePowerSurplus` behind a once key) or remove the `enablingTool`/`creditTool` hints and say plainly that only converted energy sites can export.
- Net farm consumption against generation before computing the export share.

## Evidence summary

- Works: `settlePowerExport` -> `sell_power_export`/`settle_power_export`; `settleEnergyContracts` -> `creditPowerExportMeter`; lien gate; grid-down refusal.
- Gap: day-365-only credit, manual settlement, meter not NAV, standalone surplus dead, fixed export share, no counterparty.
