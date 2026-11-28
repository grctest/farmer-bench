# Stage 1 — Orientation (weather–fly–lameness)

## Intent

`lat.md/livestock-systems.md`, `lat.md/weather.md` and the tool-domain docs promise that an agent sees hot/wet forecasts, fly and lameness pressure, footbath and shear status before penalties land.

## Verified implementation

- `buildObservation` (`engine/observe.ts:907-944`) declares thermal fields (`thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`) and a `flyRiskBand` (`:932`). `source-verified`.
- `projectHerdBlocks` computes `flyRiskBand` from `isFlySeason(tMaxC)` plus the freshness of `parasiteProgramme.flyControlDay` (`observe-views.ts:2263-2275`): `off` / `managed` / `high`. `source-verified`.
- Shear status is reachable through `manage_livestock` results and `SHEAR_HEAT_RELIEF_MONTHS` labelling (`animal-care.ts:731-738`). `source-verified`.
- BCS trend is now projected (`foundation.ts:342`, `animal-care.ts:776`). `source-verified`.

## Verdict

**Partial.** There is **no `lamenessRiskBand` and no `footbathDue` hint** anywhere in observation or tools (verified by grep: zero matches). The wet-month penalty at `livestock-husbandry.ts:822-836` fires without an early signal, so an agent cannot see lameness pressure coming. This is finding **F4** (MEDIUM).

## Fix

Add `lamenessRiskBand` and `footbathDue` to the herd view using `weather.precipMm > 3` and `footbathOrdinalFor(herd)` (`livestock-husbandry.ts:118`), mirroring the existing `flyRiskBand` derivation.
