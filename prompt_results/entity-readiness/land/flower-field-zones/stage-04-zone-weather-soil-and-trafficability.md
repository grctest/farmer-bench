# Stage 04 — Zone weather, soil and trafficability

**Stage verdict:** Functional (**source-verified**); not runtime-probed.

| Claim | Source | Evidence |
| --- | --- | --- |
| `microclimateForField`, `dynamicWaterFilledPoreSpace` | `crop-zones.ts`, `engine/soil.ts` | source-verified |
| `floweringHeatGroup`, `HAIL_EVENT_INTENSITY` | `engine/weather.ts`, `flower-quality.ts` | source-verified |
| `fieldZonesYieldFactor` | `field-zones.ts` | source-verified |
| Per-zone wet/frozen blocks a cut | `crop-zone-commit.ts:329-338` (`isZoneHarvestReady`/`isZonePhiBlocked`) | source-verified |
| Per-zone differences reach `buildObservation` | `observe.ts#buildObservation` + `zoneBriefingAlerts` (`observe-views.ts:2655`) | source-verified |

**Trace:** seeded weather → field/zone microclimate → zone stand quality and readiness → cut gate → observation. Wet/frozen zones are refused while other zones may proceed; `rollupZoneScalars` does not erase the alert path.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`. No dispatcher probe, live provider, `bun test` or full suite was run.
