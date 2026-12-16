# Findings and fixes — zone rollup

Verdict **READY-WITH-GAPS**: the rollup and zone valuation are live and acreage-weighted, but
one named helper is test-only with divergent defaults, and the zone cell geometry is inconsistent.

## F1 [Medium] `qDayForCell` is test-only and defaults differently from the live close

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` (:1169-1195) defaults every sensitivity to 1/6; the live close is `spatial/kernels.ts#closeDayCell` called with `DEFAULT_SENSITIVITIES` (water .25, nutrient .2, thermal .2, pest .15, physical .1, management .1; kernels.ts:290-298) at `grid-tick.ts:1372-1375`. Callers of `qDayForCell`: only `tests/unit/engine/*` (grep).
- **Why:** a published helper with no live caller, whose default result disagrees with the engine's actual weighting.
- **Fix:** default to `DEFAULT_SENSITIVITIES` and reuse `closeDayCell`, or delete it.
- **Evidence:** source-verified.

## F2 [Medium] Zone geometry differs between grid truth and coverage

- **Where:** `spatial/grid-tick.ts#zoneStripsForField` (:571-627) uses full-width **row** strips; `scheduler/work-orders.ts#coverageColumnSlices` (:985-1015) uses **column** slices.
- **Why:** `qDayByZone` and `zoneProgress`/committed zones refer to different cells, so NAV quality and coverage progress disagree per zone.
- **Fix:** one canonical zone layout for both.
- **Evidence:** source-verified.

## F3 [Low] Zone quality is not exposed to the agent

- **Where:** `get_zone_detail` (observability.ts:1290-1370) has no `qDayByZone`/zone value; NAV breakdown is not a tool result.
- **Fix:** publish zone qDay and value, and the NAV breakdown.
- **Evidence:** source-verified.

## F4 [Low] Zone mean includes untouched neutral cells

- **Where:** `qDayRollup` (spatial-nutrients-spray-health.ts:1213-1218).
- **Why:** never-worked cells keep qDay 1, so a half-worked zone is not the worked-area mean.
- **Fix:** decide and document (neutral-cell mean vs worked-area mean).
- **Evidence:** source-verified.

## F5 [Low] Unvalued zone stand silently worth zero

- **Where:** `realism/zone-nav.ts#zoneCropValues` (:48) `continue`s without a valuation.
- **Fix:** emit a bounded notice.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `qDayRollup` acreage-weights zone means for the field (spatial-nutrients-spray-health.ts:1219-1226) and is called at the live Night close (`grid-tick.ts:1421`).
- **source-verified** `rollupZoneScalars` acreage-weights every scalar and progress op (`field-zones.ts:254-300`), called by `createFieldZones` (:555).
- **source-verified** `zoneCropValues` prices zone stands over zone acres with zone quality and feeds NAV (`zone-nav.ts:17-70`; `scoring.ts:1467`).
- **source-verified** the rollup cache is memo-only (`rollup-cache.ts`).
