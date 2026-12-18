# Stage 9 — Drainage interaction

Verdict: **Fully functional** — over-irrigation and blocked drainage compound on the same field-water state. **source-verified**.

## Persona

Seed `7`, ruleset `standard`, tile-drained pivot field, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `tileDrainageForSoilWater` supplies depth to `updateSoilWithFlux` | `agronomy-field-weather.ts:312-327` | source-verified | pass |
| blowout ×0.15, blocked outlet ×0.25, controlled retention | `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:185-203` | source-verified | pass |
| `setOutletBlocked` single writer via `manage_water_ops block/unblock` | `tile-drainage.ts:171-177`; `water-operations.ts:304-345` | source-verified | pass |
| `drainedWaterloggingFactor` / `drainageTrafficabilityGain` live | `tile-drainage.ts:294,369`; `agronomy.ts:1823` | source-verified | pass |
| `repair_tile` (not `repair_tile_blowout`) exposed | `tools/registry/infrastructure.ts` | source-verified | pass |
| `blowoutProbabilityForField` live at settlement | `agronomy-field-weather.ts:71-99,174-179` | source-verified | pass |

## Complete trace

- **Exposed.** `manage_water_ops action:outlet|block|unblock` (`water-operations.ts:281-345`), `repair_tile`, `get_drainage_status` (`infrastructure.ts`), `install_tile`.
- **Reachable.** `block`/`unblock` call `setDrainageBlocked` then `setOutletBlocked` on the persisted `field.drainage`; result names the inverse enabling action (`manage_water_ops action:unblock`/`block`, `:339-343`). No hidden prerequisite beyond an existing drainage record.
- **Executed.** Night `settleFieldWeatherAndSoil` computes `drainageMm = tileDrainageForSoilWater(...)` with `drainageRetentionFactor = controlledDrainageRetention(field.drainage, day)` and feeds it to `updateSoilWithFlux` (`agronomy-field-weather.ts:300-327`). `updateSoilWithFlux` is the sole writer of tile drainage to soil water; the same pool is what irrigation raises in `applyIrrigateCompletion` (`water-rights.ts:1957-1993`).
- **Effective.** A blocked outlet multiplies the coefficient by 0.25 and a blowout by 0.15, so excess irrigation water lingers, raising WFPS and waterlogging loss (`agronomy.ts:1823`) and delaying trafficability (`drainageTrafficabilityGain`). Storm blowouts are rolled on the seeded `weather` stream and queue a `repair_tile` work order (`agronomy-field-weather.ts:174-246`).
- **Observable and recoverable.** `TILE_BLOWOUT` notice names `repair_tile`; `get_drainage_status` publishes tile condition, effective coefficient and blowout odds; `get_field_status` publishes drainage state.
- **Settled and durable.** Drainage record persists on the field; `assertFieldDrainage` validates bounds (`tile-drainage.ts:432-465`); costs are posted at repair by the infrastructure handler, not at block time.
- **Repeatable and economical.** `setOutletBlocked` is idempotent per state; coefficients are deterministic; repair cost from `tileBlowoutRepairCostCents`.

## Exact source symbols

`engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay/#tileDrainageForSoilWater/#setOutletBlocked/#drainedWaterloggingFactor/#drainageTrafficabilityGain/#repairTileBlowout` · `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil/#blowoutProbabilityForField` · `engine/soil.ts#updateSoilWithFlux` · `engine/water-operations.ts#controlledDrainageRetention/#setDrainageBlocked`.

## Gaps

None stage-specific.
