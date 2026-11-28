# Stage 6: Alerts and standing — vertebrate-pest-farmer

## Stage verdict

Fully functional (source-verified).

## Scope

High-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement and neighbour-standing effects.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `wildlifeAlerts` and `buildObservation` publish alerts with enabling tools | source-verified |
| Reachable | Alert seams require field observations/controls | source-verified |
| Executed | `wildlifeCropDamageComplaint` -> `recordNeighbourComplaint` -> `applyCommunityComplaintEvents` | source-verified |
| Effective | Standing effects settle through community Night pass | source-verified |
| Observable | Alerts carry `requires`/`enablingTool` | source-verified |
| Settled | `postLedgerEntry`/Night settlement | source-verified |
| Repeatable | Dated complaints and bounded records | source-verified |

## Positive path

A high-pressure stale observation yields an actionable alert naming the enabling tool and a complaint settles standing.

## Negative / guard path

No seam yields no wildlife alerts; complaint gating uses published `COMMUNITY_COMPLAINT_KINDS`.

## Exact source citations

- src/farmbench/engine/wildlife.ts#wildlifeAlerts#wildlifeCropDamageComplaint#observedWildlifePressure
- src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS#recordNeighbourComplaint#applyCommunityComplaintEvents
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
