# Findings and fixes — soil-erosion runoff farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

## High

### F-1: The persona profit lens is a soil-fertility proxy
`soil-erosion-runoff-farmer` is a `soilLens` over `soil.organicMatterPct + N` with arms `['conserved', 'eroded']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:789-795`). It does not vary cover, tillage, slope or rain, so the persona's NAV delta is not attributable to erosion management.

**Fix:** replace with a lens that holds nutrients constant and varies the erosion drivers — e.g. `tillageSystem` no-till vs conventional plus residue cover, or a rain arm that drives `runoffForField`/`erosionLossKgHaPerYear`. Add an assertion that the arm changes `erosionLossKgHa`.

## Medium

### F-2: Runoff complaint trigger and magnitude ignore erosion severity
`causalComplaintSignals` fires when any field has `erosionLossKgHa > 25` (an annual rate that nearly always clears 25) and scales magnitude by the *count* of eroding fields (`src/farmbench/engine/community.ts:1026-1036`).

**Fix:** scale magnitude from the summed or maximum `erosionLossKgHa` (or `soilLostKgHa`) with a published band, and raise the trigger to a meaningful rate so a well-protected field does not generate a weekly complaint.

### F-3: Waterway sediment only settles when tile is installed
Settlement adds `waterwaySedimentKgHa` only under `drainage?.tileInstalled === true` (`src/farmbench/engine/agronomy.ts:1460-1467`), while the observation computes it for any drainage record (`src/farmbench/tools/registry/observability.ts:2434-2441`).

**Fix:** gate settlement on the presence of a waterway (`waterwayFraction > 0`) rather than on tile, and share one predicate with the observation.

### F-4: Read and settlement use different runoff transport depths
`get_erosion_status` passes `precipMm` with no `runoffMm` (`src/farmbench/tools/registry/observability.ts:2496-2499`), so `phosphorusPotassiumRunoffKgHa` uses precipitation as transport (`src/farmbench/engine/soil.ts:1434-1441`); settlement passes actual `runoffDepthMm` (`src/farmbench/engine/agronomy-field-weather.ts:353-360`).

**Fix:** pass the same `runoffDepthMm` (or persisted runoff stamp) into the observation so the read matches the debit.

## Low

### F-5: Cover fraction is a coarse proxy
`coverFractionForField` returns 0.6/0.1 by stand presence plus `min(0.2, residue/20000)`, ignoring tillage system, living cover and erosion history (`src/farmbench/engine/soil.ts:1369-1377`).

**Fix:** fold in `tillagePolicyFor(field).residueRetention` and the active cover/intercrop fraction so a no-till field is credited consistently with its erosion multiplier.

### F-6: `get_erosion_status` description promises waterway sediment it does not return
The tool description says "waterway sediment" (`src/farmbench/tools/registry/observability.ts:2487-2488`) but the payload has only `waterwayConditionPct` (`:2515-2517`).

**Fix:** add `waterwaySedimentKgHa` (from `waterwaySedimentLossForField`) to the payload, or drop the claim from the description.
