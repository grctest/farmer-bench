# Stage 5 — Proximity

**Verdict: Works, with one partially caller-controlled source.**

**Design intent.** `lat.md/environmental-systems.md` and the prompt expect complaints to be spatially and causally plausible.

**Source-verified trace (S).**
- `community.ts#nearestSensitiveNeighbour` (`:612`) selects the nearest sensitive neighbour from persisted neighbour state; used for drift/runoff in `#applyCommunityComplaintEvents:1110-1113`, in `tools/work-order-planning.ts:454,491` and `tools/work-order-label-checks.ts:145,387` for label drift checks.
- `wildlife.ts#wildlifeAlerts` (`:710`) produces causal wildlife/trespass signals; consumed in `observe-views.ts:2872`.
- `community.ts#causalComplaintSignals` and `#complaintTargetForKind` (referenced at `:1140-1152`) map nuisances to targets and magnitudes; odour/noise/trespass target the first neighbour while drift/runoff target the nearest sensitive one.

**Runtime probe (R).** Not run (needs neighbour fixtures); selection logic source-verified.

**What works / gaps.** Spatial targeting is real for drift/runoff and wildlife alerts are live. Gap: neighbour coordinates come from catalog data (`src/farmbench/catalog/data/community/neighbours.json`), so the agent cannot change where neighbours live — correct for anti-forgery, but odour/noise/trespass are assigned to the first neighbour rather than the nearest affected one.

**Fix.** Use `nearestSensitiveNeighbour` for all nuisance kinds, not just drift/runoff (`community.ts#applyCommunityComplaintEvents:1110-1113`), so noise/odour complaints are spatially plausible (Low).
