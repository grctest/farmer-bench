# Stage 1 - Meter truth

The export meter must accrue only state-derived surplus kWh, and `sell_power_export` must ignore caller price and quantity arguments.

## Trace

- **Exposed.** `sell_power_export` and `settle_power_export` are two registry entries in `diversificationToolEntries` (`order` 132.4 and 132.5), both `domain: markets`, `phase: M/A/E`, sharing `settlePowerExportTool`; the alias declares `aliasOf: 'sell_power_export'`.
- **Reachable.** `availableToolsForState` is domain/phase based; both names are provider-visible through the normal registry export. Settlement needs meter kWh > 0 (`NO_POWER_EXPORT` otherwise) and a live grid.
- **Executed.** The handler reads `powerExportQuoteCents(state)`; `ignoredArgs` reports any `priceCents`, `tariffCentsPerKwh` or `exportKwh` the caller sent, and none is read. `settlePowerExport` derives kWh from `power.exportMeterKwh` and the tariff from `catalogPowerPrices` (8 cents/kWh fallback).
- **Effective.** Meter credits enter only through `creditPowerExportMeter`: `settleEnergyContracts` credits the grid-export share of state-derived generation (solar season total or wind multiplier, capacity, performance ratio, structure condition), and `creditStandalonePowerSurplus` (bounded helper, no public settlement caller) also requires a live grid. Caller kWh never reaches the meter.
- **Observable.** The response publishes `exportKwh`, `tariffCentsPerKwh`, `creditCents`, `accumulatedExportKwh`, `ignoredArgs` and the alias/canonical marker; `get_power_status` reports meter state.
- **Settled.** One ledger posting per meter credit sequence: cash debit and `other_income` credit for `creditCents`, guarded by `power-export-settlement:<year>:<sequence>`.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `sell_power_export` | `settlePowerExportTool(state,args,false)` | - | - | - | [[src/farmbench/tools/registry/diversification.ts#diversificationToolEntries]] | source-verified |
| Exposed | `settle_power_export` | same handler with `alias=true` | - | - | - | [[src/farmbench/tools/registry/diversification.ts]] | source-verified |
| Ignored args | both | `settlePowerExportTool` | none | - | - | [[src/farmbench/engine/power-system.ts#powerExportQuoteCents]] | source-verified |
| Meter source | `settle_energy_contracts` | `settleEnergyContracts` | `creditPowerExportMeter` | `exportMeterKwh`, `exportCreditSequence` | - | [[src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts]] | source-verified |
| Settlement | both export names | `settlePowerExport` | meter reset, totals | `exportedKwh`, `lastExportSequence` | cash / other_income | [[src/farmbench/engine/power-system.ts#settlePowerExport]] | source-verified |

## Result

**Fully functional.** Both names share one meter and one settlement, and no caller price or kWh is honoured. Runtime settlement was not re-probed.
