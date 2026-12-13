# Stage 01 - Identity, catalog exclusion and discovery

Verdict: **Fully functional**. The `strawberry` block identity exists exactly once, is discoverable with its provisional disclosure, and is outside the annual crop catalog. One Low: `chillHours` is dead data (L-04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Nine perennial tools registered once (`src/farmbench/tools/registry/perennial-blocks.ts:137-613`), included at `src/farmbench/tools/registry.ts:159`; unique names at `registry.ts:851-856`. |
| Reachable | pass | `field_work` has no prerequisite; `M/A/E` parsed by `isToolAvailableInPhase` (`registry-types.ts:152-163`); reads use `*`. |
| Executed | pass | `isPerennialCropId` (`perennial-blocks.ts:265-267`), `isTrainingSystem` (`:270-272`); `UNKNOWN_PRODUCT` on unknown ids (`registry/perennial-blocks.ts:209-219`). |
| Effective | pass | `strawberry` absent from `CROP_IDS` (`catalog/schemas.ts:43-61`); `isCatalogCropId` (`:91-93`) guards `findCropDefinition` (`catalog/crops.ts:233-241`); `plant_field` refuses block fields (`registry/field-work.ts:302-315`). |
| Observable | pass | `get_perennial_profiles` (`registry/perennial-blocks.ts:458-514`) exposes the profile and its `provisional` disclosure for strawberry (`:499-501`); `get_perennial_status` (`:515-612`). |
| Settled | n/a | Constant table. |
| Repeatable | pass | Module constant. |

## Trace

- Profile: `PERENNIAL_PROFILES` (`perennial-blocks.ts:114-200`); `strawberry` at `:184-199` with chill 400 (`:186`), dormant 340-60 (`:187-188`), thin 90-150 (`:189-190`), bearing age 1 (`:191`), biennial strength 0.05 (`:192`), target load 75 (`:193`), establishment 600,000c/acre (`:194`), prune 12,000c/acre (`:195`), thin 18,000c/acre (`:196`), yield 14,000 lb/acre (`:197`), price 110c/lb (`:198`).
- Provisional disclosure: `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:207-214`); registered in `catalog/provisional.ts` and `catalog/source-register.ts` (constant `perennial-fast-bearing-yield-price`, tolerance 50 at `source-register.ts:1423-1442`); exposed by `get_perennial_profiles` (`registry/perennial-blocks.ts:499-501`).
- Guards: `PerennialCropId` (`:256`), `TrainingSystem` (`:259`), `isPerennialCropId` (`:265-267`), `isTrainingSystem` (`:270-272`), `TRAINING_SYSTEMS` (`:235-240`).
- Catalog exclusion: `CROP_IDS` (`catalog/schemas.ts:43-61`), `CropIdSchema` (`:82`), `isCatalogCropId` (`:91-93`), `catalog/crops.ts:240`.
- Planting exclusion: `field-work.ts:302-315`; `establishBlock` (`perennial-blocks.ts:425-435`).
- Discovery: profiles/status tools; field view.

## Findings

- **L-04** (Low): `chillHours` has no reader and is not exposed.

## Not verified

- Runtime schema acceptance: **runtime not re-probed**; the four-tool gap is H-01.
