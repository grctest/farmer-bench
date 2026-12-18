# Stage 4 - Observation warning before overflow

Test question: does `buildObservation` warn the agent before the overflow, not only after?

Verdict: **PASS**.

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Pre-overflow alerts are generated | `src/farmbench/engine/manure-storage.ts#manureAlerts` (1169-1268): near-capacity when `fill >= 0.8` or `daysToFull <= 7` (1188-1196), plus an independent insufficient-freeboard alert (1199-1213) | source-verified |
| Freeboard bound is published | `#MANURE_PROVISIONAL_FREEBOARD_PCT` = 0.1 (1161), consumed by `waste-system.ts#manureStorageSafe` | source-verified |
| Alerts reach the observation tail | `src/farmbench/engine/observe-views.ts` line 5062 (`...manureAlerts(state)`) inside the alert fan-in merged into `allAlerts` | source-verified |
| Alert carries an enabling tool | `enablingTool: 'manage_manure'` on every storage alert | source-verified |
| Post-overflow warning also exists | `MANURE_OVERFLOW` notice from `advanceManureStorageNight` (605-615) | source-verified |
| Status tool publishes the same alerts | `src/farmbench/tools/registry/manure-storage.ts` lines 210-259 (`alerts` ids, `daysToFull`, freeboard) | source-verified |

## Trace

With a pit at 82% and generation of 60 kg/day, `daysToFull` projects the facility's headroom share of the daily fill and returns <= 7, so `manure:full:<facility>` (severity medium) is emitted in the observation before the first overflow Night. At >= 95% severity rises to high. If freeboard is below 10% the independent `manure:unsafe_freeboard:<facility>` alert fires even if fill is not yet 80%. After the overflow, the `MANURE_OVERFLOW` notice joins the notice list. The agent therefore sees a warning with `manage_manure` as the enabling tool before it is charged.

## Note

`daysToFull` returns `365` when the projected daily fill is zero (line 720) - a sentinel meaning "no projection", not a real 365-day estimate. It is only reachable with zero herds and zero pool fill, where the near-capacity branch can still fire on fill fraction. This is cosmetic and is folded into F-25-02's context rather than a separate finding.

## Why this is a pass

The warning path is state-derived (fill fraction, headroom, projected days), is wired into the live observation, and is not dependent on the overflow having happened. It is also independently duplicated on the status tool, so the agent cannot miss it by ignoring notices.
