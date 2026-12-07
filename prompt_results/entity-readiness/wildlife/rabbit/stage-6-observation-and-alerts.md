# Stage 6 - Observation and alerts

Sightings are bounded, noisy, age-limited records; alerts and status disclose species,
pressure, age, controls and efficacy. Two honesty gaps: the status tool uses exact
hidden pressure when the sighting is stale, and a scout can claim activation without
writing a seam.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `wildlifeObservation` | `src/farmbench/engine/wildlife.ts:234-271` | source-verified | Bounded noise, 0.5-2 clamp, all-zero stays zero |
| Exposed | `recordWildlifeObservation` | `:752-805` | source-verified | 12 cap, 30-day filter, unique ids, seam creation |
| Exposed | `scout_wildlife` | `tools/registry/wildlife.ts:29-110` | source-verified | Charges scouting cost, posts ledger |
| Observable | `wildlifeAlerts` | `wildlife.ts:808-859`; wired `engine/observe-views.ts:3397` | source-verified | >=0.3 alert with enabling tool; >=0.55 high |
| Observable | `get_wildlife_status` | `tools/registry/wildlife.ts:160-264` | source-verified | Pressure, age, stale, damage factor, controls |
| Observable | night complaint | `engine/community.ts:1085-1111`, `1268-1300` | source-verified | Bounded crop_damage complaint from fresh sighting |
| Effective | staleness | `freshWildlifeObservation` `:535-550` | source-verified | >30 days stale for alerts/status; damage uses hidden pressure |

## Trace

`scout_wildlife` -> `wildlifeObservation` -> `recordWildlifeObservation` -> ledger.
`get_wildlife_status` publishes `observedWildlifePressureStatus` (`:575-603`) and
per-control efficacy. Alerts are included in the observation tail
(`observe-views.ts:3397`).

Defect A: an all-zero scout on an unseamed field leaves state unchanged
(`wildlife.ts:777-782`) but the tool reports `seamActive:true, damageModelActivated:true`
(`tools/registry/wildlife.ts:101-102`).
Defect B: with no fresh sighting, status recommendations and install payback read exact
`wildlifePressure` (`tools/registry/wildlife.ts:184-188,236-245`; `wildlife.ts:672-676`).

## Gate verdict

Observable: **pass with defects** (`WLD-RABBIT-01`, `WLD-RABBIT-02`, `WLD-RABBIT-09`).
