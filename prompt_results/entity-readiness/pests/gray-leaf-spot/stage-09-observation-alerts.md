# Stage 9 - Observation and alerts

Question: do scouting, `scout_field`, `buildObservation` and the threshold alert disclose pressure, threshold, stage window and the next enabling tool?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | `scout_field` publishes profile/pressure/quality/treatment | `src/farmbench/tools/registry/field-work.ts:747-800,955-1010` | source-verified | pass |
| Exposed | field observation publishes infection pressure and wetness | `src/farmbench/engine/agronomy.ts:1934-1936`; `src/farmbench/engine/observe-alerts.ts` field decision projection | source-verified | pass |
| Effective | threshold alert from persisted scouting | `src/farmbench/engine/pests.ts:634-699`; `src/farmbench/engine/observe-views.ts:4426` | source-verified | pass |
| Observable | harvest explain labels degree-day band advisory | `src/farmbench/engine/observe-views.ts:2698-2718` | source-verified | pass |
| Accurate | alert reflects the disease guild | `pests.ts:656-688` | source-verified | **partial** - one scalar for all guilds (WLD-GLS-L1) |
| Timely | crop window alert exists for corn | `src/farmbench/engine/pests.ts:1250-1291` | source-verified | **fail** - no corn entry (WLD-GLS-L3) |

## Trace

Scouting stores a single max-of-guilds pressure, and the threshold alert feeds it to all guilds, so the alert can select gray leaf spot from a non-disease reading (or miss it when another guild dominates). There is no `CROP_SPRAY_WINDOWS.corn` rule, so the flowering-window alert that dry bean, barley and potato get is absent even though gray leaf spot has a three-stage susceptible window and a wetness threshold. The harvest explain view honestly labels the degree-day band advisory.

## Verdict

Observation/alerts: **partially functional**.
