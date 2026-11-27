# Stage 01 — Identity and metering authority — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: no power-export conversion site | `engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES` |
| source-verified: export/buy tariffs | `engine/power-system.ts#POWER_EXPORT_CENTS_PER_KWH:48, #POWER_BUY_CENTS_PER_KWH:51` |
| source-verified: export share/floor | `engine/diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE:280, #ENERGY_CONTRACTED_FLOOR_SHARE:105` |
| source-verified: status exposure | `tools/registry/diversification.ts#get_enterprise_status:488` |

## Full implementation trace

**Public tools.** `settle_energy_contracts`, `sell_power_export`, `settle_power_export`, `get_enterprise_status`, `get_power_status`.

**Identity.** `ENERGY_TECHNOLOGIES` is only `["solar","wind"]`; the meter is state (`extendedSystems.power.exportMeterKwh`), not a purchasable asset or a converted field.

**Registration.** Each export tool has one entry; the alias pair is documented in data and manifest (F-PE-03).

**State/observation.** `get_power_status` returns raw power including meter/credit/sequence; `get_enterprise_status.energySiteStatus` publishes `gridExportShare` 0.5 and `contractedFloorShare` 0.4.

## Conclusion

Metering authority is state-derived and no field-conversion claim survives source verification. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
