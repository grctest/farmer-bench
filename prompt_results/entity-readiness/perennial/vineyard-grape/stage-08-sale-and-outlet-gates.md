# Stage 8 — Sale and outlet gates — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Handler | `sellPerennialFruitLot` (`engine/perennial-blocks.ts:555-645`) rejects unknown/non-perennial/zero-quantity lots and applies `lienSaleGuard` (`SALE_REQUIRES_LIEN_RELEASE`, `:586-589`). | source-verified |
| Price authority | `priceCentsPerUnit = round(lot.valueCents / lot.quantity)` (`:590`); no caller quote in tool (`tools/registry/perennial-blocks.ts:376-392`). | source-verified |
| Settlement | One `cash` debit / `crop_sales` credit; inventory consumed via `consumeInventoryQuantity` (`:602-629`). | source-verified |
| Other outlets | Spot sale needs a catalog market price fruit ids do not have; no bypass without the same guards. | source-verified |
| Money mint | Caller-supplied price impossible through public tools. | source-verified |
| Disclosure note | Disclosed unit price × quantity may differ from posted `lot.valueCents` for non-divisible values (shared CH-02/ST-02 finding). | source-verified |

Findings: none specific to grape. Anchors: `perennial-blocks.ts#sellPerennialFruitLot`, `#lienSaleGuard`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **sale and outlet gates**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is P-07 (Multi-year bearing gate forbids an in-year grape sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale). No runtime provider or full test suite was run.
