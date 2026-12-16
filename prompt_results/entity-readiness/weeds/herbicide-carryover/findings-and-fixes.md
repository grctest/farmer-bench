# Findings and fixes - herbicide carryover

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| HC-01 | Medium | Only the planting gate consumes carryover; no re-entry or rotation advisory prices it. | Publish carryover on the rotation and re-entry readouts (or document the single gate). | Positive: an agent sees the residue before choosing a successor. Negative: the planting gate is unchanged. |
| HC-02 | Low | No fixed-seed carryover economics lane. | Add a plant-early-vs-wait lens. | Positive: the early arm loses stand; the wait arm does not. Negative: a clean field is identical. |
| HC-03 | Low | Carryover decay is a generic organic-matter formula, not product-specific. | Consider per-product half-lives if labels differ; otherwise document the single model. | Positive: a long-residual product persists longer. Negative: a short one clears. |

## Not re-reported (resolved in current source)
`carryoverPlantBackMet` is live at the planting tool, returning `PLANT_BACK_RESIDUE`
with `requiredDays`; `decayHerbicideCarryover` has a Night writer and carryover
reaches graded settlement.
