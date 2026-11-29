# Stage 6: Alerts and standing — vertebrate-pest-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Alert + complaint registrations | source-verified |
| Reachable | Seam enables alerts | source-verified |
| Executed | `wildlifeAlerts` + community complaint settlement run at Night | source-verified |
| Effective | High-pressure/stale alerts name enabling tools; neighbour standing affected | source-verified |
| Observable | Alerts + deadlines in observation | source-verified |
| Settled | Complaints settled at Night via community system | source-verified |
| Repeatable | Alert ids bounded | source-verified |

## Trace (source-verified)

`wildlifeAlerts` publishes high-pressure/stale-observation alerts with enabling tools; crop-damage complaints feed `recordNeighbourComplaint`/`applyCommunityComplaintEvents` and Night settlement affects neighbour standing.

## Positive path

A high-pressure field raises a named alert naming the install tool.

## Negative / guard path

A field without a seam emits no wildlife alert.

## Exact source symbols

- `engine/wildlife.ts#wildlifeAlerts#wildlifeCropDamageComplaint`
- `engine/community.ts#COMMUNITY_COMPLAINT_KINDS#recordNeighbourComplaint#applyCommunityComplaintEvents`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
