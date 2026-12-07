# Stage 6 — Export meter and power

## Stage question

Does the 50% export share reach a state-owned meter, and do `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport` and `sell_power_export` post the same metered truth once, without caller authority over kWh or price?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_power_export` and its registered alias `settle_power_export` each have exactly one entry. |
| Reachable | Pass | source-verified | Needs a meter balance; otherwise `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` with enabling tool. |
| Executed | Pass | source-verified | Both names share `settlePowerExportTool`. |
| Effective | Pass | source-verified | Quote and settlement read `exportMeterKwh`; cash posts at 8¢. |
| Observable | Pass | source-verified | `get_power_status` publishes `exportQuote`, share, due day, last export day. |
| Settled & durable | Pass | source-verified | Meter zeroed, `exportedKwh`, `exportCreditTotalCents`, sequence and day stamped. |
| Repeatable | Pass | source-verified | Per-year/sequence guard; a new credit re-opens settlement. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Export share 0.5 | `#ENERGY_GRID_EXPORT_SHARE` line 284; applied line 820 | source-verified | Confirmed. |
| Meter credited by contract settlement | `settleEnergyContracts` lines 907-909 call `creditPowerExportMeter(settledState, exportKwh)` | source-verified | Confirmed. |
| Meter credit increments a monotonic sequence | `power-system.ts#creditPowerExportMeter` line 537 | source-verified | Confirmed. |
| Quote reads state meter | `#powerExportQuoteCents` lines 575-595 | source-verified | `exportMeterKwh` from state, tariff from catalog/published. |
| Settlement reads the same quote | `#settlePowerExport` line 621 | source-verified | Confirmed. |
| No caller kWh/price | handler ignores `priceCents`, `tariffCentsPerKwh`, `exportKwh` and echoes them | source-verified | diversification.ts lines 107-109. |
| Books once | guard lines 635-655; ledger lines 666-678; meter zero line 698 | source-verified | Confirmed. |
| Grid-down gate | line 624 calls `powerAvailable(state)` | source-verified | **Gap:** a generator can satisfy `powerAvailable` while `gridUp` is false (finding EN-SOL-01). |
| Alias and canonical share one engine | lines 100-145, 299-322 | source-verified | Confirmed. |

## Trace

Upstream `settle_energy_contracts` → `settleEnergyContracts` → `creditPowerExportMeter(state, exportKwh)` → `PowerState.exportMeterKwh += round(kwh)`, `exportCreditSequence += 1`.
Downstream `sell_power_export`/`settle_power_export` → `settlePowerExportTool` → `powerExportQuoteCents(state)` → `powerExportLienBlock(state)` (`lienSaleGuard` over `power_export` and every site id) → `settlePowerExport(state, clock)` → `powerAvailable` gate → sequence/duplicate guard → `NO_POWER_EXPORT` guard → `postLedgerEntry(cash debit / other_income credit)` → meter reset, totals stamped → dispatcher `assertLeverageState` (power fields) → `get_power_status` observation.

## Source-verified specifics and gaps

- The meter is state-owned financial state, not a purchasable asset: `ENERGY_TECHNOLOGIES` is only `['solar','wind']` and `INFRASTRUCTURE_ASSET_KINDS` has no meter (source-verified). No claim that the meter is a converted field survives.
- `creditStandalonePowerSurplus` has no public settlement tool; `get_enterprise_status` explicitly labels it advisory (diversification.ts lines 545-552), matching the docs.
- `powerAvailable` returns true during an outage when an automatic-transfer generator with fuel covers the installed automation load (`power-system.ts` lines 215-224). `settlePowerExport` therefore does not enforce a live grid in that configuration. The committed test `tests/unit/energy-fixes-export.test.ts` "F-03 settlement with the grid down is refused" uses `generatorKw: 0`, so it does not cover the generator-present case (committed-artifact).
- Meter fields `exportMeterKwh`, `exportCreditSequence`, `lastExportSequence`, `exportCreditTotalCents` are not validated by `assertLeverageState` (only outage days, generator kW/fuel) or `assertDiversifiedState` (finding EN-SOL-08, Low).
