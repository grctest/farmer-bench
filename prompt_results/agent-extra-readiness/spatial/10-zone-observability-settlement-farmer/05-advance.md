# Advance

## Question

Drive `advanceAllZones`; does each planted zone advance once per tick, with none skipped or double-stepped?

## Contract

`lat.md/crops.md#Crop development` says the agronomy tick advances thermal time per tick. `lat.md/spatial-realism.md#Field zones` says the agronomy tick calls `advanceAllZones` for fields carrying zone stands using local weather at the same per-phase GDD cadence as field stands.

## What works

`probes/probe-03-plant-advance.seed1.ts` (seed 1):

- **Live path**: after planting both zones, four successive phase ticks (`evening→night`, `night→morning`, `morning→afternoon`, `afternoon→evening`) each advance both planted zones. The recorded per-tick deltas are identical for Z-01 and Z-02 on every tick (`6.625`, `3`, `3`, `6` GDD respectively). Neither zone is skipped or double-stepped.
- **Direct helper**: calling `advanceAllZones` with one planted zone and one forced-fallow zone (`tMinC 12`, `tMaxC 26`, `gddScale 0.25`) increases the planted zone by `2.25` GDD (0.25 × 9) and leaves the fallow zone with `cropStand: null` (unchanged).
- **Live caller chain**: `src/farmbench/engine/agronomy.ts` imports `advanceAllZones` (line 67) and calls it once per eligible field per tick (line 2156). The call passes `gddScale: frost ? 0 : 0.25`, the field's local weather, the field soil temperature for night chilling, shared kill-gate inputs, and a per-zone `qualityForZone` callback; the output is mapped back onto the field's zones.
- The agronomy tick's guard excludes fields with energy use, perennial blocks, full crop commitment, or pond flooding (all intentional land-use exclusions), and filters zones to croppable zone ids.

## What is broken or missing

- No functional defect found in `advanceAllZones` or its live caller for the audited scope.
- Noted as design (not a bug): zones outside `croppingAcresZoneIds` are deliberately not advanced, and failed or fallow zones are skipped inside `advanceZoneTick`.

## Recommended fix

- None required for this stage.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-03-plant-advance.seed1.ts` → `.out`.
- Source: `src/farmbench/engine/crop-zones.ts#advanceAllZones` (line 903), `#advanceZoneTick`; caller `src/farmbench/engine/agronomy.ts:2156` (`createAgronomySystem`).

