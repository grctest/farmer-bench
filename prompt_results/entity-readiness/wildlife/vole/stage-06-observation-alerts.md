# Stage 6 - Observation and alerts

Question: do the observation surfaces disclose species, pressure, threshold, controls and next tool within bounds?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Executed | noisy estimate | `src/farmbench/engine/wildlife.ts:234-271` | source-verified | pass |
| Executed | bounded records, 30-day freshness | `wildlife.ts:142,148,535-550,779-803` | source-verified | pass |
| Observable | status pressure/age/stale/confidence | `wildlife.ts:579-630`; `src/farmbench/tools/registry/wildlife.ts:180-198` | source-verified | pass |
| Observable | alert species/pressure/enabling tool | `wildlife.ts:835-886` | source-verified | partial - no threshold/controls |
| Observable | complaint at high fresh pressure | `wildlife.ts:632-646`; `src/farmbench/engine/community.ts:1131-1157,1325-1360` | source-verified | pass |
| Integrity | no hidden truth in status | `src/farmbench/tools/registry/wildlife.ts:184-200,207-259` | source-verified | **fail** - WLD-vole-M1 |

## Trace

Scouting stores at most 12 fresh records (30-day staleness). Alerts fire at >= 0.3 observed pressure with an enabling tool, and the Night pass files a real neighbour `crop_damage` complaint at >= 0.55. The field observation block publishes the advisory pressure/age/confidence/stale. Missing: the alert payload omits the threshold and active controls (WLD-vole-L3), status has no explicit `nextStep` field, and status returns exact hidden-derived numbers when the sighting is stale.

## Verdict

Observation: **partially functional**.
