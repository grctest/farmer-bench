# Findings and fixes

Severity-ranked. Source-only evidence; runtime **not re-probed** per `_rerun/RULES.md`.

## Medium

### M1. Zone means are footprint-based, not worked-area-based

- **Where:** `qDayRollup` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1198-1222`) averages `cells.length` values; the live caller fills `cellsByZone` from every zone-strip cell (`src/farmbench/engine/spatial/grid-tick.ts:1060-1068`); unworked cells keep `qDay = 1` (`src/farmbench/engine/spatial/layers.ts:129`).
- **Effect:** damage in a partially worked zone is averaged against neutral unworked cells, understating the penalty (optimistic mean dilution).
- **Fix:** pass the worked mask (or worked-only cell lists) into `qDayRollup` and use worked cells as the denominator, falling back to the full footprint when nothing was worked; or document that neutral-1 is the intended contract and add a test pinning it.

### M2. `qDayForCell` is a dead duplicate of the live close

- **Where:** `spatial-nutrients-spray-health.ts:1164`; no caller. Live: `src/farmbench/engine/spatial/kernels.ts#closeDayCell` from `grid-tick.ts:1040-1055`.
- **Fix:** make `closeDayCell` delegate to `qDayForCell` (single authority) or delete `qDayForCell` and update the docs that name it.

### M3. Zone spray/pest scalars are rolled up only for a reader

- **Where:** `rollupZoneScalars` (`src/farmbench/engine/field-zones.ts:253`) ← `describeFieldZones` (`:557`) ← `get_zones`; not used by scoring or harvest.
- **Effect:** `sprayDamage` is acre-weighted and displayed but never priced; the weighting is correct and inconsequential.
- **Fix:** either consume the rollup at settlement (for example price `sprayDamage` at harvest) or label it explicitly as an observability-only view.

## Low

### L1. Empty or unsampled zones default to quality 1

- **Where:** `qDayRollup` empty-cell branch (`spatial-nutrients-spray-health.ts:1209-1211`) and `zoneMean` (`layers.ts:188`).
- **Effect:** a zone that was never sampled is treated as pristine in `qDayByZone`, and `zoneCropValues` then prices it at full quality.
- **Fix:** distinguish "no cells" from "no samples" (for example return `null` and let the caller fall back to the field mean or a conservative value).

### L2. Zone stands without valuation contribute zero

- **Where:** `zoneCropValues` (`realism/zone-nav.ts`) `continue`s when neither the zone nor a matching field stand carries valuation.
- **Fix:** attach valuation terms at every zone planting (the code notes newer plantings do) and add a warning when a live zone stand has none.

## Premise correction

The suspected seam "acreage weighting may be replaced by arithmetic means" is not present: both `qDayRollup` (across zones) and `rollupZoneScalars` weight by acres.
