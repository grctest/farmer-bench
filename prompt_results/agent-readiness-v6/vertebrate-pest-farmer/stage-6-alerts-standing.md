# Stage 6 - Alerts and standing

Trace high-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement, and neighbour-standing effects.

Verdict: **Partially functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | Alerts surface through farm observation: `src/farmbench/engine/observe-views.ts:4500` spreads `wildlifeAlerts(state)`; the status tool lists greenhouse-style alerts separately. | source-verified |
| Executed | `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (`:835-885`) reads fresh observations only and raises a medium/high alert at pressure >= 0.3 with an enabling tool (`scout_wildlife` when controls are active, otherwise `install_wildlife_control`), plus a crop-damage alert at >= 0.55. | source-verified |
| Night | `src/farmbench/engine/community.ts#applyWildlifeNightComplaints` (`community.ts:1314-1360`) runs from `applyCommunityComplaintEvents` (`:1510`), which is called by the Night lifecycle (`src/farmbench/engine/finance/lifecycle-night.ts:24`). It maps fresh wildlife pressure >= 0.55 into a bounded `crop_damage` neighbour complaint (at most one notice per 7 days per field/family, `:1325-1341`). | source-verified |
| Standing | `recordNeighbourComplaint` (`community.ts:650-...`) applies the standing penalty; `crop_damage` is a published complaint kind (`community.ts:128`). | source-verified |
| Recoverable | The alert names the next tool; the complaint is bounded and deduplicated. | source-verified |
| Gap | Once the sighting is older than 30 days, `freshWildlifeObservation` returns undefined, so both the alert and the complaint stop while hidden damage continues. The agent is never told to re-scout. | source-verified |

## Trace

- Fresh high pressure -> alert with enabling tool -> install control (or scout again).
- Night -> `wildlifeCropDamageComplaint(field, clock)` for each field -> top bounded signals -> `recordNeighbourComplaint(next, target.id, clock, { kind: 'crop_damage', magnitude })` -> notice `CROP_DAMAGE_COMPLAINT`.
- Stale -> no alert, no complaint, damage unchanged (the field observation reports `stale: true` but no active alert).

## Notes

- A stale observation is only visible if the agent re-reads field status; the alert stream is silent. This is the observable side of W-01.
