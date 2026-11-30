# Stage 12: Profit, invariants and repeatability — `strawberry`

Verdict: **Partially functional (economics not verifiable source-only)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| state persists across year | `perennial-blocks.ts:250-257` | source-verified | PASS |
| history bounded to 4 and clamped | `perennial-blocks.ts:449-457`, `:453` | source-verified | PASS |
| invariants survive tick | `state/invariants.ts#assertStateInvariants`; `invariants-extra.ts#assertCropAnimalCareState` | source-verified | PASS |
| single-seed profit | provisional band — no calibrated source | not re-probed | Not verifiable |

**Trace/analysis:** a second year preserves block age, care stamps and bounded history. The provisional flag follows the lot into sale results (`:637-642`), so no scorecard can honestly present the band as calibrated profit (ST-01). Technical repeatability is source-supported; economic viability cannot be claimed because the only in-year band is explicitly unverified. No dispatcher run was performed.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **profit invariants repeatability**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage). No runtime provider or full test suite was run.
