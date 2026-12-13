# Stage 9 - Observation and alerts

Question: do scouting, `scout_field`, `buildObservation` and the threshold alert disclose pressure, threshold, stage window and the next enabling tool?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | `scout_field` publishes profile/pressure/quality/treatment | `src/farmbench/tools/registry/field-work.ts:747-800,955-1010` | source-verified | pass |
| Exposed | advisory epidemiology with horizon reason | `src/farmbench/tools/registry/field-work-advisory.ts:120-260` | source-verified | pass |
| Effective | threshold alert from persisted scouting | `src/farmbench/engine/pests.ts:634-699`; `src/farmbench/engine/observe-views.ts:4426` | source-verified | pass |
| Observable | resistance and last spray shown | `src/farmbench/engine/observe-alerts.ts:3556` | source-verified | pass |
| Accurate | alert reflects the pest guild and a pest-focused read | `pests.ts:656-688` | source-verified | **partial** - one scalar, all focuses (WLD-SBA-L2) |

## Trace

`scout_field` records `pressure = max(weeds, insects, disease)` with focus weed/pest. `pestObservationAlerts` uses the same scalar for all three guilds, so the profile selected can differ from the guild that produced the reading, and any scouting entry (including a moisture or stand walk) can raise the alert. The alert is actionable (`spray_field`) and the advisory degree-day band is labelled `advisoryOnly`.

## Verdict

Observation/alerts: **partially functional**.
