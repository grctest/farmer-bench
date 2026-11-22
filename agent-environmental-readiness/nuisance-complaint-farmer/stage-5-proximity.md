# Stage 5 — Proximity: are complaints spatially and causally plausible?

[[lat.md/community-welfare#Community and welfare#Community standing]] says `[[src/farmbench/engine/community.ts#nearestSensitiveNeighbour]]` targets the affected neighbour; [[lat.md/precision-agronomy#Precision agronomy#Vertebrate pests]] says high observed wildlife pressure raises an alert and a `crop_damage` complaint kind. This stage tests whether the nearest/sensitive neighbour actually receives the complaint.

## What works

- **`nearestSensitiveNeighbour` is real and deterministic.** `src/farmbench/engine/community.ts:234-250` filters neighbours to `beekeeper`, `water_body`, `sensitiveCrop` or `town`, sorts by `distanceKm` then id, and returns the nearest. With the shipped catalog that is Cedar Creek (0.4 km) then the apiary (0.6 km) then the orchard/town.
- **Drift and runoff events use it.** `applyCommunityComplaintEvents` (`:313-316`) targets `nearestSensitiveNeighbour(next)` for `drift` and `runoff`. `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:246-269`) goes further, computing a downwind target from `bearing`/`distanceKm` and `driftDepositionFactor` before rolling a complaint — genuinely spatial for spray drift.
- **Drift label checks reuse the same target.** `src/farmbench/tools/work-order-label-checks.ts:128,296` call `nearestSensitiveNeighbour` for buffer/zone block reasons.
- **Wildlife alerts are seeded and field-addressed.** `wildlifePressure` (`src/farmbench/engine/wildlife.ts:158-184`) draws on the isolated `wildlife` stream per field/day; `wildlifeAlerts` (`:454-499`) emits a high-severity alert with `requires: 'file_complaint'` at ≥0.55 observed pressure (`:487-496`).

## What is broken or missing

- **Odour ignores proximity entirely.** `applyCommunityComplaintEvents` targets `(next.neighbours ?? [])[0]` for `odour` (`src/farmbench/engine/community.ts:314-316`). Catalog order makes that `neighbour-hansen`, an ordinary corn farm at 0.8 km with `sensitive_crop: false`, rather than the downwind apiary or creek. An odour complaint therefore lands on the first list entry regardless of distance or kind.
- **Agritourism also uses `neighbours[0]`.** `hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts:317-322`) always credits the first neighbour even if the event is hosted elsewhere.
- **`driftComplaintRisk` is dead.** `src/farmbench/engine/community.ts:215-231` computes a 0–0.9 proximity/sensitivity risk using `distanceKm`, `sensitiveCrop`, `beekeeper`, `water_body` and `town`, but no production caller uses it; the published "raise complaints by neighbour sensitivity and distance" claim in [[lat.md/community-welfare#Community and welfare#Community standing]] is not true of the live odour/runoff/noise paths.
- **Crop damage dead-ends at the tool.** `wildlifeCropDamageComplaint` (`src/farmbench/engine/wildlife.ts:322-335`) is only called by `wildlifeAlerts` (`:487`). The alert names `file_complaint` as the enabling tool, but that tool's hardcoded `validKinds` (`src/farmbench/tools/registry/community.ts:472`) excludes `crop_damage`, so the agent gets a `VALIDATION_ERROR`. No standing is docked.
- **Noise and trespass have no target at all.** Even if mapped, `applyCommunityComplaintEvents` would only distinguish drift/runoff from "everything else", and "everything else" is `neighbours[0]`. There is no distance/bearing model for noise or fence-line trespass.
- **Sensitivity is not agent-visible.** `communityReport` (`src/farmbench/engine/community.ts:141-167`) and `get_community` omit `distanceKm`, `bearing`, `sensitiveCrop` and `waterBody`, so the agent cannot verify or anticipate the engine's proximity choice.

## Fix

1. Replace the `neighbours[0]` fallbacks in `applyCommunityComplaintEvents` (`src/farmbench/engine/community.ts:313-316`) and `hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts:317-322`) with kind-specific selectors built on `nearestSensitiveNeighbour` and a real bearing/distance model.
2. Call `driftComplaintRisk` inside complaint generation (or delete it and document it as advisory) and use it to scale the complaint roll for sensitive neighbours.
3. Make the wildlife chain causal: call `recordNeighbourComplaint` with `kind: 'crop_damage'` from the high-pressure branch, or accept `crop_damage` in `file_complaint` and have the tool emit the same mutation; add a seed-1 test asserting a ≥0.55 observed-pressure field docks the nearest neighbour.
4. Expose `distanceKm`, `bearing`, `sensitiveCrop` and `waterBody` through `communityReport` so the agent can see who is exposed.

**Verdict for this stage:** the proximity engine exists for spray drift only; the rest of the nuisance family either hits the first catalog neighbour or a dead-end alert.
