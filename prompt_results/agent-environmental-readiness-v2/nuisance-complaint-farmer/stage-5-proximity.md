# Stage 5 — Proximity

**Verdict: works, with one spatial-assignment gap.** **[source-verified]**

**Design intent.** `lat.md/environmental-systems.md` and the prompt expect complaints to be spatially and causally plausible.

**Current source trace.**
- `community.ts#nearestSensitiveNeighbour` (612) selects the nearest sensitive neighbour from persisted neighbour state; used for drift/runoff in `#applyCommunityComplaintEvents:1110-1113`, and in `tools/work-order-planning.ts:454,491` and `tools/work-order-label-checks.ts:145,387` for drift checks.
- `wildlife.ts#wildlifeAlerts` (710) produces causal wildlife/trespass signals; consumed in `observe-views.ts` (~2921).
- Other kinds target `(neighbours ?? [])[0]` at `community.ts:1110-1113`; `complaintTargetForKind` is used for causal signals at ~1151. **[source-verified]**

**Runtime probe.** Not run (needs neighbour fixtures); selection logic source-verified.

**What works / gaps.** Spatial targeting is real for drift/runoff and wildlife alerts are live. Gap: odour/noise/trespass are assigned to the first neighbour rather than the nearest affected one, which is spatially implausible. **[source-verified]**

**Fix (Low).** Use `nearestSensitiveNeighbour` for all six kinds, falling back to the first neighbour only when none is sensitive (`community.ts#applyCommunityComplaintEvents:1110-1113`).
