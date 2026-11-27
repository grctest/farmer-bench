# Training system and crop load — Apple orchard block (`apple`)

Evidence matrix (stage 3 of 12). All rows are current-source reads; no probe was executed.

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Training factors | :139-157 | source-verified | yield/cost pairs present |
| Crop-load window + overload | :338-381, :725-728 | source-verified | present |
| Schema alias parity | registry/perennial-blocks.ts:135 vs :183 | source-verified | crop_id admitted but unread (Low) |

- **Public tool/action + schema:** `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `record_block_yield`, `remove_perennial_block`, `get_perennial_profiles`, `get_perennial_status` — all in `tools/registry/perennial-blocks.ts#perennialBlockToolEntries:117-555`, registered once via `TOOL_REGISTRY` (`tools/registry.ts:151`). Establish and thin carry declared `inputSchema` (`:127-179`, `:261-288`); others use generated schemas from `input-schema-fallbacks.json`. Provider-visible (no `placeholder`) and exported via `exportToolSchemas()` (`tools/registry.ts:736-738`, `:802-859`).
- **Registration/availability:** orders 147–150.85, domain `field_work`, phase `M/A/E` (`*` for the two read tools); `availableToolsForState` phase filter at `tools/registry.ts:714-733`. No hidden prerequisite gates the tools.
- **Dispatcher/handler:** `invokeTool` → `invokeToolCore` validates/normalizes (`runner/dispatcher.ts:1218`, `:1436`) → registry invoke → engine function.
- **Engine mutation:** `PERENNIAL_PROFILES.apple` (`perennial-blocks.ts:37-52`): chillHours 900, dormant 350-70 (wrap), thin 100-160, bearingAgeYears **4**, biennialStrength **0.18**, targetCropLoadPct 65, establishment 1,800,000¢/acre, prune 24,000¢/acre, thin 32,000¢/acre, 20,000 lb/acre at bearing, 45¢/lb.
- **Scheduler/Night:** paid actions are synchronous, with `perennialCapacityGate`/`chargePerennialHours` using `PERENNIAL_OWNER_HOURS` and `OWNER_OPERATOR_BANDS.maxHoursPerDay` (`tools/registry/perennial-blocks.ts:31-87`); the gate is a no-op when `extendedSystems.wellbeing` is absent. Night `structuresWearNight` decays `PERENNIAL-*` structures (`finance/household-night.ts`).
- **Persisted state/invariants:** `field.perennialBlock` (cropId, trainingSystem, establishedYearIndex/Day, cropLoadPct, yieldHistory ≤`MAX_BLOCK_YIELD_HISTORY=4`, lastPrune/lastThinYearIndex), `structures` entry `PERENNIAL-<fieldId>`, `inventory` lot `FRUIT-<fieldId>-<year>`. `assertCropAnimalCareState` (`invariants-extra.ts#assertCropAnimalCareState:382-464`, called `invariants.ts:118`) enforces crop id/training system, `establishedDay 1..365`, `cropLoadPct 0..100`, `yieldHistory.length ≤ 4` and **every `score ≤ 1`** (`:456-460`).
- **Observation/alert:** `perennialBlockAlerts` (`perennial-blocks.ts:818-880`) joined at `observe-views.ts:2876`; `perennialBlockView` + `perennialQualityFactorForField` on compact field status (`tools/registry/observability.ts:504-516`); `perennialPaybackAlerts` at `observe-views.ts:2877`.
- **Ledger/NAV settlement:** `establishBlock` debits `equipment`/credits `cash` once (`perennial-blocks.ts:259-271`); work debits `labor` (`:396-403`); sale debits `cash`/credits `crop_sales` (`:602-614`); removal debits `cash`/credits `equipment` at structure resale (`:675-687`). Structure basis enters `computeNav` via `structures` bucket (`scoring.ts:559-565`, `:276-282`).
- **Evidence class:** source-verified; no runtime probe run.

## Stage-specific — training/crop load
- `TRAINING_SYSTEMS = [open_center, vertical_shoot, pergola, spur_pruned]` (`perennial-blocks.ts:139-144`); `TRAINING_SYSTEM_FACTORS` (`147-157`) give yield/cost pairs 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92. Both `perennialBlockValueCents` (`:184-197`, costFactor) and `harvestBlock` (`:490-492`, yieldFactor) consume them.
- `thinFruit` (`:338-381`) requires finite 0–100 `cropLoadPct`, the crop window, and `lastThinYearIndex !== yearIndex`; `cropLoadPct` is rounded and persisted. Overload is penalised in `perennialBlockFactor` (`:725-728`) by `×(1 - min(0.25, (load-target)×0.005))`, so a caller cannot bypass it by setting a higher load (a higher load only lowers quality).
- Schema gap: the declared `establish_perennial_block` schema admits `crop_id` (`registry/perennial-blocks.ts:135`) but the handler reads only `cropId|crop` (`:183`); a schema-valid `crop_id` call returns `UNKNOWN_PRODUCT` (Low).
