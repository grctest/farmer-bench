# Stage 5 — Proximity (nuisance-complaint farmer)

## Design intent

`lat.md/community-welfare.md#Community standing` and `lat.md/precision-agronomy.md` intend complaints to be spatially and causally plausible: the exposed/sensitive neighbour should be the complainer, not an arbitrary first row.

## Exposed / reachable / functional — fully ready

- `nearestSensitiveNeighbour` (`src/farmbench/engine/community.ts#nearestSensitiveNeighbour:331-347`) sorts beekeeper/water_body/sensitiveCrop/town neighbours by distance then id. It is live in event targeting (`:815-818`), causal/wildlife targeting (`complaintTargetForKind:390-413`, `applyWildlifeNightComplaints:710-713`), `get_drift_risk` fallback, spray label checks (`tools/work-order-label-checks.ts:128`), and `respond_to_complaint` neighbour selection (`tools/registry/community.ts:682-685`).
- `complaintTargetForKind` (`:390-413`) is kind-specific: noise → nearest town, trespass → nearest farm/town, others → `nearestSensitiveNeighbour`; the old `neighbours[0]` shortcuts are gone.
- `driftComplaintRisk` (`community.ts:290-328`) is continuous over wind speed, direction, distance and sensitivity, and is live via `get_drift_risk` (`tools/registry/community.ts:745-765`).
- `wildlifeAlerts` (`src/farmbench/engine/wildlife.ts`, imported at `observe-views.ts:197`) is aggregated into the observation tail (`observe-views.ts:1761`), and `wildlifeCropDamageComplaint` feeds nightly crop_damage complaints through `applyWildlifeNightComplaints` (`community.ts:687-733`). Security alarms produce trespass complaints (`applySecurityNightComplaints:735-779`), with an investigation restoring standing.

## Broken / missing for an AI agent

- None blocking. Spatial plausibility is enforced on both the complaint-generation and observation sides.

## How to fix

None required; optionally publish the exact neighbour id and computed distance in complaint alert data so the agent can verify the engine's target without a separate `get_community` call.
