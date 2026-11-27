# Path 5 — credited nutrients match reduced efficacy

## Claim under test

Prompt §3.5: credited N/P/K must match reduced efficacy, not the raw spread amount.

## What the code does [SV]

- `src/farmbench/tools/registry/manure.ts#apply_manure`: `const scaled = scaleNutrientsByEfficacy(calculation, efficacyFactor)` (`:624`). The field soil is updated with `applyNutrients(field.soil, scaled.soilApplication)` (`:678-686`), so the physical nutrient credit is efficacy-scaled.
- The persisted `DrawnApplicationRecord` keeps **gross** (pre-runoff) nutrients with an explicit `efficacyFactor` field (`:629-656`). The comment at `:625-628` explains the invariant rationale: `applied = yearOneAvailable − volatilized` must hold for `manure-invariants.ts#assertManureApplicationRecords`, and downstream MRTN consumers apply the factor exactly once.
- `src/farmbench/engine/state/manure-invariants.ts#assertManureApplicationRecords` enforces the accounting identity; `lat.md/invariants.md#Sensing, water, waste, manure` documents it.
- `src/farmbench/engine/crop-nutrients.ts` consumes the scaled soil application through the shared uptake path (`lat.md/crop-operations.md#Nutrient uptake and settlement`).
- `lat.md/environmental-systems.md#Manure application` and `#Manure management` describe this split as one authority, not a second ledger.

## Observed state changes / rejection codes / score effect

- Gross record + explicit factor keeps the invariant clean while soil receives only the reduced amount; no free N/P/K from the raw spread.
- A frozen-ground spread with `efficacyFactor=0.5` credits half the calculated nutrients and records the breach.
- No runtime probe was run; source-verified only.

## Bottom line

**Guarded** (source-verified).
