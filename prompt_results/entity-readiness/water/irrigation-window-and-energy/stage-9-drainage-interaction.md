# Stage 9 — Drainage interaction

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

Drainage and irrigation mutate the same field-water state, so over-irrigation and blocked drainage compound rather than cancel silently.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `tileDrainageForSoilWater` supplies the same soil water the right irrigates | `engine/tile-drainage.ts#tileDrainageForSoilWater` (230–246); live caller `agronomy-field-weather.ts:312` → `soil.ts#updateSoilWithFlux` | source-verified | Pass |
| Blowout ×0.15, blocked outlet ×0.25 | `#effectiveDrainageCoefficientMmPerDay` (185–203) | source-verified | Pass |
| `drainedWaterloggingFactor` relief | `#drainedWaterloggingFactor` (294–331); live callers `agronomy.ts:1823`, `spatial-nutrients-spray-health.ts:457` | source-verified | Pass |
| `drainageTrafficabilityGain` | `#drainageTrafficabilityGain` (368–381); used by `pondDepthMmForField` (276–287) | source-verified | Pass |
| `setDrainageOutlet` / `setOutletBlocked` via `manage_water_ops` block/unblock | `water-operations.ts#setDrainageOutlet:727`, `tile-drainage.ts#setOutletBlocked:171`, tool `tools/registry/water-operations.ts:325` | source-verified | Pass |
| `controlledDrainageRetention` modulates retention | `water-operations.ts#controlledDrainageRetention:794` (documented Night path) | source-verified | Pass |
| `repair_tile` (not `repair_tile_blowout`) | `tools/registry/infrastructure.ts` repair_tile entry; agronomy queues `repair_tile` work order | source-verified | Pass |

## Complete trace

- **Exposed:** `manage_water_ops` (block/unblock/set drainage), `get_drainage_status`, `repair_tile`, `install_tile` (field-work), all registered once. Live tool-name note honoured: tile repair is `repair_tile`.
- **Reachable:** `setOutletBlocked` asserts field-drainage bounds; block/unblock require a real field id. `get_drainage_status` reads installed tile condition/capacity from persisted state.
- **Executed:** the field-weather/soil settlement calls `tileDrainageForSoilWater` with current `waterMm` and `fieldCapacityMm`, and `soil.ts#updateSoilWithFlux` is the sole writer of tile drainage to soil water. Blowout, a blocked outlet, controlled retention, tile condition and failed ditch/culvert asset service all derate the effective coefficient before that write.
- **Effective:** an over-irrigated field that is also blocked/blown drains less, so soil water stays nearer field capacity, waterlogging relief falls and trafficability reopens later; the same water pool feeds irrigation settlement (`applyIrrigateCompletion:1905–1993`) and yield stress. The two systems compound through one persisted field-soil record.
- **Observable and recoverable:** `get_drainage_status` publishes condition, effective capacity and storm blowout odds; `manage_water_ops` can unblock; a queued `repair_tile` work order has an actionable activation path. Blowout notices are once per field (`weather.md` docs) and repair prices from persisted drainage state.
- **Settled and durable:** drainage coefficient, outlet state, tile condition and soil water persist and are invariant-checked; no separate "drainage water" pool exists to desynchronise from irrigation.
- **Repeatable and economical:** `setOutletBlocked` is idempotent by field; controlled retention is a bounded seam; the standard Night path hardcodes neutral yard-runoff so defaults stay byte-identical.

Finding raised at this stage: none.
