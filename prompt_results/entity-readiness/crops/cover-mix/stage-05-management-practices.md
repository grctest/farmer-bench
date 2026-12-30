# Stage 5 — Management practices: best and worst

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| 70/16/7 blend is the catalog seed-rate authority | `cover_mix.json#planting.seed_rates`; `crop-completion.ts#effectivePlantingSeedRate` sums to 93 lb/ac | source-verified |
| `plant_field` can plant `cover_mix` as a whole-field or zoned crop stand | `registry-work-order-planting.ts#createPlantingWorkOrder` / `#createZonedPlantingWorkOrder` | source-verified |
| `interseed: true` is only a permission check (no behavioural change) | `registry-work-order-planting.ts` around line 756–768 | source-verified |
| `plant_intercrop` `cover_mix` companion seam | `src/farmbench/engine/intercropping.ts#plantIntercrop`, `INTERCROP_PROFILES.cover_mix` | source-verified |
| `graze_cover_crop` real handler (ruminant herd, rest interval, manure, feed) | `intercropping.ts#grazeCoverCrop`; `registry/intercropping.ts#intercroppingToolEntries` | source-verified |
| `terminate_intercrop` real handler (N credit, residue) | `intercropping.ts#terminateIntercrop` | source-verified |
| `terminate_crop` real work order (`terminate_cover`) | `registry/field-work.ts` `terminate_crop` → `registry-work-orders.ts#createTerminateWorkOrder` | source-verified |
| `NOT_A_COVER` guard on non-cover termination | `registry-work-orders.ts#coverTerminationEligible`, `#terminationAllowedForStand` | source-verified |
| Blocked work is recoverable (proposal stays, activate hint) | `registry-work-orders.ts#maybeActivateCropWorkOrder` returns `enablingTool: activate_work_order` | source-verified |

## Trace

- **Tools:** `plant_field` (crop stand), `plant_intercrop` / `graze_cover_crop` / `terminate_intercrop` / `get_intercrop_status` (companion seam), `terminate_crop` (stand termination work order), `start_work_order`, `activate_work_order`.
- **Handlers:** `intercroppingToolEntries` (orders 151–154) and `fieldWorkToolEntries` (`terminate_crop`, order 15.2).
- **Engine mutations:** `plantIntercrop` pays `seedCostCentsPerAcre` (4600 ¢/ac) and immediately sets `forageKgHa += 6178`; `terminateIntercrop` applies flat 43 kg/ha N and residue; `applyCoverTermination` handles stand termination; `grazeCoverCrop` moves forage into herd feed reserve and returns manure N.
- **Scheduler:** work-order completion in `scheduler/index.ts` (2633 and 2678); no hidden state; proposals wait for activation.
- **Observation:** `intercropAlerts` / `observe-alerts.ts` `cover_ready` for companion seams; whole-field `coverMix` block.
- **Ledger:** `plant_intercrop` posts seed cost; `graze_cover_crop` posts labor cost.

## Gaps

- `interseed` flag on `plant_field` is a no-op; no host-crop requirement (F4).
- `plant_intercrop` companion has no growth curve and no service credit (F3).
- No observation alert for a standing cover_mix crop stand (F5).
- `residueFate` removal not exposed (F9).

**Verdict: Partially functional.** Three real seams exist (interseed companion, grazing, termination), but the interseed seam is shallow and the `interseed` flag is cosmetic.
