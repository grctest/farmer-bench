# Stage 01 - Identity, catalog exclusion and discovery

Verdict: **Fully functional**. The `cherry` block identity exists exactly once, is discoverable, and is outside the annual crop catalog. One Low: `chillHours` is dead data (L-04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Nine perennial tools registered once (`src/farmbench/tools/registry/perennial-blocks.ts:137-613`), included at `src/farmbench/tools/registry.ts:159`; unique names at `registry.ts:851-856`. |
| Reachable | pass | `field_work` has no prerequisite; `M/A/E` parsed by `isToolAvailableInPhase` (`registry-types.ts:152-163`); reads use `*`. |
| Executed | pass | `isPerennialCropId` (`perennial-blocks.ts:265-267`), `isTrainingSystem` (`:270-272`); `UNKNOWN_PRODUCT` on unknown ids (`registry/perennial-blocks.ts:209-219`). |
| Effective | pass | `cherry` absent from `CROP_IDS` (`catalog/schemas.ts:43-61`); `isCatalogCropId` (`:91-93`) guards `findCropDefinition` (`catalog/crops.ts:233-241`); `plant_field` refuses block fields (`registry/field-work.ts:302-315`). |
| Observable | pass | `get_perennial_profiles` (`registry/perennial-blocks.ts:458-514`); `get_perennial_status` (`:515-612`); block view (`observability.ts:580-586`). |
| Settled | n/a | Constant table. |
| Repeatable | pass | Module constant. |

## Trace

- Profile: `PERENNIAL_PROFILES` (`perennial-blocks.ts:114-200`); `cherry` at `:163-178` with chill 1000 (`:165`), dormant 355-65 (`:166-167`), thin 105-165 (`:168-169`), bearing age 5 (`:170`), biennial strength 0.1 (`:171`), target load 68 (`:172`), establishment 2,000,000c/acre (`:173`), prune 26,000c/acre (`:174`), thin 28,000c/acre (`:175`), yield 10,000 lb/acre (`:176`), price 90c/lb (`:177`).
- Guards: `PerennialCropId` (`:256`), `TrainingSystem` (`:259`), `isPerennialCropId` (`:265-267`), `isTrainingSystem` (`:270-272`), `TRAINING_SYSTEMS` (`:235-240`).
- Catalog exclusion: `CROP_IDS` (`catalog/schemas.ts:43-61`), `CropIdSchema` (`:82`), `isCatalogCropId` (`:91-93`), consumed at `catalog/crops.ts:240`.
- Planting exclusion: `field-work.ts:302-315`; `establishBlock` (`perennial-blocks.ts:425-435`).
- Discovery: profiles/status tools; field view.

## Findings

- **L-04** (Low): `chillHours` has no reader and is not exposed.

## Not verified

- Runtime schema acceptance: **runtime not re-probed**; the four-tool gap is H-01.
