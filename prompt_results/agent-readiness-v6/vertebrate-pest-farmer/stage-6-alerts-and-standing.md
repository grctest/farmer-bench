# Stage 6 - Alerts and standing

Trace high-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement and neighbour standing.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `wildlifeAlerts` is merged into observation; community complaint tools exist. |
| Reachable | Pass | Requires a wildlife seam and a fresh observation above threshold. |
| Executed | Pass | Alert and Night complaint paths run from persisted observations. |
| Effective | Partial | Complaints key off observed pressure, not remaining damage after controls. |
| Observable/recoverable | Pass | Alerts name `scout_wildlife` or `install_wildlife_control`; stale status is labelled. |
| Settled/durable | Pass | Complaints and notices persist through `recordNeighbourComplaint`.
| Repeatable/economical | Partial | A protected field can still generate complaints. |

## Trace

- **Tool/schema:** `get_observation`; `file_complaint`/`respond_to_complaint` for the community side.
- **Registration/availability:** wildlife alerts are part of the observation tail; community tools are normal entries.
- **Handler/engine mutation:** `wildlifeAlerts` requires `field.wildlife`, a fresh observation and pressure >= 0.3; it picks the top species, sets enabling tool to `scout_wildlife` if any active control exists else `install_wildlife_control`, and adds a crop-damage alert at >= 0.55 (`src/farmbench/engine/wildlife.ts:807-858`). `wildlifeCropDamageComplaint` uses `observedWildlifePressure >= 0.55` and ignores installed controls (`605-619`).
- **Night caller:** `applyCommunityComplaintEvents` runs from the Night lifecycle (`src/farmbench/engine/finance/lifecycle-night.ts:10-24`); it converts up to the bounded number of fresh wildlife signals into a `crop_damage` complaint against the nearest sensitive neighbour and writes a `CROP_DAMAGE_COMPLAINT` notice (`src/farmbench/engine/community.ts:1085-1110`, `1277-1315`).
- **Persisted state/invariants:** wildlife observations; neighbour complaint records and notices.
- **Observation/alert:** wildlife alert ids; crop-damage complaint notice.
- **Ledger/NAV:** standing affects market terms; the complaint itself is not a cash posting in this path.
- **Source symbol:** `src/farmbench/engine/wildlife.ts#wildlifeAlerts`; `#wildlifeCropDamageComplaint`; `src/farmbench/engine/community.ts#applyCommunityComplaintEvents`.
- **Evidence class:** source-verified.

## Stage result

Alerts and Night settlement are wired, and stale sightings are excluded from both. A control that reduces actual damage does not reduce the complaint signal, because the complaint reads raw observed pressure (IC-62-2).
