# Stage 6: Alerts and standing — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

High-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement and neighbour-standing effects.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Alert generation | `wildlifeAlerts` requires a fresh observation and pressure ≥ 0.3; high severity ≥ 0.55 | source-verified |
| Enabling tools | Alerts name `install_wildlife_control`/`scout_wildlife`; complaint alert requires `file_complaint` | source-verified |
| Complaint creation | `wildlifeCropDamageComplaint` derives from fresh observed pressure and is called from `wildlifeAlerts` | source-verified |
| Community path | `COMMUNITY_COMPLAINT_KINDS`, `recordNeighbourComplaint`, `applyCommunityComplaintEvents` settle standing effects | source-verified |
| Observation | Alerts are published through `buildObservation` | source-verified |
| Freshness | Stale observations generate no alert; status flags staleness | source-verified |
| Ledger / NAV | Standing effects are priced by the community/NAV buckets | source-verified |
| Advisory label | Status exposes `economicPayback` without `economicPaybackAdvisoryOnly` | source-verified |

## Positive path

A fresh high-pressure reading produces an alert naming the next control tool and, when warranted, a crop-damage complaint alert naming `file_complaint`.

## Negative / guard path

A field with no seam or a stale observation is silent. **M-62-2:** the payback boolean in status is advisory-only in the helper but is published without that qualification.

## Exact source citations

- src/farmbench/engine/wildlife.ts#wildlifeAlerts#wildlifeCropDamageComplaint#wildlifeTreatmentDecision
- src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS#recordNeighbourComplaint#applyCommunityComplaintEvents
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-2 (Medium):** advisory payback published as if it were a binding decision.
