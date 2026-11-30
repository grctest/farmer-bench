# Stage 9 — NAV, value and removal — Apple orchard block

Verdict: **Partially functional** (documentation drift only). Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Value | `perennialBlockValueCents = max(1, round(acres × 1,800,000 × costFactor))` (`engine/perennial-blocks.ts:184-197`). | source-verified |
| NAV | Structure added at condition 100 (`:272-279`) contributes to `computeNav`, but `structuresWearNight` (`finance/household-night.ts:25-33`) decays condition every 30 days via `applyStructureConditionWrite` (`machinery.ts:436-445`); NAV declines with wear — P-08 premise stale. | source-verified |
| Removal | `removeBlock` (`:648-710`) deletes exactly `PERENNIAL-<fieldId>`, credits `salvageValueCents = structure.resaleValueCents` once with `salvageBasis: 'structure-resale'`; no age term (P-06). | source-verified |
| Symbol exposure | `blockStructureId` private (`engine/perennial-blocks.ts:179-181`, P-05); id projected via `data.navAssetId` (`:292`). | source-verified |
| Capacity gate | 3 owner hours only with `wellbeing` seam; absence disclosed (P-04 fixed). | source-verified |

Findings: **P-05, P-06, P-08** (all Low documentation/symbol drift). Anchors: `perennial-blocks.ts#perennialBlockValueCents`, `#removeBlock`, `#blockStructureId`; `finance/household-night.ts#structuresWearNight`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **nav value and removal**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale). No runtime provider or full test suite was run.
