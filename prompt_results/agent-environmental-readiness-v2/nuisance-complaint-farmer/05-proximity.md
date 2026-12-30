# 5. Proximity

## Scope

`nearestSensitiveNeighbour`, `wildlifeAlerts` — are complaints spatially and
causally plausible?

## What works (runtime-probed)

- **Distance-sorted sensitive neighbour.** On seed 1
  `nearestSensitiveNeighbour` resolves to `neighbour-creek` (water_body, 0.4 km)
  ahead of `neighbour-apiary` (beekeeper/sensitive, 0.6 km), `neighbour-orchard`
  (sensitive crop, 1.2 km) and `neighbour-town` (2.5 km). It filters by
  `DRIFT_KIND_MAX_DISTANCE_KM` (1.5 km farm/beekeeper/water body, 3 km
  town/food bank/co-op) and requires beekeeper/water body/sensitive crop/town.
- **Drift geometry is real.** `driftComplaintRisk` composes wind speed (capped
  1.5), downwind alignment via `NEIGHBOUR_BEARING_DEG`, proximity
  `1/(1+d²)` and an optional buffer; `get_drift_risk` returned risk 0.694 at
  seed-1 default wind with `decision: HOLD` at the 0.25 tolerance and the water
  setback check (400 m ≥ 30 m, no violation).
- **Causal targeting is kind-aware and plausible.** Causal noise → Milltown
  (town, 2.5 km), causal trespass → Hansen farm (0.8 km), causal odour/runoff →
  Cedar Creek (0.4 km). `get_drift_risk` returns `cropNeighbours: ["neighbour-hansen"]`
  for corn — the adjacent corn farm is correctly in the drift party list.
- **Wildlife rail is wired.** `wildlifeAlerts` on a field with a fresh
  75% deer observation returned two alerts (pressure and
  `wildlife:F-001:crop_damage`, `enablingTool: install_wildlife_control`), and
  the night consumer created `NOTICE-WILDLIFE-CROP-DAMAGE-F-001-0-120` plus a
  `crop_damage` complaint record on the target neighbour.
- **`get_drift_risk` also exposes the water setback gate** and the neighbour
  table (`communityReport`).

## What is broken or missing for an AI agent

1. **The adjacent corn farm is invisible to `nearestSensitiveNeighbour`.**
   `neighbourIsDriftExposed(neighbour, 'corn')` is true for `neighbour-hansen`
   (0.8 km, corn), but `nearestSensitiveNeighbour` (community.ts:1151) filters
   out plain `farm` neighbours unless they are sensitive crop/water body. So
   event- and causal-drift complaints always land on the creek (0.4 km) and never
   on the farm actually growing the sprayed crop, while the spray-drift path
   (`crop-interventions.ts:414`) does select the exposed farm.
2. **Wildlife crop damage targets the wrong neighbour.** The night wildlife
   complaint (`community.ts:1647`) uses
   `nearestSensitiveNeighbour(updated) ?? neighbours[0]` regardless of which
   field was damaged; on seed 1 a deer-damaged corn field generates a complaint
   filed *by Cedar Creek* (a water body). It is spatially adjacent to the farm
   but causally odd; the field's nearest land neighbour is never considered.
3. **Event-sourced complaints ignore the kind target rules** — see stage 3
   finding 2 (event noise → Hansen instead of the town; event odour → Hansen
   instead of the creek).
4. **`file_complaint` has no proximity gate.** A complaint against
   `neighbour-coop` at 4.2 km is accepted (probed `OK`), so the farm can dock
   any neighbour regardless of distance. This may be intentional (a phone
   complaint) but it means the spatial model is not enforced on the agent's own
   complaints.
5. **The event path targets `neighbours[0]` by list order** for odour/noise/
   trespass, which is incidental to any distance logic and differs between seeds.

## Fixes (file/symbol level)

- `src/farmbench/engine/community.ts:1151` — include crop-matched drift-exposed
  `farm` neighbours (or add a `nearestDriftExposedNeighbour` helper used by
  drift event selection) so the corn farm can be the drift party.
- `src/farmbench/engine/community.ts:1647` and `1758` — resolve wildlife and
  event targets through `complaintTargetForKind` (and a field-aware nearest
  neighbour for crop damage) instead of `neighbours[0]` / the sensitive filter.
- `src/farmbench/engine/community.ts:1758` — as above, replace the
  `neighbours[0]` branch.
- `src/farmbench/tools/registry/community.ts:1662` — if proximity should gate
  farm-filed complaints, reject neighbours beyond a published radius with an
  `OUT_OF_RANGE` code and an `enablingTool: get_community` hint.

## Evidence

- `probes/probe-proximity.seed1.out` — sorted neighbour table, drift exposure
  flags, `nearestSensitiveNeighbour`, `get_drift_risk`, wildlife alerts and the
  night crop_damage complaint, far-neighbour acceptance.
- `probes/probe-recording.seed1.out` — causal targets per kind.
- `probes/probe-taxonomy.seed1.out` — event targets per kind.
