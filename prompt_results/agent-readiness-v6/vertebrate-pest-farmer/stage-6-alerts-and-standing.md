# Stage 6: Alerts and standing — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

High-pressure alerts, stale observations, crop-damage complaints, Night complaint settlement and neighbour-standing effects; alert-enabling tools must exist.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_wildlife_status` (`*`), community tools (`M/A/E`) and observation tools registered | source-verified |
| Provider schema / fallback / aliases | Community/field keys exposed through their entries | source-verified |
| Dispatcher validation | Standard phase/domain gates | source-verified |
| Handler | `wildlifeAlerts` emits pressure and crop-damage alerts naming `scout_wildlife`, `install_wildlife_control`, `file_complaint` | source-verified |
| Engine mutation | `wildlifeCropDamageComplaint` produces a `crop_damage` signal from fresh observed pressure ≥ 0.55; `recordNeighbourComplaint`/`applyCommunityComplaintEvents` adjust standing at Night | source-verified |
| Scheduler / Night caller | `applyCommunityComplaintEvents` is called from the Night community pass | source-verified |
| Persisted state / invariants | Community standing and complaint records persist | source-verified |
| Observation / alert | `buildObservation` publishes wildlife/community alerts and enabling tools | source-verified |
| Ledger / NAV / scoring | Standing feeds a signed NAV adjustment through scoring | source-verified |

## Positive path

A fresh high-pressure observation raises a high-severity alert, files a crop-damage complaint through the Night pass and reduces neighbour standing.

## Negative / guard path

No fresh observation yields no alert/complaint; fields without a wildlife seam are silent. Status can still display stale pressure (M-62-1), so the agent may see a high number without the corresponding alert.

## Exact source citations

- src/farmbench/engine/wildlife.ts#wildlifeAlerts#wildlifeCropDamageComplaint#freshWildlifeObservation
- src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS#recordNeighbourComplaint#applyCommunityComplaintEvents
- src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/scoring.ts#scoreFarmRun

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-62-1 (Medium)** — stale status pressure can disagree with freshness-gated alerts.
