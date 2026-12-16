# Stage 1 - Drainage and trafficability orientation

## What works (source-verified)

- `get_drainage_status` / `repair_tile` are registered by
  `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` and
  read tile condition, effective capacity and blowout odds from persisted
  `FieldDrainage` (`src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`).
- Field status publishes soil water, temperature, pond-derived flags and the
  trafficability verdict from `src/farmbench/engine/soil.ts#soilTrafficabilityReason`
  (frozen < 2 C, saturated above the available-water/WFPS threshold).
- Work windows combine smoke, lightning and trafficability in
  `src/farmbench/engine/work-windows.ts#assessWorkWindow`, with `TRAFFICABILITY`
  as a canonical code and `manage_work_windows`/`install_tile` as enabling tools.
- Drainage assets (ditch, culvert, lane, entrance) have condition, due days and
  repair costs and derate drainage through
  `src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor`.

## Gaps for an agent

- Pond depth is computed (`tile-drainage.ts#pondDepthMmForField`) but the
  orientation readout gives a trafficability verdict rather than the depth,
  wet-spot fraction and expected reopen day together (Low).
- No readout joins tile capacity, outlet state and forecast rain into "this
  field will be underwater for N days" (Medium, shared with stage 3).

## Verdict

**Exposed and functional**: drainage condition, field access and work windows
are readable before committing work.
