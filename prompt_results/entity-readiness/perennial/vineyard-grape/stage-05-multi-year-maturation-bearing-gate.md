# Stage 5 — Multi-year maturation and the bearing gate — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gate | `harvestBlock` computes `age = yearIndex − establishedYearIndex + 1` and returns `NOT_BEARING` while age < 3 (`engine/perennial-blocks.ts:476-477`). | source-verified |
| Arithmetic | With bearing 3, a block established in year 0 cannot bear within a single 365-day run. | source-verified (arithmetic) |
| Disclosure | `get_perennial_profiles` publishes `noMonetizationPath: true`, `yearsToBearing: 3`, `inHorizonSaleOutlet: null` (`tools/registry/perennial-blocks.ts:495-498`); `get_perennial_status` publishes `paybackBeyondHorizon` and warning (`:556-572`). | source-verified |
| Honesty | No fake in-year harvest through the public handler; capital/NAV play (P-07). | source-verified |

Findings: P-07 (disclosure). Anchors: `perennial-blocks.ts#harvestBlock`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`, `#get_perennial_status`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **multi year maturation bearing gate**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is P-07 (Multi-year bearing gate forbids an in-year grape sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale). No runtime provider or full test suite was run.
