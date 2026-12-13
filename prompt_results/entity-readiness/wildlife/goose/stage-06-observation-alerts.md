# Stage 6 - Observation and alerts

Question: do `wildlifeObservation`, `wildlifeAlerts` and `buildObservation` disclose species, pressure, threshold, active controls and the next enabling tool, within the 30-day/12-record bounds?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | noisy estimate from the seeded truth | `src/farmbench/engine/wildlife.ts:234-271` (`wildlifeObservation`) | source-verified | pass |
| Executed | bounded record list, stale records dropped | `wildlife.ts:142,148,779-803` (`recordWildlifeObservation`), `:535-550` (`freshWildlifeObservation`) | source-verified | pass |
| Observable | status reports pressure/age/stale/confidence honestly | `wildlife.ts:579-630` (`observedWildlifePressureStatus`); `src/farmbench/tools/registry/wildlife.ts:180-198` | source-verified | pass |
| Observable | alert names species, pressure and enabling tool | `wildlife.ts:835-886` (`wildlifeAlerts`) | source-verified | partial - no threshold, no active-control list |
| Observable | high fresh pressure creates a neighbour complaint | `wildlife.ts:632-646` (`wildlifeCropDamageComplaint`); `src/farmbench/engine/community.ts:1131-1157,1325-1360` | source-verified | pass |
| Observable | field observation publishes the noisy pressure block | `src/farmbench/engine/observe-alerts.ts:3479-3516` | source-verified | pass |
| Observable | farm observation publishes the control catalogue | `src/farmbench/engine/observe.ts:593-604` | source-verified | pass |
| Integrity | status does not publish hidden truth | `src/farmbench/tools/registry/wildlife.ts:184-200` | source-verified | **fail** - `fieldDamageFactor` and stale-fallback recommendations derive from hidden pressure |

## Trace

`scout_wildlife` calls `wildlifeObservation` (noise multiplier fixed at 1) and `recordWildlifeObservation`; the record list keeps only records within 30 days and refuses a 13th (`RECORD_CAP_EXCEEDED`). `get_wildlife_status` reports the fresh observation's pressure, age, stale flag, confidence (100 at age 0 down to 0 at day 30) and the installed controls with current efficacy. `wildlifeAlerts` fires at observed pressure >= 0.3 with severity medium (>= 0.55 high), names the highest species and points at `scout_wildlife` when a control is active or `install_wildlife_control` otherwise; at >= 0.55 it adds a `crop_damage` complaint alert. The Night finance pass files an actual neighbour complaint from the same helper (bounded per night, deduplicated by notice id and a 7-day window).

Two disclosure gaps: (1) the alert payload carries no economic threshold and no active-control summary; (2) `get_wildlife_status` publishes `fieldDamageFactor` exactly and, when the latest sighting is stale, computes recommendations from un-noised `wildlifePressure` rather than refusing or showing nulls (`registry/wildlife.ts:184-200,207-232,236-259`). The observation block itself is correctly labelled advisory (`observe-alerts.ts:3510-3513`).

## Verdict

Observation: **partially functional**. Honest about noise in the observation block, but the status tool leaks un-noised hidden pressure and the alert omits threshold/controls.
