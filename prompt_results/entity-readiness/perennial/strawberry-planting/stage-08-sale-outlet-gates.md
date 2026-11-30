# Stage 8: Sale and outlet gates — `strawberry`

Verdict: **Partially functional (reporting mismatch)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| catalog-independent pricing | `perennial-blocks.ts#sellPerennialFruitLot:555-645` | source-verified | PASS |
| lien guard | `perennial-blocks.ts:586-589`; `lender.ts#lienSaleGuard` | source-verified | PASS |
| single posting + provisional echo | `perennial-blocks.ts:602-642` | source-verified | PASS |
| disclosed price vs cash | `perennial-blocks.ts:590` vs `:598` | source-verified | WARN — ST-02 |

**Trace/analysis:** `sell_perennial_fruit` is the only fruit outlet; the handler takes only `lotId`/`lot_id` (`tools/registry/perennial-blocks.ts:376-392`) so no caller price enters. Sale echoes `provisional`/`provisionalConstantId` (`:637-642`). ST-02: disclosed rounded unit price × quantity may differ from posted `lot.valueCents`; cash posts once. The provisional tag is carried but no discount is applied (ST-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **sale outlet gates**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage). No runtime provider or full test suite was run.
