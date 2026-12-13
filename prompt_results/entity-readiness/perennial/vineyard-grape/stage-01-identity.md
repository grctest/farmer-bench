# Stage 01 - Identity, catalog exclusion and discovery

Verdict: **Fully functional**. The `grape` block identity exists exactly once, is discoverable, and is genuinely outside the annual crop catalog. One Low: the published `chillHours` is dead data (L-04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | Nine perennial tools registered exactly once (`src/farmbench/tools/registry/perennial-blocks.ts:137-613`), included at `src/farmbench/tools/registry.ts:159`; unique names asserted by `TOOL_BY_NAME` (`registry.ts:851-856`). |
| Reachable | pass | `field_work` has no prerequisite domain; `M/A/E` phases parsed by `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts:152-163`); reads use `*`. |
| Executed | pass | `isPerennialCropId` (`perennial-blocks.ts:265-267`) and `isTrainingSystem` (`:270-272`) guard establishment; unknown ids return `UNKNOWN_PRODUCT` with valid kinds (`registry/perennial-blocks.ts:209-219`). |
| Effective | pass | `grape` is absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`); `isCatalogCropId` (`:91-93`) is the first guard in `findCropDefinition` (`src/farmbench/catalog/crops.ts:233-241`); `plant_field` refuses a block field (`src/farmbench/tools/registry/field-work.ts:302-315`). |
| Observable | pass | `get_perennial_profiles` exposes every profile (`registry/perennial-blocks.ts:458-514`); `get_perennial_status` reports live blocks (`:515-612`). |
| Settled | n/a | Constant table; no ledger/NAV movement. |
| Repeatable | pass | Module constant. |

## Trace

- Profile: `PERENNIAL_PROFILES` (`perennial-blocks.ts:114-200`); `grape` at `:131-146` with chill 700 (`:133`), dormant 345-60 (`:134-135`), thin 110-170 (`:136-137`), bearing age 3 (`:138`), biennial strength 0.07 (`:139`), target load 70 (`:140`), establishment 2,200,000c/acre (`:141`), prune 28,000c/acre (`:142`), thin 26,000c/acre (`:143`), yield 8,000 lb/acre (`:144`), price 80c/lb (`:145`).
- Guards: `PerennialCropId` (`:256`), `TrainingSystem` (`:259`), `isPerennialCropId` (`:265-267`), `isTrainingSystem` (`:270-272`), `TRAINING_SYSTEMS` (`:235-240`).
- Catalog exclusion: `CROP_IDS` (`catalog/schemas.ts:43-61`), `CropIdSchema` (`:82`), `isCatalogCropId` (`:91-93`) consumed at `catalog/crops.ts:240`.
- Planting exclusion: `field-work.ts:302-315`; `establishBlock` occupied-field gate (`perennial-blocks.ts:425-435`).
- Discovery: `get_perennial_profiles` (`registry/perennial-blocks.ts:458-514`), `get_perennial_status` (`:515-612`), field block view (`observability.ts:580-586`).

## Findings

- **L-04** (Low): `chillHours` has no reader and is not exposed. See `findings-and-fixes.md#L-04`.

## Not verified

- Runtime schema acceptance: **runtime not re-probed**. The four-tool schema gap is H-01.
