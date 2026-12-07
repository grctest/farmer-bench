# Stage 6 - Observation and alerts

Sightings are bounded, noisy, age-limited records; alerts and status disclose species,
pressure, age, controls and efficacy. Two honesty gaps: `get_wildlife_status` uses exact
hidden pressure for recommendations when the sighting is stale, and `scout_wildlife`
can claim the damage model was activated when no seam was written.

## Evidence matrix

| Gate | Symbol | Source | Evidence | Result |
|---|---|---|---|---|
| Exposed | `wildlifeObservation` | `src/farmbench/engine/wildlife.ts:234-271` | source-verified | Bounded noise `(raw-0.5)*0.5*mult`, clamp 0.5-2, all-zero stays zero |
| Exposed | `recordWildlifeObservation` | `:752-805` | source-verified | 12-record cap, 30-day filter, unique `WS` ids, creates seam |
| Exposed | `scout_wildlife` | `tools/registry/wildlife.ts:29-110` | source-verified | Charges `scoutingCostCents`, posts ledger, records sighting |
| Observable | `wildlifeAlerts` | `wildlife.ts:808-859`; wired at `engine/observe-views.ts:3397` | source-verified | Pressure >= 0.3 alert with `enablingTool`; >= 0.55 high + crop_damage |
| Observable | `get_wildlife_status` | `tools/registry/wildlife.ts:160-264` | source-verified | Reports observedPressure, age, stale, damage factor, controls, recommendations |
| Observable | night complaint | `engine/community.ts:1085-1111`, `1268-1300` | source-verified | Bounded crop_damage complaints from fresh observation |
| Effective | staleness | `freshWildlifeObservation` `:535-550` | source-verified | >30 days is stale for alerts/status; damage still follows hidden pressure |

## Trace

`scout_wildlife` -> `wildlifeObservation` -> `recordWildlifeObservation` -> ledger.
`buildObservation` publishes the static control catalogue (`observe.ts:591-602`) and
`wildlifeAlerts` (`observe-views.ts:3397`). `get_wildlife_status` computes
`observedWildlifePressureStatus` (`wildlife.ts:575-603`) and per-control efficacy.

Defect A: on an unseamed field with an all-zero observation,
`recordWildlifeObservation` returns unchanged state (`:777-782`) yet the tool returns
`seamActive: true, damageModelActivated: true` (`tools/registry/wildlife.ts:101-102`).
Defect B: `get_wildlife_status` falls back to unnoised `wildlifePressure` when there is
no fresh sighting (`tools/registry/wildlife.ts:184-188,236-245`).

## Gate verdict

Observable: **pass with defects** (`WLD-VOLE-01`, `WLD-VOLE-02`, `WLD-VOLE-09`).
Recoverable: stale sightings are recoverable by scouting again.
