# Stage 9 - Observation and alerts

Question: do scouting, `scout_field`, `buildObservation` and the threshold alert disclose pressure, threshold, stage window and the next enabling tool?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | `scout_field` publishes profile/pressure/quality/treatment | `src/farmbench/tools/registry/field-work.ts:747-800,955-1010` | source-verified | pass |
| Exposed | field observation publishes infection pressure | `src/farmbench/engine/agronomy.ts:1934-1936`; `src/farmbench/engine/observe-alerts.ts` field decision projection | source-verified | pass |
| Effective | threshold alert from persisted scouting | `src/farmbench/engine/pests.ts:634-699`; `src/farmbench/engine/observe-views.ts:4426` | source-verified | pass |
| Accurate | alert uses the real crop value | `pests.ts:679-688`; `observe-views.ts:4426` calls without a catalog | source-verified | **partial** - always falls back to 100,000 (WLD-WM-L1) |
| Accurate | alert reflects the disease guild | `pests.ts:656-688` | source-verified | **partial** (WLD-WM-L2) |
| Timely | crop-window alert exists for soybean | `pests.ts:1250-1291` | source-verified | **fail** (WLD-WM-M1) |

## Trace

Scouting stores a single max-of-guilds pressure; the threshold alert feeds it to all guilds and calls `pestCropValueCentsPerAcre` only when a catalog is supplied. The observation caller supplies none, so the provisional 100,000 constant is always used - even though the helper exists to price the real crop. There is no soybean spray window. The harvest explain view labels the degree-day band advisory.

## Verdict

Observation/alerts: **partially functional**.
