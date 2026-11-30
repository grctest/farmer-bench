# Stage 9: NAV, value and removal — `strawberry`

Verdict: **Partially functional (NAV/salvage basis gap)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| value formula | `perennial-blocks.ts#perennialBlockValueCents:184-197` | source-verified | PASS |
| NAV contribution | `scoring.ts#structureNavBasisCents:276-298`, `#computeNav:757` | source-verified | PASS |
| single structure removal and salvage | `perennial-blocks.ts#removeBlock:648-710` | source-verified | PASS |
| NAV vs salvage basis | `scoring.ts:276-298` vs `perennial-blocks.ts:668` | source-verified | WARN — CH-06 family |

**Trace/analysis:** a strawberry block is a 600,000¢/ac NAV asset (condition-priced basis stamped at establishment); realised salvage tracks worn `resaleValueCents`, not full basis. `removeBlock` filters exactly `PERENNIAL-<fieldId>` and credits once; no age term exists (`:668`). The age-based salvage claim is corrected in code/tool description; only a stale design-note phrase remains (ST-05, **committed-artifact**).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **nav value removal**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage). No runtime provider or full test suite was run.
