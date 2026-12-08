# Stage 3 — Conveyance

Question: do `waterwayConveyanceShare` and `waterwaySedimentLossKgHa` carry the routed mass
into the waterway?

Verdict: **Partially functional.** The waterway conveyance and sediment math is live for
field erosion, but the yard-runoff routing does not use it: routed yard mass is never carried
into the waterway by the documented helper chain.

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Conveyance share | `waterwayConveyanceShare` (`src/farmbench/engine/tile-drainage.ts:361-365`) | source-verified |
| Sediment loss | `waterwaySedimentLossKgHa` (`tile-drainage.ts:618-636`) | source-verified |
| Live seam | `waterwaySedimentLossForField` (`tile-drainage.ts:643-658`) | source-verified |
| Live caller | agronomy `agronomy.ts:1462`; observability `observability.ts:2437` | source-verified |
| Yard link | `yardRunoffRouting` takes no waterway input and returns no mass (`tile-drainage.ts:686-708`) | source-verified |
| Yard→waterway | `drainageNightEffects` computes only `yardRunoff` + `decayed`; no sediment call (`tile-drainage.ts:768-787`) | source-verified |
| Early warning | `drainageRetentionReadout` exposes retention only (`observe-views.ts:725-727`) | source-verified |

## Per-stage trace

- Tool/schema: `get_field_status`/observability expose waterway sediment for fields.
- Registration: `waterwaySedimentLossForField` is imported by `agronomy.ts:124` and
  `observability.ts:139`.
- Handler: conveyance share rises with waterway fraction and condition; sediment loss falls
  as conveyance rises (`(1 - 0.25*conveyance)`).
- Engine mutation: agronomy applies the field sediment loss to soil/erosion.
- Night caller: the yard leg in `advanceDrainageNight` does not call the sediment helper.
- Persisted state: field erosion is persisted; yard routing is not.
- Observation: field retention readout only.
- Ledger/NAV: field erosion reaches nutrient/erosion debits; yard mass does not.
- Evidence class: source-verified.

## Notes

- The helper math is real and consumed, so Stage 3's "conveyance" half works for fields. For
  the yard lens the routed contamination is a scalar `contaminationRisk` with no mass and no
  waterway transport. F78-5 (Medium; re-graded from "Low/Medium" in the enhancement pass).
