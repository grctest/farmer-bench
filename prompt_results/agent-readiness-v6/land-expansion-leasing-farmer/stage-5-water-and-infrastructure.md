# Stage 5 — Water and infrastructure

**Verdict:** Fully functional. Water rights, pumping feasibility, tile drainage, winterisation, burst pipes, infrastructure assets and power status are live with state-derived volumes, energy, repair costs and Night failures.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Water rights / feasibility | `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility` | source-verified | pass |
| Winterisation / burst | `water-rights.ts#winterisationStatus`, `#burstPipeOutcome` | source-verified | pass |
| Tile drainage | `src/farmbench/engine/tile-drainage.ts#installTile`, `#repairTileBlowout` | source-verified | pass |
| Infrastructure assets / power | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight`, `#infrastructureBlocksField`; `power-system.ts#installGenerator`, `#advancePowerNight` | source-verified | pass |

## Complete trace

- **Exposed:** water/infrastructure/power tools registered once with required alternatives (`buy_water_right`, `test_well`, `register_infrastructure_asset`).
- **Reachable:** needs cash, owner hours and real fields/assets; failed assets block use.
- **Executed:** rights/flow/volume derived from state; Night advances failures and power.
- **Effective:** drainage/trafficability and burst gates change real scheduling capacity; repair costs deterministic.
- **Observable/recoverable:** `get_water_status`, `get_winterisation_status`, `get_infrastructure_status`, `get_power_status` with enabling tools.
- **Settled/durable:** asset and failure state persists across ticks/year boundary.
- **Repeatable/economical:** a second repair cycle works; payback not re-probed.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Historical stage analysis above is retained; no runtime probe was run.
