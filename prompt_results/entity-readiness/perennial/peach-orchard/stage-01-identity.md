# Stage 01 - Identity, catalog exclusion and discovery

Verdict: **Fully functional**. The `peach` block identity exists exactly once, is discoverable, and is genuinely outside the annual crop catalog. One Low: `chillHours` is dead data (L-04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Nine perennial tools registered exactly once (`src/farmbench/tools/registry/perennial-blocks.ts:137-613`), included at `src/farmbench/tools/registry.ts:159`; unique names asserted at `registry.ts:851-856`. |
| Reachable | pass | `field_work` has no prerequisite; `M/A/E` parsed by `isToolAvailableInPhase` (`registry-types.ts:152-163`); reads use `*`. |
| Executed | pass | `isPerennialCropId` (`perennial-blocks.ts:265-267`), `isTrainingSystem` (`:270-272`); establishment rejects unknown ids with `UNKNOWN_PRODUCT` (`registry/perennial-blocks.ts:209-219`). |
| Effective | pass | `peach` absent from `CROP_IDS` (`catalog/schemas.ts:43-61`); `isCatalogCropId` (`:91-93`) guards `findCropDefinition` (`catalog/crops.ts:233-241`); `plant_field` refuses a block field (`registry/field-work.ts:302-315`). |
| Observable | pass | `get_perennial_profiles` (`registry/perennial-blocks.ts:458-514`); `get_perennial_status` (`:515-612`); block view (`observability.ts:580-586`). |
| Settled | n/a | Constant table. |
| Repeatable | pass | Module constant. |

## Trace

- Profile: `PERENNIAL_PROFILES` (`perennial-blocks.ts:114-200`); `peach` at `:147-162` with chill 800 (`:149`), dormant 350-60 (`:150-151`), thin 90-150 (`:152-153`), bearing age 3 (`:154`), biennial strength 0.12 (`:155`), target load 60 (`:156`), establishment 1,500,000c/acre (`:157`), prune 22,000c/acre (`:158`), thin 30,000c/acre (`:159`), yield 15,000 lb/acre (`:160`), price 50c/lb (`:161`).
- Guards: `PerennialCropId` (`:256`), `TrainingSystem` (`:259`), `isPerennialCropId` (`:265-267`), `isTrainingSystem` (`:270-272`), `TRAINING_SYSTEMS` (`:235-240`).
- Catalog exclusion: `CROP_IDS` (`catalog/schemas.ts:43-61`), `CropIdSchema` (`:82`), `isCatalogCropId` (`:91-93`) consumed at `catalog/crops.ts:240`.
- Planting exclusion: `field-work.ts:302-315`; `establishBlock` (`perennial-blocks.ts:425-435`).
- Discovery: profiles/status tools; field view.

## Findings

- **L-04** (Low): `chillHours` has no reader and is not exposed. See `findings-and-fixes.md#L-04`.

## Not verified

- Runtime schema acceptance: **runtime not re-probed**; the four-tool gap is H-01.
