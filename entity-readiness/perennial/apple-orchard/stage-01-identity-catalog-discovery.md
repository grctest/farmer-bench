# Stage 1 — Identity, catalog exclusion and discovery (`apple`)

**Stage verdict: Partially functional.** Profiles, predicates, discovery and catalog exclusion are source-verified; the exported schema does not admit the `training_system` alias the handler reads.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| `PERENNIAL_PROFILES.apple` loads all advertised facts | S | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:26–42` | pass |
| `PerennialCropId` is `keyof typeof PERENNIAL_PROFILES` | S | `src/farmbench/engine/perennial-blocks.ts#PerennialCropId:150` | pass |
| `isPerennialCropId`/`isTrainingSystem` admit `apple` and all four systems | S | `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId:159`, `#isTrainingSystem:164` | pass |
| `get_perennial_profiles` exposes apple and its `noMonetizationPath` | S | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries:250–299` | pass |
| Orchard ids absent from `CROP_IDS` and annual crop data | S | `src/farmbench/catalog/schemas.ts#CROP_IDS:43–59`; `src/farmbench/catalog/data/crops/` (15 files, no apple) | pass |
| `plant_field` refuses a field carrying a block | S | `src/farmbench/tools/registry/field-work.ts:116–126` (`BLOCK_FIELD_OCCUPIED`) | pass |
| `get_crop_guide` discloses perennial profile for `apple` | S | `src/farmbench/tools/registry/observability.ts:1311`, `:1622–1630` | pass |
| Exactly one registry entry per perennial tool; no placeholder | S | `src/farmbench/tools/registry.ts#orderedTools:151`, `#TOOL_BY_NAME:453`; grep of `name: 'establish_perennial_block'` etc. returns one file | pass |
| Exported schema admits `training_system` alias | S | `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:506–609`, `#fallbackArgKeysFor:709`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:231–304` — no `training_system` | **fail P-10** |
| `lat.md/crops.md` lists only four profiles (omits strawberry) | CA | `lat.md/crops.md:61` | doc drift P-11 (apple facts themselves correct) |

## Full trace

- **Registry** — `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:401`) spreads `perennialBlockToolEntries` once at order 147–150.85; `TOOL_BY_NAME` throws on duplicates (`:453–462`).
- **Schema** — no hand-written `inputSchema`; generated closed schema from `fallbackInputSchema` (`:256`) over `fallbackArgKeysFor(name)`; `fieldId`, `cropId`, `crop`, `crop_id`, `trainingSystem`, `cropLoadPct`, `yieldScore`, `lotId`, `lot_id` are admitted through `COMMON_TOOL_ARG_KEYS`; the handler's `training_system` string is not. `exportToolSchemas()` (`:607`) projects that closed schema to providers.
- **Availability** — `providerVisibleTools()` (`:541`) hides only placeholders; none of the nine tools is a placeholder. `availableToolsForState()` (`:519`) applies phase `M/A/E` or `*`; perennial tools declare no `prerequisite` and no `available` predicate, so the opening state reaches them.
- **Handler** — `establish_perennial_block` validates `isPerennialCropId(cropId) && isTrainingSystem(trainingSystem)` before dispatch (`registry/perennial-blocks.ts:75`).
- **Engine mutation** — none in stage 1 (identity only).
- **Scheduler/Night** — no caller; discovery is read-only.
- **Observation** — `get_perennial_profiles` is `phase '*'`, `readOnly: true`; `get_crop_guide` adds a `perennial` block for this crop id.
- **Ledger/NAV/invariants** — none in stage 1.

Display facts (`label`, `chillHours`, windows, costs, yield, price) come from the code-level profile, not caller arguments; `careWindowData` (`:29–53`) likewise reads the profile. No caller-forged identity path was found.
