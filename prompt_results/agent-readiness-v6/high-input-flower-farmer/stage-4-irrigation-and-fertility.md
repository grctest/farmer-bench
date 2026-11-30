# Stage 4 — Irrigation and fertility (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Irrigation/fertigation work orders charge water/fert and change live quality/yield factors; flower heat response remains generic (AUD-02).

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| work-order creation/activation | `tools/registry-work-orders.ts#createIrrigateWorkOrder`, `createFertilizerWorkOrder`, `maybeActivateCropWorkOrder` | source-verified | supported |
| scheduler execution | `engine/scheduler/index.ts#runScheduler` | source-verified | supported |
| completion mutation | `engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | supported |
| label/REI + weather windows | work-order label checks, `work-windows.ts` | source-verified | supported |
| paid input changes live factor | `engine/agronomy.ts#createAgronomySystem` → quality accumulator → `dailyQualityProduct` | source-verified | supported |
| flower heat calibration | no flower key (AUD-02) | source-verified | **AUD-02 (open)** |

**Trace:** `schedule_irrigation`/`schedule_fertigation` → work order → activation → scheduler → completion → nutrient/soil/water mutation → quality factor → ledger charge → observation. Guard paths (missing label, REI, bad weather window) reject before mutation.

**Verdict: supported, with AUD-02 carried.** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
