# Stage 4 — Zone weather, soil and trafficability

**Verdict for this stage: Not functional (source-verified) for the per-zone requirement.**

Per-zone weather does not exist: every zone on a field receives the same
`tMinC`/`tMaxC`, frost floor, WFPS, pond depth and hail intensity from a single
per-field `fieldWeather`. Trafficability is a single field-level flag, so a wet
or frozen zone blocks every zone's cut. This is **FFZ-03 (High)**.

## What exists

| Requirement | Result | Evidence |
|---|---|---|
| Per-field weather profile | pass (field-level only) | `src/farmbench/engine/weather.ts#fieldWeatherProfileForField`, `#fieldWeather`; used in `src/farmbench/engine/agronomy.ts` ~line 2140 |
| Per-zone weather inputs | **missing** | `agronomy.ts` ~2137–2200 calls `advanceAllZones(field.zones, { tMinC: localWeather.tMinC, tMaxC: localWeather.tMaxC, frostMinC, wfps: zoneWfps, pondDepthMm: zonePondMm, hailIntensity: zoneHailIntensity, ... })` — one reading for all zones |
| Per-zone microclimate helper | declared but dead | `src/farmbench/engine/crop-zones.ts#microclimateForField` (line 1877) has zero callers in `src/` (FFZ-08) |
| Per-zone hail | not present | `HAIL_EVENT_INTENSITY` (crop-zones.ts line 1857) is regional; `hailIntensityByField` is per field |
| Per-zone WFPS | partial | `#dynamicWaterFilledPoreSpace` (line 1864) computes from a soil record, but `zoneWfps` is `wfpsByField.get(field.id)` (field-level) |
| Per-zone soil water advanced | **missing** | `field.zoneSoils` is written only by `createFieldZones` and zone harvest nutrient settlement (`crop-zone-commit.ts` lines 1616, 1972); the daily water/ET flux writes `field.soil` only (FFZ-10) |
| Per-zone trafficability | **missing** | `field.trafficable` is computed once from `field.soil` (`agronomy.ts` line 1500) and gates `createZonedHarvestWorkOrder` (`registry-work-order-harvest.ts` line 570) and `planHarvestFanout` has no trafficability parameter |
| Per-zone differences reach the observation | **partial / gap** | `buildObservation` zone projection (observe.ts line 6166) includes `soilWaterMm` from `zone.soilWaterMm` (written by `water-rights.ts` VRI only) but no per-zone weather/hail/frost readout |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Per-zone weather | no | n/a | no | no | no | no | no |
| Per-zone trafficability | no | no | field-only | no | no | no | no |

## Trace

- `agronomy.ts` tick derives `localWeather = fieldWeather(weather, seed, field.id, day, fieldWeatherProfileForField(field))` and forwards it unchanged into `advanceAllZones` for every zone.
- `field.trafficable` (computed at `agronomy.ts` line 1500 from `field.soil`) is read by `createZonedHarvestWorkOrder` and refuses the whole zoned harvest with `FIELD_NOT_TRAFFICABLE`; `planHarvestFanout` (`zone-fanout.ts` line 292) does not consult trafficability at all.
- Consequence: two zones on the same field cannot diverge in frost/hail/heat/soil outcome on a given day; a wet sub-zone cannot block one cut while another proceeds.
- Evidence class: source-verified.

## Fix summary (full detail in findings-and-fixes.md)

- Add `zoneWeatherForZone(field, zone, day)` in `weather.ts` deriving a bounded
  per-zone offset from `zone.id`, and pass per-zone inputs into `advanceAllZones`
  from `agronomy.ts`.
- Add per-zone `zoneTrafficable` computed from `field.zoneSoils[zone.id]`, threading it
  through `planHarvestFanout` and `createZonedHarvestWorkOrder`.
