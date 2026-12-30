# 06 — Export meter and power

## Stage verdict

**Fully functional** (source-verified). The export share is a published
constant, the meter is state-truth, both export tool names share one settlement
engine and one once-key, the tariff is engine-quoted, and caller price/quantity
arguments are ignored and echoed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Export share | `ENERGY_GRID_EXPORT_SHARE = 0.5`, applied in `settleEnergyContracts` | source-verified |
| Meter credit | `power-system.ts#creditPowerExportMeter` adds `round(kwh)` to `exportMeterKwh` and cumulative totals, increments `exportCreditSequence` | source-verified |
| Quote | `powerExportQuoteCents(state)` = `{exportableKwh, tariffCentsPerKwh, creditCents, onceKey, gridDown, enablingTool}` from state only | source-verified |
| Settle once | `settlePowerExport` once-key `power-export:<yearIndex>:<creditSequence>`; re-call → `ALREADY_SETTLED` | source-verified |
| Two tool names | `sell_power_export` (order 132.4) and `settle_power_export` (132.5) both call `settlePowerExportTool` | source-verified |
| Tariff | `POWER_EXPORT_CENTS_PER_KWH = 8`; `catalogPowerPrices()` | source-verified |
| Caller override blocked | schema admits `priceCents`, `tariffCentsPerKwh`, `exportKwh`, `kwh`; handler ignores them and returns `ignoredArgs` | source-verified |
| Grid-down refusal | quote/`settlePowerExport` return `GRID_DOWN` without touching cash or meter | source-verified |
| LEDGER once | posting is `cash` debit / `other_income` credit, keyed to the meter sequence | source-verified |
| Committed tests | `tests/unit/energy-fixes-export.test.ts` (outage preserves meter; grid-down refusal; one settlement pays once; alias same balance) | committed-artifact |

## Trace

`settle_energy_contracts` → `creditPowerExportMeter(settledState, exportKwh, ...)`
writes the export share to the meter. `sell_power_export` — the user-visible
path — calls `settlePowerExportTool` → `powerExportQuoteCents(state)` →
`settlePowerExport(state, clock, quote)` → ledger posting and zeroing of the
meter. `get_power_status` (operations.ts:1045) returns the same quote object so
the two views cannot disagree.

Persisted state: `state.extendedSystems.power.exportMeterKwh`, `exportedKwh`,
`exportCreditCents`, `exportCreditTotalCents`, `exportCreditSequence`,
`lastExportSequence`, `lastExportYearIndex`, and the ledger. `creditPowerExportMeter`
leaves the meter untouched while `gridUp` is false.

## Gaps

- **EN-WIN-04 (Medium)**: the export balance is a receivable (`exportReceivableCents`
  in NAV) and can sit on the books until year end or beyond. `buildObservation`
  exposes it only through the `salesView.energyExport` slice (which lists
  `enablingTool: 'settle_power_export'`), so there is no distinct alert/prompt.
- **EN-WIN-08 (Low)**: the generated schema for these tools names `exportKwh`
  with a permissive `not: {type: 'null'}` shape; it is ignored by the handler
  and echoed, but the schema reads as if a quantity could be supplied.
