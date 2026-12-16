# Stage 6 - Observation and alerts

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlifeObservation`, `recordWildlifeObservation`, `wildlifeAlerts`; `scout_wildlife`/`get_wildlife_status` tools | source-verified | pass |
| Reachable | Bounded to 12 per field | source-verified | pass |
| Executed | Sighting publishes confidence from age (`wildlifeObservationConfidencePct`), stale flag at 30 days | source-verified | pass |
| Effective | Alert names species, pressure, threshold, active controls, enabling tool | source-verified (shape) | pass |
| Observable | Crop-damage complaint kind registered in `community.ts#COMMUNITY_COMPLAINT_KINDS` | source-verified | pass |
| Settled | n/a | - | - |

**Verdict.** Partial: staleness is flagged, but status still reads hidden pressure after the sighting goes stale.
