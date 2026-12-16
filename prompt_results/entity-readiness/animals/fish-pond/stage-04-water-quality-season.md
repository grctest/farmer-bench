# Stage 4 - Water quality, weather and the season chain

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY`, `POND_SEASON_END_DAY` | source-verified | pass |
| Reachable | Season chain read by `advanceAquacultureNight` and the availability predicate | source-verified | pass |
| Executed | Actions outside the season are refused or degraded with `seasonOpen` state | source-verified | pass |
| Effective | Oxygen decays toward `POND_OXYGEN_ALERT_PCT` (60%); disease pressure past `POND_DISEASE_ALERT_PCT` (50%) | source-verified | pass |
| Observable | `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_CARE_DUE`, `POND_HARVEST_READY` notices with enabling tools | source-verified | pass |
| Repeatable | 120-day growth fits between the 60-330 season bounds inside 365 days | source-verified (arithmetic) | pass |

**Verdict.** Partial: season gating is real; weather-driven mortality magnitude was not re-probed.
