# Stage 6 - Observation and alerts

Question: do the observation surfaces disclose species, pressure, threshold, controls and next tool within bounds?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | noisy estimate | `src/farmbench/engine/wildlife.ts:234-271` | source-verified | pass |
| Executed | bounded records, 30-day freshness | `wildlife.ts:142,148,535-550,779-803` | source-verified | pass |
| Observable | status pressure/age/stale/confidence | `wildlife.ts:579-630`; `src/farmbench/tools/registry/wildlife.ts:180-198` | source-verified | pass |
| Observable | alert species/pressure/enabling tool | `wildlife.ts:835-886` | source-verified | partial - no threshold/controls |
| Observable | complaint from high fresh pressure | `wildlife.ts:632-646`; `src/farmbench/engine/community.ts:1131-1157,1325-1360` | source-verified | pass |
| Observable | field bird-damage readout matches harvest formula | `src/farmbench/engine/observe-alerts.ts:3483-3503` | source-verified | pass |
| Integrity | no hidden truth in status | `src/farmbench/tools/registry/wildlife.ts:184-200,207-259` | source-verified | **fail** - stale fallback and exact `fieldDamageFactor` |

## Trace

`scout_wildlife` records at most 12 fresh observations; older than 30 days is stale for status/alerts. Alerts fire at >= 0.3 observed pressure and file a real neighbour complaint at >= 0.55 through the Night pass. The field observation block publishes pressure, age, confidence and stale as advisory (`observe-alerts.ts:3505-3513`), plus the sunflower `birdDamagePct` computed with the same formula as harvest.

Gaps: the alert carries no economic threshold or active-control summary (WLD-crow-L3); `get_wildlife_status` returns the exact hidden damage factor and, when stale, computes recommendations from un-noised hidden pressure (WLD-crow-M1).

## Verdict

Observation: **partially functional**.
