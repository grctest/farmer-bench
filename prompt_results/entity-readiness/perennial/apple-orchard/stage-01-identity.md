# Stage 01 - Identity, catalog exclusion and discovery

Verdict: **Fully functional**. The `apple` block identity exists exactly once, is discoverable, and is genuinely outside the annual crop catalog. One Low: the published `chillHours` is dead data (L-04).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` are each registered exactly once in `perennialBlockToolEntries` (`src/farmbench/tools/registry/perennial-blocks.ts:137-613`), included in the shared list at `src/farmbench/tools/registry.ts:159`, and unique names are asserted by `TOOL_BY_NAME` (`registry.ts:851-856`). |
| Reachable | pass | `field_work` has no prerequisite domain; phase `M/A/E` is parsed by `isToolAvailableInPhase` (`src/farmbench/tools/registry-types.ts:152-163`) using `PHASE_CODES` (`:134-140`); the read tools use `*`. |
| Executed | pass | `isPerennialCropId` (`perennial-blocks.ts:265-267`) and `isTrainingSystem` (`:270-272`) are the handler guards; `establish_perennial_block` rejects unknown ids with `UNKNOWN_PRODUCT` and lists valid kinds (`registry/perennial-blocks.ts:209-219`). |
| Effective | pass | `apple` is absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`); `isCatalogCropId` (`:91-93`) is the first guard in `findCropDefinition` (`src/farmbench/catalog/crops.ts:233-241`); `plant_field` additionally refuses a field carrying a block with `PRECONDITION_FAILED`, reason `BLOCK_FIELD_OCCUPIED`, enabling tool `remove_perennial_block` (`src/farmbench/tools/registry/field-work.ts:302-315`). |
| Observable | pass | `get_perennial_profiles` exposes every `PERENNIAL_PROFILES` row, care windows, cost, yield/price bands, horizon flags and training factors (`registry/perennial-blocks.ts:458-514`); `get_perennial_status` reports live blocks (`:515-612`). |
| Settled | n/a | Identity is a constant table; no ledger or NAV movement. |
| Repeatable | pass | The table is a module constant; no per-run mutation. |

## Trace

- Profile identity: `PERENNIAL_PROFILES` (`perennial-blocks.ts:114-200`); `apple` at `:115-130` with chill 900 (`:117`), dormant 350-70 (`:118-119`), thin 100-160 (`:120-121`), bearing age 4 (`:122`), biennial strength 0.18 (`:123`), target load 65 (`:124`), establishment 1,800,000c/acre (`:125`), prune 24,000c/acre (`:126`), thin 32,000c/acre (`:127`), yield 20,000 lb/acre (`:128`), price 45c/lb (`:129`). These are catalog constants, not caller-supplied.
- Type/guard: `PerennialCropId = keyof typeof PERENNIAL_PROFILES` (`:256`); `TrainingSystem` (`:259`); `TRAINING_SYSTEMS` (`:235-240`).
- Catalog exclusion: `CROP_IDS` (`catalog/schemas.ts:43-61`) contains no orchard/berry id; `CropIdSchema` is the union of that tuple (`:82`); `isCatalogCropId` (`:91-93`) is consumed by `findCropDefinition` (`catalog/crops.ts:240`).
- Planting exclusion: `plant_field` block-field gate (`field-work.ts:302-315`) and `establishBlock`'s own occupied-field gate (`perennial-blocks.ts:425-435`).
- Discovery: `get_perennial_profiles` (`registry/perennial-blocks.ts:458-514`), `get_perennial_status` (`:515-612`), observation block view via `perennialBlockView` (`observability.ts:580-586`).

## Findings

- **L-04** (Low): `chillHours` is stored in every profile but has no reader in `src/farmbench` and is not exposed by `get_perennial_profiles`. See `findings-and-fixes.md#L-04`.

## Not verified

- Runtime provider acceptance of the tool schemas: **runtime not re-probed**. The schema-parity defect for four block tools is recorded separately as H-01.
