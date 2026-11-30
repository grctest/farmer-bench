# Stage 5: Multi-year maturation and the bearing gate — `strawberry`

Verdict: **Partially functional (provisional economics)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| one-year gate permits in-year harvest | `perennial-blocks.ts#harvestBlock:476-477` | source-verified | PASS |
| provisional tag on lot and status | `perennial-blocks.ts:514-527`, `:637-642`; `tools/registry/perennial-blocks.ts:499-501` | source-verified | PASS |
| no calibrated haircut | `perennial-blocks.ts:493-512` | source-verified | WARN — ST-01 |

**Trace/analysis:** age 1 satisfies `bearingAgeYears = 1`, so a year-0 block can sell fruit within the scored horizon. `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:129-136`) marks the band unverified and the tag survives harvest/sale/status (**source-verified**, ST-F3), but `valueCents` uses the full provisional band with no discount (**ST-01, High**). Register constant tracked at `catalog/source-register.ts:1346,1529` (**committed-artifact**).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **bearing gate maturity**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
