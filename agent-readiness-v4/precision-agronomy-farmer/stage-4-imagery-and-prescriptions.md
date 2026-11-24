# Stage 4 — Imagery and prescriptions (v4)

**Works.** `variable_rate_apply` merges both zone seams and persists audited plans (`src/farmbench/tools/registry/observability.ts:70-75`, `observability-variable-rate.ts`), closing PA-2. `get_zone_detail` resolves management zones (`observability.ts:323`). `order_imagery`/`apply_imagery_prescription` succeed once management zones exist.

**Broken.** The imagery registry handler still discards the engine's `NO_MANAGEMENT_ZONES` enabling payload: `src/farmbench/tools/registry/imagery.ts:47-49` and `:65-67` replace failure `data` with `{fieldId, productId}` / `{orderId}` (PA-3/NEW-3). `schedule_fertigation` still books irrigation then fertilizer sequentially and `planFertigationZoneRates` (`src/farmbench/engine/soil-variable-rate.ts:681`) has no callers (PA-16).

**Fixed since v3.** Per-zone VRI settlement is now live: `src/farmbench/engine/water-rights.ts:18-20,1000,1074` calls `settleVariableIrrigation`/`withIrrigationSettlement` (`src/farmbench/engine/variable-irrigation.ts:99,129`), and `vriSettlement` is read at `src/farmbench/engine/crop-zones.ts:1031` (PA-5).

**Fix.** Propagate `result.data` on failure and commit fertigation atomically with zonal rates.
