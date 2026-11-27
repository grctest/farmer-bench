# Findings and fixes — ventilated root cellar

Severity-ranked. Every finding is **source-verified** against current `src/`; none is `runtime-probed`. Each fix names an exact file/symbol and gives one positive and one negative regression scenario (proposed, not executed). Prior-audit IDs F24-01 / NEW-5 are preserved as historical leads only.

## High

### RSC-01 — Exported schema cannot call `build_root_storage`

**Finding.** `build_root_storage` requires `capacity` (`tools/registry/operations.ts:397`) and accepts `capacityUnit`/`unit` (`:389`). Neither `capacity` nor `capacityUnit` appears in `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS` (`tools/input-schema-fallbacks.ts:404-571`) or `TOOL_ARG_ALIASES` (`tools/registry-types.ts:206-269`). `fallbackInputSchema` is closed (`additionalProperties:false`, `registry.ts:243-256,392-402`) and exported verbatim (`registry.ts:586-608`), so a schema-conformant provider call omits `capacity`, the handler defaults it to 0 and returns `VALIDATION_ERROR`. Dispatcher validation is open (`registry.ts:220-240`, `runner/tool-validation.ts:54`), so direct `invokeTool` works (`tests/unit/runner/root-storage-tools.test.ts:13-18`, committed artifact) — the defect is exclusively on the advertised provider surface. Same class affects `repair_structure` (RSC-13).

**Fix.** Add `capacity`, `capacityUnit`, `structureId`, `conditionGain`, `assetId` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts`, or declare hand-written `inputSchema` on the entries at `tools/registry/operations.ts:381`, `tools/registry/machinery-repair.ts:300`; keep `validationInputSchema` in parity.

- Positive: `exportToolSchemas()` entry for `build_root_storage` lists `capacity`/`capacityUnit`; a provider-shaped call with only schema keys returns `OK` and appends a structure.
- Negative: a call with `capacity` omitted or a non-weight `capacityUnit` still returns `VALIDATION_ERROR` with no state change.

### RSC-02 — Caller-controlled build economics and no owner-hour debit

**Finding.** `costCents` is read from agent input, defaults to 1,000,000 and accepts `0` (`operations.ts:401-407`); it is written directly to `resaleValueCents` (`:421`) and debited from cash (`:423-446`). No catalog/state-derived capital price and no owner hours are consumed (description at `:386` explicitly says "consumes no extra rules"). The committed test builds twice with `costCents: 0`. An agent can mint a free fixed asset and self-select its NAV basis (`engine/scoring.ts:259-265`).

**Fix.** Replace `numberArg(input,'costCents',…)` in `tools/registry/operations.ts#build_root_storage` with a catalog/state-derived quote (e.g. a `root_store_build` profile in `catalog/data/grain-handling.json` plus `calibrated-livestock.ts#CALIBRATED_MACHINERY`), reject non-positive values, and debit owner hours through the same `wellbeing.workedHoursToday` seam used by `prepBin` (`tools/registry/storage.ts:288-346`).

- Positive: build with a funded cash balance posts one balanced ledger entry at the catalog price and consumes the published owner hours.
- Negative: `costCents: 0`, a negative value, a caller price override, or a day with insufficient hours returns a specific code and leaves cash/structures unchanged.

### RSC-03 — Two competing ID spaces and an unfunded auto-create path

**Finding.** `build_root_storage` mints `ROOT-STORAGE-${structures.length+1}` with a real ledger entry (`operations.ts:409-446`); `findOrCreateRootStructure` mints `ROOT-STORE-${structures.length+1}` with `condition:100`, `resaleValueCents:0` and **no** cash posting (`tools/registry/storage.ts:84-114,1397-1408`). Both index off array length and there is no shared lookup or de-dup across prefixes. The zero basis makes later repair cost the 1-cent floor (`machinery-repair.ts:340-343`). Both prefixes are advertised as "the" root store (prompts/observations use `store_grain` as enabling tool, `observe-views.ts:305`).

**Fix.** Unify both creation paths on one helper in `src/farmbench/engine/storage-logistics.ts` that derives a unique id from a canonical sequence, prices capacity from the same catalog profile as RSC-02, posts cash/ledger once, and returns the id to `store_root_crop` and `build_root_storage`. Have `findOrCreateRootStructure` call it instead of building a literal `StructureState`.

- Positive: two sequential creations yield two unique ids in one namespace, both with non-zero funded basis and one ledger entry each.
- Negative: repeating a build with an explicit duplicate id returns `DUPLICATE_ID`; storing a root lot never appends a zero-value structure without a ledger entry.

### RSC-04 — Cure/hold settings and timers are advisory only

**Finding.** Catalog potato band 4–10 °C / 90–95% RH, cure note 10–15 °C for 10–14 days, and holding windows 168–336 h / 240–720 h exist (`catalog/data/grain-handling.json`), and `store_root_crop` echoes temp/RH/cure days in result data (`storage.ts:1485-1491`). But `StructureState` (`engine/state/storage-state.ts:9-24`) and `InventoryStorageQualityState` (`:62-78`) have no setting fields; `curingDays` is read only by invariant bounds and emitted once; `advanceStoredCropQuality` (`crop-quality.ts:465-511`) decays from `storability` and elapsed ordinals alone, ignoring temperature, humidity and ventilation. There is no tool to set or correct a setting.

**Fix.** Persist `cureTemperatureC`, `holdTemperatureC`, `relativeHumidityPct`, `ventilationOn`, `cureUntilDay` on the cellar/lot seam; add a `configure_root_store` tool in `tools/registry/storage.ts#storageToolEntries`; consume the bands in a single Night helper used by `advanceStoredCropQuality` so an out-of-band cellar raises loss and emits a specific notice.

- Positive: a cellar held at 4–10 °C / 90–95% RH through the cure and hold windows yields the catalog storability loss; a setting drift is visible and correctable before the lot is condemned.
- Negative: a cellar left at 25 °C / 50% RH with ventilation off visibly increases `storageLossPct` and lowers cwt/grade at Night; no caller can submit a setting that the state later reports as maintained.

### RSC-05 — Failed cellar does not spoil its roots faster

**Finding.** `failedStorageSpoilageFactor` (`engine/infrastructure-assets.ts:306-311`) counts only failed assets of kind `grain_bin`/`silo` (`INFRASTRUCTURE_ASSET_KINDS:41-54`). A root cellar is a `StructureState`, not that seam. `market-system.ts:306-308` multiplies root-lot nightly loss by that factor but passes the cellar structure only to `binPrepSpoilageMultiplier` (which reads prep dates), and `drying.ts#grainNightShrinkLoss` ignores `structure.condition`. Storm damage reduces condition/resale (`infrastructure-assets.ts:381-402`) but leaves root decay unchanged.

**Fix.** In `engine/market-system.ts` compute a root-structure condition factor from `structure.condition` (e.g. `1 + (100-condition)/100`, bounded) and include it in `prepMultiplier` for `isRootWeightUnit(lot.unit)` lots; extend `assertInfrastructureState`/scoring docs so a failed cellar is represented in one authoritative seam.

- Positive: a storm-damaged cellar (condition ≤ 60) loses measurably more cwt/value per Night than a matched sound cellar and `scoreFarmRun` reflects the difference.
- Negative: two identical lots in sound vs failed cellars do **not** have equal loss; a repaired cellar returns to baseline loss only after `repair_structure` restores condition.

### RSC-06 — Two independent Night shrink writers on the same root lot

**Finding.** `advanceStoredCropQuality` (`crop-quality.ts:465-511`, called at `agronomy.ts:1363-1366`) scales `quantity`/`valueCents` by cumulative storability loss. Independently, `market-system.ts:293-373` calls `grainNightShrinkLoss` (`drying.ts:236-257`), whose root branch (`binSpoilageLossByUnit`, `storage-logistics.ts:655-676`) removes another ~0.1%/day × prep multiplier plus mixing share from the same lot's quantity, and re-prices value at `:351-354`. Both run on each Night tick (`tick.ts:26,80`). Stored roots therefore lose cwt twice per Night.

**Fix.** Make one path authoritative: in `engine/drying.ts#grainNightShrinkLoss`, return `{loss:0}` for `isRootWeightUnit(lot.unit)` lots and let `advanceStoredCropQuality` own storability-based root shrink; or fold the prep/mixing/failed-condition multiplier into `advanceStoredCropQuality` and remove the root branch from `grainNightShrinkLoss`. Update the invariant doc accordingly.

- Positive: one stored root lot loses exactly the catalog-derived storability amount over 30 days with a single `storageLossPct` update.
- Negative: a paired careful-vs-control run shows one loss delta per lot per night, not the sum of the two formulas.

### RSC-13 — `repair_structure` is unreachable through the exported schema

**Finding.** The handler requires `structureId`/`structure_id` and optionally `conditionGain` (`tools/registry/machinery-repair.ts:308-320`), but neither key exists in the generated schema inventory (`input-schema-fallbacks.ts:422-571`) nor in `TOOL_ARG_ALIASES` (`registry-types.ts:206-269`). A conformant provider call yields an empty `structureId` → `UNKNOWN_STRUCTURE`. This is the only structure repair path, so a storm-damaged cellar has no provider-reachable recovery.

**Fix.** Same as RSC-01: register `structureId`, `structure_id`, `conditionGain` in `TOOL_ARG_KEYS_BY_NAME` or hand-write `inputSchema` at `machinery-repair.ts:300`.

- Positive: `get_structure_status` reports damage; `repair_structure` with schema keys restores condition and clears storm damage at 100.
- Negative: unknown id or a second claim at full condition returns `UNKNOWN_STRUCTURE` / `STRUCTURE_AT_FULL_CONDITION` with no ledger entry.

## Medium

### RSC-07 — Frost and warm spells have no effect on stored roots

**Finding.** `STRUCTURE_DAMAGE_EVENT_IDS` (`infrastructure-assets.ts:25-32`) contains fire/hail/derecho/blizzard/winter_storm but not frost. No caller of weather frost (`weather.ts#frostHarvestGate`) touches stored lots; searches of `market-system.ts`, the spot-sale handler and observation files for `frost` returned no root-storage path. Sugar-beet clamp frost protection is prose (`catalog/data/grain-handling.json`), not a timed action.

**Fix.** Add a root-frost Night helper in `engine/crop-quality.ts` (e.g. `applyRootFrostExposure(lots, weather, clock)`), call it from `engine/market-system.ts` Night pass when a frost/warm event is active, and emit `ROOT_FROST_EXPOSURE` with an enabling mitigation tool; add a frost event id/catalog row only with a fixed seed.

- Positive: a frosted potato lot visibly loses cwt/grade and posts a recovery alert before condemnation.
- Negative: a protected lot within its clamp window shows no frost loss; an unprotected lot does.

### RSC-08 — `storageOverflowBu` is a published but unwired helper

**Finding.** `storageOverflowBu` (`engine/storage-logistics.ts:404-412`, aliased at `:539`) has no engine or tool caller; it is only re-exported by `public/engine.ts:853` and `public/engine-markets.ts:74`. Root overfill is enforced by cwt math (`storage.ts:1441-1457`) instead. The prompt's bushel-denominated overflow signal is therefore not a live mechanic.

**Fix.** Either derive and emit `storageOverflowBu` in `rootMoveResult`/`store_root_crop` result data from the same capacity truth (clearly labeled as a derived bushel-equivalent), or scope the doc/barrel export to grain and remove the root implication.

- Positive: an overfill attempt returns a specific code with both `capacityShortfallCwt` and a state-derived `storageOverflowBu`.
- Negative: a fill within capacity returns zero overflow and no capacity notice.

### RSC-09 — No cellar resale/auction action

**Finding.** `resaleValueAtCondition` and `auctionRealisedGrossCents` are live only for machines (`engine/machinery.ts:266,1195`; `tools/registry/machinery.ts:296,622`; `machinery-auction.ts:180`; `quotes.ts:431`). No tool sells a `StructureState` (tool-name sweep found no `sell_structure`/`auction_structure`); `sellMachine` operates on machine ids (`equipment-acquisition.ts:47`). The cellar contributes to NAV only while held (`scoring.ts:259-281,465-468`).

**Fix.** Add `sell_structure` in `tools/registry/machinery-auction.ts` or `operations.ts`: price from condition-driven basis, remove the structure from `state.structures`, re-home/condemn its lots, and post one cash/crop-sales ledger entry. Reuse `resaleValueAtCondition` with a structure-shaped input.

- Positive: a maintained cellar sells for more than a storm-damaged one; cash/receivables post once and the asset leaves NAV/inventory.
- Negative: a second sale of the same id returns a specific code with no second cash entry.

### RSC-10 — Root cure/storability state is not observable

**Finding.** `StorageObservation` (`engine/observe-views.ts:755-780`) exposes structure capacity/used/free/condition and lot quantity/unit/grade but no `storability`, `curingDays`, `storageLossPct`, temperature or humidity. `get_storage_status` is explicitly grain-only (`tools/registry/observability.ts:126-178`). `grainStorageView` hardcodes `enablingTool:'store_grain'` even for `ROOT-STORAGE`/`ROOT-STORE` structures (`observe-views.ts:305`).

**Fix.** Extend `engine/observe-views.ts#grainStorageView` and `tools/registry/observability.ts#get_storage_status` with a root branch that emits cwt occupancy, cure progress, `storability`, `storageLossPct`, elapsed holding days and the correct `enablingTool` (`store_root_crop`), plus an alert when the catalog window is exceeded.

- Positive: an agent can read a cellar's cwt occupancy and a lot's cure progress before deciding to sell.
- Negative: a lot past its holding window produces a specific alert naming the sale enabling tool.

### F24-01 — Holding-window hours remain advisory (preserved ID)

**Finding.** `short_term_holding_hours` is 168–336 h for potato and 240–720 h for sugar beet (`catalog/data/grain-handling.json`); `rootHoldingDays` (`crop-quality.ts:178`) uses it only to derive sugar-beet `curingDays`. No warning is emitted when a stored root exceeds the window (v6 finding, re-confirmed source-only).

**Fix.** Export a per-crop holding-window helper and emit `ROOT_HOLDING_WINDOW_EXCEEDED` from `advanceStoredCropQuality` with the exceeded hours and `sell_spot` as enabling tool.

- Positive: a lot stored within the window has no warning.
- Negative: a lot stored past the window emits the specific alert.

## Low

### RSC-12 — `rootAwareSaleRedirect` unwired and generic crop redirect

**Finding.** `rootAwareSaleRedirect` (`engine/application-constraints.ts:1403-1408`) has no live caller; `sell_product` still redirects crops to `['sell_spot','settle_elevator']` (`tools/registry/market-sale-redirect.ts:33-45`) instead of unit-aware outlets. No state corruption results because `store_root_crop`/`sell_spot` enforce unit and grade truth.

**Fix.** Call `rootAwareSaleRedirect(lot.productId, lot.unit)` in `market-sale-redirect.ts#marketSaleRedirect` so root weight units redirect to `['sell_spot','sell_direct']`.

- Positive: `sell_product` with a cwt potato lot returns a unit-aware redirect.
- Negative: `sell_product` with a grain lot keeps the elevator redirect.

## Status legend

All findings are **source-verified**; **runtime-probed** is absent by authorization. Committed tests are labeled **committed-artifact** in the stage matrices and are not proof of today's dispatcher behavior.
