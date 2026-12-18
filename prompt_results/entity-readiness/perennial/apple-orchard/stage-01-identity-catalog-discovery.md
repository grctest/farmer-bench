# Stage 1 — Identity, catalog exclusion and discovery

**Result: fully functional.** All applicable gates pass. Evidence class: **source-verified** (no runtime probe).

Gate summary: Exposed pass · Reachable pass · Executed pass (pure reads) · Effective pass (catalog exclusion) · Observable pass · Settled N/A (no money moves) · Repeatable pass.

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `tools/registry/perennial-blocks.ts#perennialBlockToolEntries`: `get_perennial_profiles` (order 150.85, domain `field_work`, phase `*`, readOnly) and `get_perennial_status` (150.8, `*`, readOnly); `establish_perennial_block` (146.6, `M/A/E`, schema admits `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`, `fieldId`/`field_id`) | source-verified | Exactly one entry per name; no placeholder/shadow |
| Registration / availability | `tools/registry.ts:89,159` spreads `perennialBlockToolEntries` once; `TOOL_BY_NAME` throws on duplicates (`:908-917`); `availableToolsForState` (`:1054`) has no `available`/`prerequisite` predicate on these entries, so reads are phase `*` and mutations `M/A/E` | source-verified | Provider-visible via `providerVisibleTools`/`exportToolSchemas` |
| Handler | `get_perennial_profiles` maps `Object.entries(PERENNIAL_PROFILES)`; `get_perennial_status` maps fields with `perennialBlock` | source-verified | Display facts computed from profile + block + structure, not caller args |
| Engine mutation | None (read-only) | source-verified | — |
| Scheduler / Night caller | None required | source-verified | — |
| Persisted state / invariants | `engine/state/invariants-extra.ts#assertCropAnimalCareState` (`:530-546`) requires `isPerennialCropId(block.cropId)`, `isTrainingSystem`, day 1..365, crop load 0..100, history ≤4 with scores 0..1 | source-verified | Runs from `assertStateInvariants` |
| Observation / alert | `get_perennial_status` returns `yearsToBearing`, `salvageValueCents`, `paybackBeyondHorizon`, `warning`, `horizonWarning`; profiles return `noMonetizationPath`, `inHorizonSaleOutlet`, `yearsToBearing` | source-verified | Honest disclosure |
| Ledger / NAV settlement | None at discovery | source-verified | — |
| Exact source symbols | `engine/perennial-blocks.ts#PERENNIAL_PROFILES.apple`, `#PerennialCropId`, `#isPerennialCropId`, `#isTrainingSystem`; `catalog/schemas.ts#CROP_IDS`, `#isCatalogCropId` | source-verified | — |

## Complete trace

`PERENNIAL_PROFILES.apple` (lines 113–129) publishes exactly the entity facts: label `Apple orchard`, `chillHours: 900`, `dormantStartDay: 350`, `dormantEndDay: 70`, `thinStartDay: 100`, `thinEndDay: 160`, `bearingAgeYears: 4`, `biennialStrength: 0.18`, `targetCropLoadPct: 65`, `establishmentCostCentsPerAcre: 1_800_000`, `pruneCostCentsPerAcre: 24_000`, `thinCostCentsPerAcre: 32_000`, `yieldLbPerAcreAtBearing: 20_000`, `priceCentsPerLb: 45`. `PerennialCropId = keyof typeof PERENNIAL_PROFILES`, `isPerennialCropId` is `Object.hasOwn(PERENNIAL_PROFILES, value)`, and `isTrainingSystem` checks `TRAINING_SYSTEMS` (`open_center`, `vertical_shoot`, `pergola`, `spur_pruned`).

`get_perennial_profiles` derives every row from `Object.entries(PERENNIAL_PROFILES)` and `TRAINING_SYSTEM_FACTORS`; for apple it reports `noMonetizationPath: true` (`bearingAgeYears > 1`), `inHorizonSaleOutlet: null`, `yearsToBearing: 4`. `get_perennial_status` derives `ageYears`, `yearsToBearing`, `salvageValueCents` from the persisted structure, `realizableValueCents` and `establishmentCostCents` from the catalog profile plus the block's training-system cost factor, and emits `paybackBeyondHorizon`/`horizonWarning`. No action key or number in either read comes from the caller.

Catalog exclusion is genuine: `catalog/schemas.ts#CROP_IDS` lists 17 annual ids (corn … sunflower_flowers) and **does not contain `apple`**; `isCatalogCropId` is a pure membership test whose doc states a perennial block id such as `apple` cannot enter an annual-crop path. Therefore `plant_crop`/catalog-validated paths cannot accept an orchard id. The apple profile's display facts are state/catalog-derived, not caller-supplied.

## Failure / recovery

An unknown crop id at `establish_perennial_block` returns `UNKNOWN_PRODUCT` with `validKinds` and `trainingSystems` (no state change, specific and retryable). There is no caller path to smuggle `apple` into `plant_crop`.
