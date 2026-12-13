# Stage 9 - Observation and alerts

Question: do scouting, `scout_field`, `buildObservation` and the threshold alert disclose pressure, threshold, stage window and the next enabling tool?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | `scout_field` publishes profile, pressure, quality, treatment | `src/farmbench/tools/registry/field-work.ts:747-800,955-1010` | source-verified | pass |
| Exposed | advisory epidemiology with horizon reason | `src/farmbench/tools/registry/field-work-advisory.ts:120-260`; `lat.md/precision-agronomy.md:55` | source-verified | pass |
| Effective | threshold alert from persisted scouting | `src/farmbench/engine/pests.ts:634-699`; `src/farmbench/engine/observe-views.ts:4426` | source-verified | pass |
| Observable | field decision projection shows resistance and last spray | `src/farmbench/engine/observe-alerts.ts:3556` | source-verified | pass |
| Observable | harvest explain labels degree-day entry advisory | `src/farmbench/engine/observe-views.ts:2698-2718` | source-verified | pass |
| Accurate | alert pressure is the pest guild | `pests.ts:656-688` | source-verified | **partial** - one scalar across all guilds and all focuses (WLD-CRW-L2) |

## Trace

`scout_field` records `{focus: weed|pest, pressure: max(weeds, insects, disease)}` in the field's 12-record history. `pestObservationAlerts` then feeds that single scalar as weeds, insects *and* disease into `profileForCropState`, so the profile chosen may not be the guild that actually drove the reading, and a moisture/stand walk (or a disease spike) can raise a rootworm alert. The alert itself is actionable (`spray_field`). The advisory degree-day band is labelled `advisoryOnly` in the harvest explain view and never settles.

## Verdict

Observation/alerts: **partially functional**.
