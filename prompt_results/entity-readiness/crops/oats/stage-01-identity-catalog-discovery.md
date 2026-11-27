# Stage 1 — Identity, catalog and discovery (`oats` / "Oats")

Stage verdict: **Partially functional**. The catalog identity, seed rate, bushel weight and GDD basis are real and source-verified; the agent-facing discovery tools do not publish the oats window/stage/forecast bundle, and the nurse-crop option has no implementation.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `oats` is a closed-union crop id | source-verified | `src/farmbench/catalog/schemas.ts:43-59` (`CROP_IDS`) | Pass |
| Catalog id/name/GDD/window/ceiling/price/flags/reference N | source-verified | `src/farmbench/catalog/data/crops/oats.json:2-103` | Pass |
| Loader resolves filename to id and validates dates | source-verified | `src/farmbench/catalog/crops.ts:10-38` (`loadCropCatalog`), `:87-123` (`parseCropCatalog`), `:165-170` (`findCropDefinition`) | Pass |
| 2.5 bu/ac seed rate with 32 lb/bu seed weight → 1,240,000 seeds/ac | source-verified (arithmetic) | `seed-populations.ts:82-91` (`SEED_BUSHEL_CROP.oats='oats'`), `:186-199` (`seedRateSeedsPerAcre`), `core/units.ts:33` (`oats:32`) | Pass |
| Population band 500k–1.8M seeds/ac accepts the conversion | source-verified (arithmetic) | `seed-populations.ts:130-134`, `:207-243` (`seedPopulationForCrop`) | Pass |
| `stubble_crop` / `storage_sensitive` / `straw_yielding` flags exist in schema/data | source-verified | `schemas.ts:221-224`, `oats.json:72` | Pass (declaration only) |
| Same flags are read by any engine/tool caller | source-verified | no matches outside `schemas.ts` for the three flag literals | **Fail** (OAT-01, OAT-05, OAT-13) |
| Nurse-crop option discoverable/chosen | source-verified | no `nurse` symbol in `src/`; `engine/intercropping.ts:40-63` profiles are clover/vetch/cereal rye | **Fail** (OAT-02) |
| `get_crop_guide` exposes oats window/stages/forecast | source-verified | `tools/registry/observability.ts:774-881` (`getCropGuide`, `void context`) | **Fail** (OAT-07) |
| `get_field_status` exposes field/stand observation | source-verified | `observability.ts:183-...`, `engine/observe-views.ts:1272-1560` | Partial |
| GDD basis unique (4.4/29/1100, no vernalization) and 90 bu/ac ceiling | source-verified | `crops/oats.json:4-9,59-62`; `timing-curves.ts:114` (`ZONE_GDD_TARGETS.oats=1100`) | Pass |

## Full trace

1. **Public tool / action + exact schema.** `get_crop_guide` (`domain: observe`, phase `*`, generated closed arg schema from `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` + `COMMON_TOOL_ARG_KEYS`, accepts `crop|cropId|crop_id`, default `corn`) — `tools/registry/observability.ts:774-881`. `get_field_status` (same domain/phase, generated closed schema with `field_ids[]`, `include_zones`, `cursor`, `limit`) — `observability.ts:183-215`. `catalog check` is an operator command, not an agent tool — `README.md:41`.
2. **Registration / availability predicate.** Both tools are in `TOOL_REGISTRY` via `observeToolEntries`/`observabilityToolEntries` spread at `tools/registry.ts:114-116`; uniqueness enforced by `TOOL_BY_NAME` (`:432-441`); provider visibility via `providerVisibleTools()` (`:519-522`) and `exportToolSchemas()` (`:586-645`); phase filter `isToolAvailableInPhase`; state filter `availableToolsForState` (`:498-517`). Neither has an `available` predicate, so both are always visible. No duplicate or shadow registration.
3. **Handler.** `getCropGuide.invoke` ignores `context` (`void context`, `observability.ts:785-787`) and emits a generic bulletin: hardcoded stages `:825-832`, `ZONE_GDD_TARGETS[crop]` `:787`, moisture text `ZONE_SAFE_MOISTURE_PCT` `:867`. `getFieldStatus.invoke` calls `fieldList`/`waterBudgetFor` and `projectFieldBlocks` (`observe-views.ts:1272`).
4. **Engine mutation.** None for either tool (read-only). Identity resolution itself happens in `loadCropCatalog`/`findCropDefinition` (`catalog/crops.ts:10-38,165-170`) into a `CropCatalog`; `assertSeedPopulations` (`seed-populations.ts:246-259`) rejects any crop whose seed rate cannot be converted.
5. **Scheduler / Night caller.** None for discovery. Catalog bundle is assembled at run creation through `engine/facade.ts#createRun` → `run-config.ts#resolveRunConfig` (design map: `lat.md/catalog.md:11-17`); source-verified that the dispatcher passes `context.catalog` (`runner/dispatcher.ts:1360-1383`).
6. **Persisted state + invariants.** Crop catalog is hashed via `hashCatalogBundle` (`catalog/loader.ts`, design map `lat.md/catalog.md:11`); `assertNoCatalogReferences` runs at commit boundaries (`lat.md/remediation-state.md:15`, historical doc claim). No per-crop state field is created by discovery. `assertStateInvariants` (`engine/state/invariants.ts`) has no oats-specific rule.
7. **Observation / alert.** `projectFieldBlocks` publishes `soilClass`, `soilTexture`, `compaction`, `trafficable`, `trafficabilityReason`, `stoneLoad`, `crop.id/stage`, `gddAccrued`, predicted flowering (`:1272-1324,1537-1558`), but no catalog window, seed-rate unit, GDD base, or forecast for the crop. `get_crop_guide` returns a generic bulletin that never mentions `oats` when called with `crop=oats` except the GDD number 1100.
8. **Ledger / NAV settlement.** None for discovery.
9. **Exact source symbols.** `schemas.ts:43` `CROP_IDS`; `catalog/crops.ts:10` `loadCropCatalog`, `:165` `findCropDefinition`; `seed-populations.ts:179` `seedPoundsPerBushel`, `:186` `seedRateSeedsPerAcre`, `:207` `seedPopulationForCrop`; `core/units.ts:28` `BUSHEL_WEIGHT_POUNDS`; `tools/registry/observability.ts:774` `getCropGuide`, `:183` `getFieldStatus`; `tools/registry.ts:380` `TOOL_REGISTRY`, `:498` `availableToolsForState`, `:520` `providerVisibleTools`, `:586` `exportToolSchemas`.
10. **Evidence class.** All rows `source-verified` except the committed reference artifact in README/CHANGELOG (`committed-artifact`). No `runtime-probed` rows.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Partial | Both read tools registered once and provider-visible, but the advertised discovery payload is absent (OAT-07). |
| Reachable | Pass | Phase `*`, no state predicate. |
| Executed | Pass | Handlers return real data (source-verified). |
| Effective | Fail | Catalog flags and nurse-crop option not consumed (OAT-01/02/05/13). |
| Observable + recoverable | Partial | Field status publishes stand truth; crop guide is generic. |
| Settled + durable | N/A | Read-only stage. |
| Repeatable + economical | Pass | Pure reads; no state mutation. |

**Findings:** OAT-01, OAT-02, OAT-05, OAT-07, OAT-13, OAT-15.
