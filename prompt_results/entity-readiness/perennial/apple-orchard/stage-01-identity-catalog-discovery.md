# Identity, catalog exclusion and discovery — Apple orchard block (`apple`)

Evidence matrix (stage 1 of 12). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Profile identity | `PERENNIAL_PROFILES.apple` (`perennial-blocks.ts:37-52`): chillHours 900, dormant 350-70 (wrap), thin 100-160, bearingAgeYears **4**, biennialStrength... | source-verified | present |
| Catalog exclusion | catalog/schemas.ts#43-61 CROP_IDS | source-verified | no orchard ids |
| Discovery tool | registry/perennial-blocks.ts:429-478 | source-verified | get_perennial_profiles |

- **Public tool/action + schema:** `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` — all in `tools/registry/perennial-blocks.ts#perennialBlockToolEntries:117-555`, registered once via `TOOL_REGISTRY` (`tools/registry.ts:151`). Establish and thin carry declared `inputSchema` (`:127-179`, `:261-288`); others use generated schemas from `input-schema-fallbacks.json`. Provider-visible (no `placeholder`) and exported via `exportToolSchemas()` (`tools/registry.ts:736-738`, `:802-859`).
- **Registration/availability:** orders 147–150.85, domain `field_work`, phase `M/A/E` (`*` for the two read tools); `availableToolsForState` phase filter at `tools/registry.ts:714-733`. No hidden prerequisite gates the tools.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates/normalizes (`runner/dispatcher.ts:1218`, `:1436`) → registry invoke → engine function.
- **Engine mutation:** `PERENNIAL_PROFILES.apple` (`perennial-blocks.ts:37-52`): chillHours 900, dormant 350-70 (wrap), thin 100-160, bearingAgeYears **4**, biennialStrength **0.18**, targetCropLoadPct 65, establishment 1,800,000¢/acre, prune 24,000¢/acre, thin 32,000¢/acre, 20,000 lb/acre at bearing, 45¢/lb.
- **Scheduler/Night:** paid actions are synchronous, with `perennialCapacityGate`/`chargePerennialHours` using `PERENNIAL_OWNER_HOURS` and `OWNER_OPERATOR_BANDS.maxHoursPerDay` (`tools/registry/perennial-blocks.ts:31-87`); the gate is a no-op when `extendedSystems.wellbeing` is absent. Night `structuresWearNight` decays `PERENNIAL-*` structures (`finance/household-night.ts`).
- **Persisted state/invariants:** `field.perennialBlock` (cropId, trainingSystem, establishedYearIndex/Day, cropLoadPct, yieldHistory ≤`MAX_BLOCK_YIELD_HISTORY=4`, lastPrune/lastThinYearIndex), `structures` entry `PERENNIAL-<fieldId>`, `inventory` lot `FRUIT-<fieldId>-<year>`. `assertCropAnimalCareState` (`invariants-extra.ts#assertCropAnimalCareState:382-464`, called `invariants.ts:118`) enforces crop id/training system, `establishedDay 1..365`, `cropLoadPct 0..100`, `yieldHistory.length ≤ 4` and **every `score ≤ 1`** (`:456-460`).
- **Observation/alert:** `perennialBlockAlerts` (`perennial-blocks.ts:818-880`) joined at `observe-views.ts:2876`; `perennialBlockView` + `perennialQualityFactorForField` on compact field status (`tools/registry/observability.ts:504-516`); `perennialPaybackAlerts` at `observe-views.ts:2877`.
- **Ledger/NAV settlement:** `establishBlock` debits `equipment`/credits `cash` once (`perennial-blocks.ts:259-271`); work debits `labor` (`:396-403`); sale debits `cash`/credits `crop_sales` (`:602-614`); removal debits `cash`/credits `equipment` at structure resale (`:675-687`). Structure basis enters `computeNav` via `structures` bucket (`scoring.ts:559-565`, `:276-282`).
- **Evidence class:** source-verified; no runtime probe run.

## Stage-specific — identity
- `isPerennialCropId` / `isTrainingSystem` (`perennial-blocks.ts:169-176`) admit `apple`/`grape`/`peach` and all four training systems. `CROP_IDS` (`catalog/schemas.ts:43-61`) contains 17 annual ids and **no** orchard/vineyard id, so `plant_crop` cannot accept one.
- `get_perennial_profiles` projects every profile from `PERENNIAL_PROFILES` including `noMonetizationPath: bearingAgeYears > 1` (`tools/registry/perennial-blocks.ts:440-476`). Display facts are state/catalog-derived, not caller-supplied.
- age = yearIndex - establishedYearIndex + 1; `harvestBlock` returns `NOT_BEARING` while age < 4 (`:476-477`). Single 365-day run cannot bear → `get_perennial_profiles` sets `noMonetizationPath: true` and `yearsToBearing: 4` (`tools/registry/perennial-blocks.ts:462-463`).
