# Stage 4 - Live damage path

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlifeFieldFactor` | source-verified | pass |
| Reachable | Optional `WildlifeFieldState` seam; absent -> exactly 1 | source-verified | pass |
| Executed | `agronomy.ts#fieldPestQuality` applies it as an optional trailing factor | source-verified | pass |
| Effective | pressure x per-animal-day damage reduced by control efficacy, capped 0.18 | source-verified | pass |
| Observable | `wildlifeObservation` noise never publishes hidden truth | source-verified | pass |
| Settled | Damage reaches harvested lot quality, not just a note | source-verified (path) / not re-probed (magnitude) | partial |

**Verdict.** Partial: the path is live at source; a stale sighting still reads hidden pressure for status/install and the exact `fieldDamageFactor` is published (finding WLD-D1).
