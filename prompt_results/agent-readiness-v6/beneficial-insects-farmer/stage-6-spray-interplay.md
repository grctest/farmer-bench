# Stage 6 - Spray interplay

Verify sprays expire releases as advertised and that avoided REI, drift, resistance, coverage, and fuel costs are real rather than narrative.

Verdict: **Partially verified** (source-verified; no runtime probe).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `spray_field` work orders and `release_beneficials` are both registered field-work actions. | source-verified |
| Executed | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` removes current-year releases when the applied product is broad-spectrum: `broadSpectrumInsecticide = productId.startsWith('insecticide-')`, then keeps releases only when `releasedYearIndex !== year` or `untilDay < day` (`crop-operations.ts:1099-1119`). | source-verified |
| Effective | The same handler also clears greenhouse release records and the counter on a broad-spectrum insecticide (`crop-operations.ts:1120-1128`), matching `greenhouseDiseaseFactor`'s reduction (`greenhouse-climate.ts:214-227`). | source-verified |
| Avoided costs (REI) | The spray path stamps a real REI (`rei: { untilTick, untilDay, untilYearIndex }`, 12 h, `crop-operations.ts:1096-1136`), and entry inside it is gated by `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome`. | source-verified |
| Avoided costs (label/drift/resistance/coverage) | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` enforces label rates and duplicate-pass rules; drift penalties and same-mode resistance accrue in agronomy (`fieldMoaResistance`, resistance stamps). Efficacy losses are priced by `sprayCoverageEfficacy`. | source-verified |
| Fuel | Spray passes are work orders that consume machine fuel through the normal scheduler/completion path. | source-verified |
| Recovery | A blown label or duplicate spray is rejected before posting; drift is a penalty, not a crash. | source-verified |

## Trace

- Spray completion -> `applySprayWorkOrder` -> field mutation drops targeted releases and stamps REI/plant-back -> `fieldMoaResistance` and `sprayControlRecently` feed later pest settlement.
- A release is never re-priced after a spray; the agent must re-release (paid again), which is the intended cost of switching back to biologicals.
- The expiry is narrower than the doc comment "expire on spray": only products whose id starts `insecticide-` expire releases; herbicides and fungicides leave beneficials active. The catalog's insecticide id is `insecticide-generic` (`src/farmbench/catalog/data/products/crop_protection.json`), so the naming convention is the gate.

## Notes

- No source path was found that refunds or credits the release cost after a spray; the agent bears the full loss. That is an economic risk, not a defect.
- Whether a fixed-seed season can show a net gain from avoiding sprays is not established without a run (stage 7).
