# Stage 5 - Consequence

**Verdict: Fully functional** for reaching work windows and yield (economic magnitude
unmeasured).

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Soil-water change | `updateSoilWithFlux` receives `drainageRetentionFactor` and `tileDrainageMm` - `src/farmbench/engine/agronomy-field-weather.ts:321-328` (source-verified) |
| Trafficability | `isTrafficable(soil)` plus tile reopen feeds the work gate - `src/farmbench/engine/agronomy.ts:1401-1416` (source-verified) |
| Work-window use | `trafficable` passed into the work-window assessment - `agronomy.ts:1506`; `src/farmbench/engine/work-windows.ts:188-290` (source-verified) |
| Yield factor | WFPS from soil water drives waterlogging/drowning penalties - `agronomy.ts:1541,1737-1745,1858` (source-verified) |
| Night caller | Quarter-day flux runs each tick; drainage notice posted once per field-night - `agronomy-field-weather.ts:329-349` (source-verified) |
| NAV | No direct retention in NAV; effect is indirect through crop value - `src/farmbench/engine/scoring.ts` (source-verified by absence) |
| Magnitude | Not re-probed; no controlled-vs-free fixed-seed comparison (F-D2) |

## Trace

Retention -> less tile outflow -> higher soil `waterMm`/WFPS -> trafficability flag
and waterlogging yield factor. The consequence is real by source. Whether retaining
water is net profitable (drought buffer vs. waterlogging/trafficability) is
context-dependent and not evidenced without a fixed-seed run.
