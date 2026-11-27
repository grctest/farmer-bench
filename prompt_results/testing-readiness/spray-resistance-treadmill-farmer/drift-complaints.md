# Drift and complaints

Drift consequences are live and neighbour standing moves; the `crop_damage` complaint kind is now reachable through wildlife pressure.

- **S** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` calls `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (`:878`) with the sprayed field, effect data and ticket multiplier; the helper moves standing through `src/farmbench/engine/community.ts#recordNeighbourComplaint`. `lat.md/community-welfare.md#Community standing` and `lat.md/crop-operations.md#Interventions` document the consequence.
- **S** `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` includes `crop_damage`, and `wildlifeCropDamageNightSignals` (`:796`) emits typed `crop_damage` complaints from fresh wildlife pressure (`wildlife.ts#wildlifeCropDamageComplaint:536`). **STALE:** earlier "declared but never emitted" finding.
- **S** work-window smoke/lightning flags are computed by `src/farmbench/engine/work-windows.ts#workWindowForDay` and surfaced by `manage_work_windows`/observation; `assessWorkWindow` has no spray/harvest tool caller (grep over `src/`), so ignoring setbacks is not blocked by the wind/smoke status alone — related to SR-3 below.
- **R** no full-season drift count was reproduced in this pass; the standing-movement call chain is source-verified only.

Verdict: complaints are real and typed; wind/smoke “setback” gating remains advisory rather than a hard spray block.
