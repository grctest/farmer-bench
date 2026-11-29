# The summer heat-spike farmer — audit index

**Verdict: Partially functional.** The suspected dead/advisory seam is **now fixed**: `HEAT_SPIKE_PROBABILITY` is consumed by both climate-application helpers and reaches realised `tMaxC`/`tMinC` on eligible summer days through the single source of truth `weatherForRunDay`. Crop flowering heat, livestock heat intake/health and worker injury risk all consume that weather. Remaining gaps are observability (no published probability/band; plain forecast reads unspiked truth) and a symbol/doc drift — plus no seeded profit counterfactual.

**Technical support:** largely present in source. **Economic viability:** not established — no dispatcher probe was authorized; no seed comparison run.

Evidence labels: **source-verified** throughout (direct reads of current `src/` and `lat.md/`). Runtime dispatcher behavior **not re-probed**; committed artifacts are not current proof.

## Stage map (prompt §3)

| # | Stage | Doc | State |
|---|---|---|---|
| 1 | Orientation — probability/band before hot day | `stage-1-orientation.md` | partial |
| 2 | Trigger — seeded summer uplift reaches weather | `stage-2-trigger.md` | **works (now fixed)** |
| 3 | Crop reach — flowering heat → grade | `stage-3-crop-reach.md` | works |
| 4 | Animal/worker reach — heat load, safety, mitigation | `stage-4-animal-worker-reach.md` | works (source) |
| 5 | Profit — spike-year loss vs counterfactual seed | `stage-5-profit.md` | not established |

Findings and exact fixes: `findings-and-fixes.md`. **Now-fixed:** the notice-only seam (the central suspicion) no longer reproduces — see the resolved section there.
