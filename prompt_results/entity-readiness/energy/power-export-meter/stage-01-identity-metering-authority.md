# Stage 01 — Identity and metering authority — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `POWER_EXPORT_CENTS_PER_KWH=8`, `POWER_BUY_CENTS_PER_KWH=8` | `engine/power-system.ts:48,51` |
| source-verified: `ENERGY_GRID_EXPORT_SHARE=0.5`; technologies only solar/wind | `engine/diversified-enterprises.ts:280,77` |
| source-verified: `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport` exported | `engine/power-system.ts:369,441,464` |
| source-verified: status tools expose metered balance from state | `tools/registry/operations.ts:1027`; `diversification.ts:558-562` |

## Full implementation trace

**Public tool/action.** `get_power_status` (`tools/registry/operations.ts:996`) and `get_enterprise_status.energySiteStatus` (`tools/registry/diversification.ts:540-563`) are the read surfaces; there is no `power export` field-conversion tool and no purchasable meter asset. `ENERGY_TECHNOLOGIES = ['solar','wind']`.

**Schema/registration/exposure.** One entry per tool name in `TOOL_REGISTRY`, provider-visible; no placeholder. The meter is a field on `extendedSystems.power` (`exportMeterKwh`, credit/total, sequence, last export year/day).

**Availability/reachability.** Status is phase `*`; settlement is phase `M/A/E` and requires a positive metered balance.

**Handler → engine → scheduler/Night.** `settleEnergyContracts` computes `exportKwh = round(kwhGenerated × 0.5)` and calls `creditPowerExportMeter` (`diversified-enterprises.ts:795-883`); Night power handling runs through `advancePowerNight`.

**Persisted state/invariants.** Meter kWh, credit sequences and year/day stamps persist; integer kWh and cents.

**Observation/ledger/NAV.** Balance disclosed by status and observation; cash posted by settlement. The power-continuity NAV factor is neutral with no exporter credit.

## Conclusion

Identity is a state-owned meter fed by solar/wind settlement, not a purchasable asset. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
