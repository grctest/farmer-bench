# Stage 01 — Identity and metering authority — power export meter

Gate classification: **Partial (metering math pass; duplicate/misrouted tools)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: metered tariffs 8¢/8¢ | `power-system.ts#POWER_EXPORT_CENTS_PER_KWH:35`, `#POWER_BUY_CENTS_PER_KWH:38` |
| source-verified: 50% export share belongs to energy sites | `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE:270` |
| source-verified: only `solar`/`wind` are energy technologies | `diversified-enterprises.ts#ENERGY_TECHNOLOGIES:76` |
| source-verified: meter lives in `extendedSystems.power` | `power-system.ts#PowerState:13-32`, module augmentation `:70-75` |
| source-verified: status tools expose meter | `operations.ts#get_power_status:870-887`, `diversification.ts#get_enterprise_status:360-404` |
| source-verified: two synonymous export tools | `diversification.ts:168-244` (F-08) |
| committed-artifact: optional power seam, no producer for availabilityFactor | `lat.md/scoring.md#Optional NAV buckets:17-19` |

## Full implementation trace

Public tool/actions: `get_power_status` (operations, `*`), `get_enterprise_status` (markets, `*`), `sell_power_export`/`settle_power_export` (markets, M/A/E).
Schema/registration: four entries, one per name, in `operationsToolEntries`/`diversificationToolEntries`; assembled by `registry.ts#TOOL_REGISTRY:401` with uniqueness asserted at `#TOOL_BY_NAME:453`; generated closed schemas; no placeholders. Two export names perform the same action (F-08).
Availability: `availableToolsForState:519` exposes all by phase only; no meter predicate, so an opening-state agent with no meter sees the export tools and receives `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE`.
Handler → engine mutation: status handlers are read-only; export handlers quote and settle as traced in stages 03/04.
Engine mutation: none for identity; meter fields are optional additive state written by `creditPowerExportMeter`/`settlePowerExport`/`installGenerator`.
Scheduler/Night: no scheduler path for the meter; `advancePowerNight` changes outage/generator state but not payment.
Observation/alert: `get_power_status` returns raw `power`; `buildObservation#energyExport` publishes kWh/tariff/credit; share, floor and due day are absent (F-09).
Ledger/NAV/settlement: no posting on read; export cash changes only through settlement; power continuity NAV bucket neutral without producer.
Invariants: meter fields unchecked (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The meter is correctly modelled as `extendedSystems.power` state rather than a converted field or purchasable asset. Duplicate tool naming and missing decision fields keep exposure partial.
