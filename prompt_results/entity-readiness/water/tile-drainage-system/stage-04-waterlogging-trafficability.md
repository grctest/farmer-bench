# Stage 4: Waterlogging and trafficability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Mechanic | Behaviour | file:line | Evidence |
|---|---|---|---|
| Waterlogging relief | `drainedWaterloggingFactor`: WFPS onset 0.55, full 0.8; a drained field reduces WFPS by `0.05 * reliefShare` | `src/farmbench/engine/tile-drainage.ts:293-331` | source-verified |
| Live consumers | crop water/quality at `src/farmbench/engine/agronomy.ts:1766-1782`; spatial cells via `src/farmbench/engine/spatial-nutrients-spray-health.ts:444-461` | - | source-verified |
| Undrained control | reliefShare 0 when `tileInstalled` is false -> the plain WFPS curve | `tile-drainage.ts:306-320` | source-verified |
| Trafficability gain | `drainageTrafficabilityGain` = min(0.25, 0.25 x effective/design) | `tile-drainage.ts:368-385` | source-verified |
| Persisted gain | Night writes `drainage.trafficabilityGain` | `src/farmbench/engine/automation.ts:308-345`; `tile-drainage.ts:748-788` | source-verified |
| Gain consumed | `tileReopensField` reads the persisted gain, bounded 0..0.25 | `tile-drainage.ts:414-426`; caller `agronomy.ts:1428-1441` | source-verified |
| Ponding view | `pondDepthMmForField` uses the gain | `tile-drainage.ts:275-291`, persisted `automation.ts:340-343` | source-verified |

The drained-vs-undrained ordering is also pinned by metamorphic tests
(`src/farmbench/validity/metamorphic.ts:104-110`). An undrained field keeps the
unrelieved waterlogging factor, so the drained field is never worse. Stage
verdict: **fully functional**.
