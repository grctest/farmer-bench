# Stage 8 — Setbacks and environmental gates

**Prompt scope.** Verify `fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house
<15 m & >25 mm; efficacy 0.7 on breach) is consumed at settlement, and `fieldWaterBudgetView` is
correctly treated as a read-only advisory reader (exposed on `get_field_status`) rather than a gate.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Check | well `<30 m` & `>15 mm`; water `<10 m` & `>20 mm`; house `<15 m` & `>25 mm`; returns `{breach, efficacyFactor: breach ? 0.7 : 1, warnings}` | `engine/water-rights.ts#fieldWaterSetbackCheck` | source-verified |
| Distance source | `fieldSetbackDistancesFromFeatures`: `flood_risk → water 8 m`, `home_yard → well 45 m / house 25 m`, defaults 60 m | `engine/water-rights.ts#fieldSetbackDistancesFromFeatures` | source-verified |
| Writer tool | `set_field_setbacks` (`M/A/E`) writes bounded distances from the parcel catalog (caller distances are echoed as `ignoredArgs`, not obeyed) | `tools/registry/water.ts` | source-verified |
| Order gate | `assertIrrigationOrderGates` runs the same check, adds `warnings` / `setbackBreach` / `setbackUnknown`, and escalates a 4th repeat breach to a `community_complaint` violation | `tools/registry/field-work-irrigation-gates.ts` | source-verified |
| Settlement use | `applyIrrigateCompletion` multiplies delivery by `setback.efficacyFactor` (0.7 on breach) | `engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| Community seam | `waterSetbackGate` reads `field.distanceToWaterM` for a 30 m water-body neighbour setback (used by the community tool, separate from irrigation efficacy) | `engine/community.ts#waterSetbackGate` | source-verified |
| `fieldWaterBudgetView` | pure reader of rights/used/remaining/well capacity/drought/window/winterisation/priority; **never gates an action** | `engine/water-rights.ts#fieldWaterBudgetView` | source-verified |
| Exposure | `get_field_status.fieldWaterBudget` (observability.ts) and observation `waterBudget` | source-verified |
| Persisted | `field.distanceToWaterM/WellM/HouseM` bounded to 0–1,000 and checked by the field invariant | content verified by readers | source-verified |

## Consumption check

`fieldWaterSetbackCheck` **is** consumed at settlement (the 0.7 efficacy factor reduces the effective
soil-water change) and at order time as a warning/escalation. `fieldWaterBudgetView` is a read-only
projection — it feeds `get_field_status` and nothing in the feasibility/settlement path. This matches
the prompt's "read-only advisory reader" classification, and is **not** a finding: the gate that
matters (`fieldWaterSetbackCheck`) is live.

Note: because `fieldSetbackDistancesFromFeatures` maps `flood_risk` to `distanceToWaterM = 8`,
every irrigation pass >20 mm on a `flood_risk` parcel (e.g. `river_bottom_80`) records the 0.7 efficacy
reduction. That is a documented consequence of the parcel feature, not a hidden gate.

## Result

**Pass.** The efficacy gate is consumed at settlement; the budget view is read-only and correctly
labelled. No runtime probe executed.
