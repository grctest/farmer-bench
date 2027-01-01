# Verification

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe,
`bun test`, full check chain, or live model provider was run.

## Audit header

| Item | Value |
|---|---|
| Seed | not executed (intended `--seed 1`) |
| Ruleset | `standard` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, 40 ac, $100,000 cash) |
| Horizon | 365 days / 1 crop year |
| Evidence classes | `source-verified`, `committed-artifact` |

## Prompt source anchors (30)

All 30 anchors exist, are exported, and are referenced by live callers in current `src/`.

| Anchor | Present | Exported | Live caller / use |
|---|---|---|---|
| `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` | yes | yes | `engine/agronomy.ts` (two Night/yield sites) |
| `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | yes | yes | `harvestQualityOverlay`, `potatoFieldCureForecast` |
| `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` | yes | yes | `harvestQualityOverlay` (sugar_beet branch) |
| `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` | yes | yes | `crop-completion-harvest.ts`, `crop-completion.ts`, `crop-zone-commit.ts`, `forage.ts`, `observe-views.ts` |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | `engine/agronomy.ts` Night block |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | yes | yes | registered tick system (`engine/tick.ts` `'markets'`) |
| `src/farmbench/tools/registry/storage.ts#storageToolEntries` | yes | yes | `tools/registry.ts` |
| `src/farmbench/tools/registry/operations.ts#operationsToolEntries` | yes | yes | `tools/registry.ts` |
| `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` | yes | yes | `store_root_crop`, `findOrCreateRootStructure`, `rootStoreBuildQuoteCents` |
| `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt` | yes | yes | `store_root_crop`, `findOrCreateRootStructure` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | `tools/registry.ts` |
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes | `sellSpot`, `sell_spot`, `sell_direct`, `settle_specialty_contract` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `spotQuoteForLot` |
| `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` | yes | yes | `tools/registry/logistics.ts` settlement ticket |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | `engine/scheduler/index.ts`, `coop-system.ts`, `custom-job-market.ts`, `hire-contractor.ts` |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | `crop-completion-harvest.ts`, `crop-completion.ts`, `crop-zones.ts` |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | yes | yes | `tools/work-order-label-checks.ts` |
| `src/farmbench/engine/application-constraints.ts#harvestAllowed` | yes | yes | `application-constraints.ts` label check (two sites) |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | `tools/registry/storage.ts` (grain dryer/prep paths) |
| `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` | yes | yes | `engine/market-system.ts` (grain Night, root-skipped) |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | `persistence/run-store.ts`, `season/attempt.ts`, `validity/performance.ts` |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | NAV/score path |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | `runner/dispatcher.ts:1660`, persistence snapshot/manifest, verify-run |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | observation/tool paths |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | schema generator (`tools/registry.ts`) |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | `runner/tool-validation.ts`, `runner/dispatcher.ts` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | public dispatch surface |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | `drying.ts` ceiling / `get_crop_guide` (F24-08) |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | harvest grade path (`crop-completion-harvest.ts`) |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | `plant_field` handler (`field-work.ts`) |

## Additional symbols checked

| Symbol | Result |
|---|---|
| `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock` | present, exported, used by `settledLotPriceCents` (F24-02) |
| `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` | present, `{potato, pumpkin}`, used by `contractSaleMode` (F24-03) |
| `src/farmbench/engine/crop-quality.ts#protectClampLot` | present, used by `protectClampPaid` |
| `src/farmbench/engine/storage-logistics.ts#rootStoreBuildQuoteCents` / `#fundRootStore` | present, used by `build_root_storage` and `findOrCreateRootStructure` |
| `src/farmbench/tools/registry/storage.ts#store_root_crop` | tool handler present; ignores caller protected/`frostProtection` (F24-01 resolved) |
| `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` | exported, used by `observe.ts` |
| `src/farmbench/engine/observe.ts` clamp-overrun alert | names `deliver_to_coop` (F24-06) |
| `src/farmbench/tools/registry/community.ts#deliver_to_coop` | present; rejects `lot.unit !== 'bu'` (F24-06) |

## Tool surface verification

| Tool | Registry file | Domain | Phase | Provider-visible | Notes |
|---|---|---|---|---|---|
| `get_field_status` | `observability.ts` | observe | `*` | yes | read-only; potato `cureForecast` |
| `get_soil_status` | `observability.ts` (alias of `get_soil_report`) | observe | `*` | yes | read-only; `rotationPathogenPressure` |
| `get_crop_guide` | `observability.ts` | observe | `*` | yes | grain-drying fields on roots (F24-08) |
| `get_weather_forecast` | `observe.ts` | observe | `*` | yes | requires seed |
| `get_profit_levers` | `profit-levers.ts` | finance | `*` | yes | read-only |
| `order_input` | `inputs.ts` | inputs | `M/A/E` | yes | next-morning delivery |
| `plant_field` | `field-work.ts` | field_work | `*` | yes | zoned path for standard opening |
| `scout_field` | `field-work.ts` | field_work | `*` | yes | stamps scouting history |
| `spray_field` | `field-work.ts` | field_work | `M/A/E` | yes | label/REI gates |
| `fertilise_field` | `field-work.ts` | field_work | `M/A/E` | yes | product required |
| `irrigate_field` | `field-work.ts` | field_work | `M/A/E` | yes | water right + well |
| `harvest_field` | `field-work.ts` | field_work | `*` | yes | root implement gate |
| `build_root_storage` | `operations.ts` | operations | `M/A/E` | yes | charges calibrated quote |
| `store_root_crop` | `storage.ts` | storage | `M/A/E` | yes | root only; auto-creates store |
| `manage_storage` | `storage.ts` | storage | `M/A/E` | yes | `protect_clamp`; `prep_bin` refuses roots |
| `configure_root_store` | `storage.ts` | storage | `M/A/E` | yes | holds readings |
| `sell_spot` | `markets-tool-sell-spot.ts` | markets | `E` | yes | root units supported; contract gate |
| `sell_direct` | `market-channels.ts` | markets | `M/A/E` | yes | potato direct channels; unit label bug |
| `settle_specialty_contract` | `markets-specialty.ts` | markets | `M/A/E` | yes | potato outlet refusal matrix |
| `activate_work_order` | work-order activation | field_work/... | — | yes | queue recovery |
| `advance_one_day` | clock/observe | — | — | yes | phase advance |

## Schema verification notes

- `store_root_crop` is generated from `TOOL_ARG_KEYS_BY_NAME['store_root_crop']`, which includes
  `lotId`/`lot_id`, `structureId`, `temperatureC`, `relativeHumidityPct`, `ventilationOn`/
  `ventilation_on`, `clampCondition`, `clampHoldDays`, `frostProtection`, plus common keys.
- `build_root_storage` keys include `capacity`, `capacityUnit`, `unit`, `structureId`, `name`, and
  `costCents` (ignored).
- `sell_spot` keys include `crop`, `lotId`/`lot_id`, `quantity`/`qty`, `signalRef`, plus legacy price
  keys that are rejected (`priceCents`, etc.).
- `sell_direct` keys include `channel`/`buyer`/`buyerId`, `crop`, `quantity`/`qty`, `lotId`/`lot_id`.
- Validation order (`runner/dispatcher.ts#invokeToolCore`): JSON args → size cap → tool lookup/admission
  → phase/availability/prerequisite → call-id/idempotency → schema (`validateToolArgs`) → handler →
  invariant check (`assertStateInvariants`) → envelope. Rejections are non-destructive and include
  `cashBefore/After` and `stateHashBefore`.

## lat.md references

All 17 prompt-named lat.md files exist and resolve:

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | tool catalog + stale root-store claim (F24-14) |
| `lat.md/tool-plumbing.md` | yes | validation/dispatch map |
| `lat.md/tools.md` | yes | agent tool contract |
| `lat.md/crop-operations.md` | yes | quality, hauling, storage, settlement |
| `lat.md/crops.md` | yes | soil, GDD, yield, rotation |
| `lat.md/marketing-channels.md` | yes | direct channels and sale routing |
| `lat.md/events-markets.md` | yes | spot pricing |
| `lat.md/enterprise-economics.md` | yes | settlement authority |
| `lat.md/compliance-trade.md` | yes | label/REI/food-safety gates |
| `lat.md/environmental-systems.md` | yes | weather/soil/field work |
| `lat.md/weather.md` | yes | seeded forecasts and frost |
| `lat.md/finance.md` | yes | ledger/capital |
| `lat.md/finance-night.md` | yes | Night settlement |
| `lat.md/scoring.md` | yes | NAV and outcomes |
| `lat.md/state-seams.md` | yes | storage state seams |
| `lat.md/invariants.md` | yes | invariant hub |
| `lat.md/scheduler.md` | yes | work-order activation |

## Runtime / test status

- Fixed-seed dispatcher probe: **not run** (no operator authorization).
- `bun test`: **not run** (per prompt).
- Live model provider: **not run** (per prompt).
- No runtime success is claimed. The state arithmetic in F24-02/F24-05 is source-derived only.

## Summary

- Prompt anchors checked: 30 — missing: 0 — unexported: 0 — no live caller: 0.
- Additional symbols: 8 checked, all present/exported or tool-handler present.
- Tool surface: 21 relevant tools inspected; all resolve and are phase/admission-consistent.
- Findings: 3 High, 4 Medium, 7 Low, 1 prior High resolved (F24-01).

## Implementation verification (2026-12-31)

Re-verified against the current tree after implementing F24-02..F24-15. Targeted tests were run
with a 180s timeout; unrelated pre-existing failures in other suites are noted explicitly.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-root-crop-v6.test.ts` | **19 pass / 0 fail** (new regressions for F24-02, F24-03, F24-04, F24-05, F24-07, F24-08, F24-09, F24-10, F24-11, F24-12, F24-13, F24-15, schema) |
| `timeout 180 bun test tests/unit/engine/root-cellar-frost.test.ts` | **5 pass / 0 fail** (F24-02 double-dock, F24-06 recovery hints and ignored clamp args, F24-15 delivery precedence) |
| `timeout 180 bun test tests/unit/engine/potato-late-blight-zoned.test.ts` | **5 pass / 0 fail** (F24-03/F24-10 refusal code/tool and cwt channel labelling) |
| `timeout 180 bun test tests/contract-sale-gate.test.ts` | **7 pass / 1 fail**; the remaining failure is the pre-existing unrelated `bale_straw` residue expectation (received 150, expected 0), not touched by this remediation |
| `timeout 180 bun test tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts` | **20 pass / 1 fail**; the one failure is the pre-existing `build_root_storage` exported-schema `structureId` reachability check, not introduced by this pass |
| `timeout 180 bun test tests/unit/engine/enh-slice-05b.test.ts` | **15 pass / 3 fail**; all three failures are pre-existing unrelated aeration exchange-rate checks (`PRECONDITION_FAILED`) |
| `timeout 180 bun test tests/unit/entity-readiness/crops-sugar-beet.test.ts` | **15 pass / 2 fail**; both failures are pre-existing unrelated implement/plow checks (`CROP_SCOPE_MISMATCH`, `FROST_RISK`) |
| `timeout 180 bunx biome check <16 touched files>` | **0 errors**, 16 pre-existing warnings (no new errors in touched regions) |
| `timeout 180 lat check` | **300 pre-existing repo-wide errors**; no errors mention `lat.md/tool-catalog.md` or the new test |

### Files changed in this remediation

- `src/farmbench/engine/crop-quality.ts` — root overlays stamp `handlingClass: 'root'`.
- `src/farmbench/engine/state/storage-state.ts` — `InventoryLotState.settledValueFactor`.
- `src/farmbench/engine/harvest.ts` — `HarvestLotInput.settledValueFactor` persisted by `harvestToInventory`.
- `src/farmbench/engine/crop-completion-harvest.ts`, `engine/crop-zones.ts`, `engine/crop-zone-commit.ts` — persist state-derived factor on whole-field/zoned root harvests.
- `src/farmbench/engine/market-sale-paths.ts` — non-stacking root dock, propagated state-derived value factor, grade-adjusted premium cap.
- `src/farmbench/engine/market-system.ts` — `postRootStorageRealizedLoss`.
- `src/farmbench/engine/agronomy.ts` — Night posts root shrink/frost realized loss.
- `src/farmbench/engine/observe.ts` — strict-crop contract fallback alert wording.
- `src/farmbench/tools/registry/observability.ts` — root guide omits grain drying fields; strict contract note.
- `src/farmbench/tools/registry/storage.ts` — tight-fit auto-created store; handling-class validation.
- `src/farmbench/tools/input-schema-fallbacks.ts` — `configure_root_store` admits ignored clamp-protection args.
- `lat.md/tool-catalog.md` — current `store_root_crop` contract.
- `tests/unit/agent-readiness-root-crop-v6.test.ts` — new regressions.
- `tests/contract-sale-gate.test.ts`, `tests/unit/engine/root-cellar-frost.test.ts` — stale expectations corrected to the corrected contract.

No fixed-seed 365-day dispatcher probe was run in this pass.
