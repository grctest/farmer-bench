# Stage 2 — Meter crediting from upstream site

## Stage question

Does `creditPowerExportMeter` get called by `settleEnergyContracts` for solar/wind with the metered kWh share, can the same kWh be credited twice, and can a caller supply kWh or share through a tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Credit is an engine helper reached through `settle_energy_contracts`. |
| Reachable | Pass | source-verified | A converted site that settles credits the meter. |
| Executed | Pass | source-verified | Called on the settlement path. |
| Effective | Pass | source-verified | `exportMeterKwh` increases by `round(kWh × 0.5)`. |
| Observable | Pass | source-verified | `exportKwh` returned; meter visible in status. |
| Settled & durable | Pass | source-verified | Persisted with a sequence stamp. |
| Repeatable | Pass | source-verified | One credit per site per year. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Share applied | `settleEnergyContracts` line 820 | source-verified | `Math.round(kwhGenerated × ENERGY_GRID_EXPORT_SHARE)`. |
| Meter credited | lines 907-909 | source-verified | `creditPowerExportMeter(settledState, exportKwh)` when > 0. |
| No double credit from settlement | once-per-year guard 773-785 | source-verified | A second same-year settlement pays/credits nothing. |
| Sequence increments | `creditPowerExportMeter` line 537 | source-verified | `exportCreditSequence + 1`. |
| No public direct credit tool | registry search | source-verified | Neither `creditPowerExportMeter` nor `creditStandalonePowerSurplus` is a tool; the latter is advisory (diversification.ts 545-552). |
| Caller kWh/share ignored | export handler 107-109; settlement handler has no kWh args | source-verified | Confirmed. |

## Trace

`settle_energy_contracts` → `settleEnergyContracts` → per-site kWh → export share → `creditPowerExportMeter` → `extendedSystems.power.exportMeterKwh += round(exportKwh)`, `exportCreditSequence += 1` → returned state.

## Source-verified specifics and gaps

- The meter consumes the site's persisted settlement, not a caller label (source-verified).
- One credit per site per year is guaranteed by the year guard; the sequence stamp lets a later credit re-open settlement (stage 4).
- No gap in this stage.
