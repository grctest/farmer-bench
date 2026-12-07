# Stage 1 — Identity and metering authority

## Stage question

Is there no `power export` conversion technology or purchasable meter asset, and are `POWER_EXPORT_CENTS_PER_KWH`, `POWER_BUY_CENTS_PER_KWH`, `ENERGY_GRID_EXPORT_SHARE`, `creditPowerExportMeter`, `powerExportQuoteCents` and `settlePowerExport` real in `power-system.ts`, with status exposing the metered balance from state?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `sell_power_export` and alias registered once each; status tools registered. |
| Reachable | Pass | source-verified | No prerequisite; the meter is state on `extendedSystems.power`. |
| Executed | Pass | source-verified | `settlePowerExport` is the shared engine for both tool names. |
| Effective | Pass | source-verified | Quote/settle read `exportMeterKwh`. |
| Observable | Pass | source-verified | `get_power_status` returns the `power` record and `exportQuote`. |
| Settled & durable | Pass | source-verified | Meter and totals persist on `PowerState`. |
| Repeatable | Pass | source-verified | Sequence guard. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| No `power export` technology | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` line 80 | source-verified | Only `solar`, `wind`. |
| No meter asset kind | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` 161-175 | source-verified | No meter. |
| Export price 8¢ | `power-system.ts#POWER_EXPORT_CENTS_PER_KWH` line 52 | source-verified | Exact. |
| Buy price 8¢ | `#POWER_BUY_CENTS_PER_KWH` line 55 | source-verified | Exact. |
| Export share 0.5 | `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE` line 284 | source-verified | Exact. |
| Meter credit helper | `#creditPowerExportMeter` 503-544 | source-verified | Adds rounded kWh, bumps sequence. |
| Quote helper | `#powerExportQuoteCents` 575-595 | source-verified | State meter × tariff. |
| Settlement helper | `#settlePowerExport` 598-719 | source-verified | Posts once. |
| Status exposes balance | `operations.ts#get_power_status` 858-889 | source-verified | `power` includes `exportMeterKwh`; `exportQuote` repeats it. |

## Trace

`get_power_status` → `state.extendedSystems.power` → `powerExportQuoteCents(state)` → `catalogPowerPrices` → published 8¢/8¢ defaults → `data.exportQuote`, `data.gridExportShare`, `data.settlementDueDay`, `data.lastExportDay`.

## Source-verified specifics and gaps

- The meter is financial state, never a field conversion or a purchasable asset (source-verified).
- No gap in this stage.
