# Findings and fixes — The root-cellar manager (`ROOT-STORAGE-n` / `ROOT-STORE-n`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive and negative regression scenario. No source, test, catalog, config or `lat.md/` file was modified during this audit.

| ID | Severity | Status | Title |
|---|---|---|---|
| RC-CALLER-CLIMATE | High | Open, source-verified | Caller-reported cellar temperature/humidity drive Night root decay |
| RC-CURE-TIMERS | Medium | Open, source-verified | Cure/hold timers are lot-day arithmetic; 13–16 °C cure band not persisted |
| RC-REPAIR-PREREQ | Medium | Open, source-verified | Damaged root cellar cannot reach `repair_structure` without a hidden construct work order |
| RC-SCHEMA-CLAMP | Medium | Open, source-verified | Clamp/temperature settings absent from closed dispatch and provider schemas |
| RC-COLD-FLOOD-FLAG | Low | Open, source-verified | `COLD_STORE_FLOOD_DAMAGE_FACTOR` never applies to built root cellars |
| RC-AUCTION-PATH | Low | Open, source-verified | Cellar sale skips the realised-auction path (informational) |

No Critical findings were identified: no core-loop blocker, state corruption, harness crash or money-mint path was found in current source.

## RC-CALLER-CLIMATE — Caller-reported cellar temperature/humidity drive Night root decay

**Severity:** High · **Status:** Open, source-verified

**Claim.** The Night root-decay path (`advanceStoredCropQuality`) reads `storageQuality.holdingTempC` / `holdingRhPct`, which are caller-supplied at `store_root_crop` and `configure_root_store`. The weather-authoritative resolver `storageAirForDay` — which deliberately ignores caller overrides — is **not** called by this path. An agent can declare ideal 7 °C / 92 % RH and avoid warm/dry rot regardless of the seeded weather, bypassing ventilation/energy consequences.

**Evidence.** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (lines 1460–1481), `#rootCellarConditionMultiplier`, `#potatoCellarRotSharePct`; `src/farmbench/tools/registry/storage.ts#store_root_crop` (3069–3074), `#configure_root_store` (3334–3339); `src/farmbench/engine/storage-logistics.ts#storageAirForDay` (282–316) and its callers (`storage.ts:1041,1711`, `infrastructure.ts:537`) — none in the Night root path.

**Fix.** `src/farmbench/engine/agronomy.ts#advanceStoredCropQuality` call site (line 2196): before calling, resolve the cellar air from `storageAirForDay` using seeded `weatherForRunDay` (`src/farmbench/engine/storage-logistics.ts#storageAirForDay`) and stamp authoritative `holdingTempC`/`holdingRhPct` onto each stored root lot from that result; pass the lot into `advanceStoredCropQuality` with caller-provided readings moved to an `ignoredArgs` echo. Keep `configure_root_store` as a reading/alert tool, not the price authority.

**Regression scenarios.**
- **Positive:** With a seeded warm/dry night (e.g. 28 °C / 40 % RH), a stored potato lot loses measurably more cwt than the same lot on a cool/humid night, using identical caller arguments.
- **Negative:** Two otherwise identical calls that differ only in a caller-supplied `temperatureC`/`relativeHumidityPct` produce identical Night loss and grade.

## RC-CURE-TIMERS — Cure/hold timers are lot-day arithmetic; cure band not persisted

**Severity:** Medium · **Status:** Open, source-verified

**Claim.** The 10–14 d potato cure at 13–16 °C and the 7–14 d hold are prose. `rootHoldingDays` collapses catalog `short_term_holding_hours` to one 10–30 d window (potato ≈ 11 d), and `rootHoldingWindowStatus` / `potatoCellarRotSharePct` / `advanceStoredCropQuality` use plain elapsed-day arithmetic. No persisted 13–16 °C cure setting exists (`grain-handling.json` potato `handling_notes` says 10–15 °C), and `rootCellarConditionMultiplier` treats a 13–16 °C cure as warm (accelerated loss), contradicting the documented cure.

**Evidence.** `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (361–382), `#rootHoldingWindowStatus` (385–415), `#potatoCellarRotSharePct` (1237–1261), `#rootCellarConditionMultiplier` (1190–1228); `src/farmbench/catalog/data/grain-handling.json` (potato/sugar-beet profiles); `src/farmbench/tools/registry/storage.ts#potatoStorageHoldingWindow`.

**Fix.** `src/farmbench/catalog/data/grain-handling.json`: add a persisted `cure_temperature_c {min:13,max:16}`, `cure_days {min:10,max:14}` and `hold_days {min:7,max:14}` block to the potato root profile and the corresponding `clamp_days {min:10,max:30}` block to sugar beet. Then in `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, accumulate a `cureProgressDays`/`holdProgressDays` counter on `storageQuality` from nights whose resolved cellar air is inside the persisted bands; only mark a lot cured/hold-complete when both the day count and the band exposure are satisfied. Exempt the cure band from `rootCellarConditionMultiplier`'s warm penalty while `cureProgressDays` is below the target.

**Regression scenarios.**
- **Positive:** A cure interrupted by three out-of-band nights takes three extra in-band days to complete; a cure that stays inside 13–16 °C for 10–14 d completes on the published schedule.
- **Negative:** A normal in-band cure's total days remain within the published 10–14 d band, and a hold stays within 7–14 d.

## RC-REPAIR-PREREQ — Damaged root cellar cannot reach `repair_structure` without a hidden construct work order

**Severity:** Medium · **Status:** Open, source-verified

**Claim.** `repair_structure` requires `constructReady === true`, a completed `construct_structure` work order, a delivered loader machine and a catalog `construct` capability. Neither root-store creation path sets these fields, so a storm/flood-damaged cellar returns `PRECONDITION_FAILED` until the agent completes an extra work order that the build result and repair description never mention.

**Evidence.** `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` (512–561, enabling hints at 551–560); `src/farmbench/tools/registry/operations.ts#build_root_storage` (621–628); `src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure` (529–536); `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (1540–1608, the only `constructReady` setter).

**Fix.** `src/farmbench/tools/registry/operations.ts#build_root_storage` and `src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure`: stamp `constructReady: true`, `lastConstructWorkOrderId` (or a documented sentinel the repair handler accepts) and `lastConstructMachineId` on the created root structure at build, so a newly built cellar can be repaired directly; alternatively relax `src/farmbench/tools/registry/machinery-repair.ts#repair_structure`'s `constructReady` gate for structures whose `capacityUnit` is a root weight unit. Update the repair description to name root stores.

**Regression scenarios.**
- **Positive:** A condition-40 root cellar repairs in one `repair_structure` call to a higher condition with one ledger line, and a second call in the same tick returns `STRUCTURE_AT_FULL_CONDITION`/`PRECONDITION_FAILED` with no second charge.
- **Negative:** A damaged grain bin still requires its construct work order (no regression to the existing gate for non-root structures).

## RC-SCHEMA-CLAMP — Clamp/temperature settings absent from closed dispatch and provider schemas

**Severity:** Medium · **Status:** Open, source-verified

**Claim.** `VALIDATION_ARG_KEYS` does not include `clampCondition`, `clampHoldDays`, `frostProtection`, `holdingTempC` or `holdingRhPct`, so Ajv rejects them at dispatch. `store_root_crop`'s generated provider schema omits `temperatureC`; `configure_root_store` has no per-tool key entry and exposes generic `airTemperatureC`/`relativeHumidityPct` that its handler does not read (it reads `temperatureC`/`holdingTempC`). The 10–30 d clamp hold and observed warm/wet/frozen condition therefore cannot be explicitly submitted, and setting correction is schema-drifted.

**Evidence.** `src/farmbench/tools/input-schema-fallbacks.json` (`tools.store_root_crop`, absent `tools.configure_root_store`, `all` lacks clamp keys); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `#COMMON_TOOL_ARG_KEYS`, `#ENV_READINESS_HANDLER_ARG_KEYS`; `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS`, `#fallbackInputSchema`, `#mutationToolArgKeys`, `#validateToolArgs` caller; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/tools/registry/storage.ts#store_root_crop`, `#configure_root_store`.

**Fix.** `src/farmbench/tools/input-schema-fallbacks.json`: add `temperatureC`, `holdingTempC`, `holdingRhPct`, `clampCondition`, `clampHoldDays`, `frostProtection`, `ventilationOn`, `relativeHumidityPct` to the `tools.store_root_crop` and `tools.configure_root_store` key arrays and to `all`. Alternatively add them to `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`-style `HANDLER_ARG_KEY_MAPS` under a new root-storage map so both the exported closed schema and `VALIDATION_ARG_KEYS` admit them. Align `configure_root_store` to read `airTemperatureC` as an alias of `temperatureC`, or drop it from the schema.

**Regression scenarios.**
- **Positive:** An agent calling `store_root_crop` with `clampHoldDays: 20` and `clampCondition: "frozen"` gets `OK` with those values persisted; `configure_root_store(temperatureC: 7, relativeHumidityPct: 92)` persists the corrected reading and changes Night loss.
- **Negative:** `clampHoldDays: 9` or `31` still returns `INVALID_CLAMP_HOLD_DAYS`; a caller price/grade label is still echoed and ignored.

## RC-COLD-FLOOD-FLAG — `COLD_STORE_FLOOD_DAMAGE_FACTOR` never applies to built root cellars

**Severity:** Low · **Status:** Open, source-verified

**Claim.** The exported `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` only reduces flood damage when `structure.coldStore === true`; the only writer of that flag is the emergency `check_cold_chain` action. `build_root_storage` and `findOrCreateRootStructure` never set it, so the advertised root/cold-store flood authority does not touch built cellars (they take full flood exposure).

**Evidence.** `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `#applyFloodAssetExposure` (1814–1847); `src/farmbench/engine/emergency-response.ts` (277–284); the two creation paths above.

**Fix.** `src/farmbench/tools/registry/operations.ts#build_root_storage` and `src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure`: set `coldStore: true` on created root structures (with `StructureState#coldStore` already declared in `infrastructure-assets.ts`), so the published factor applies; or scope the factor by `isRootWeightUnit(structure.capacityUnit)` in `applyFloodAssetExposure`.

**Regression scenarios.**
- **Positive:** Two identical flood events damage a built root cellar half as much as a non-root structure of the same condition.
- **Negative:** A non-root structure's flood damage remains unchanged, and a protected cellar still takes zero flood damage via `protect_flood_assets`.

## RC-AUCTION-PATH — Cellar sale skips the realised-auction path

**Severity:** Low · **Status:** Open, source-verified

**Claim.** `auctionRealisedGrossCents` is a live caller on machine auctions but not on `sell_structure`; the cellar uses deterministic `auctionSettlement` on `resaleValueAtCondition`. Price is still engine truth, but the advertised cellar auction path lacks realised market-day noise.

**Evidence.** `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (1954–2010), `#auctionSettlement`; callers in `machinery-auction.ts` and `quotes.ts`; `src/farmbench/tools/registry/structures.ts#sell_structure` (249–253).

**Fix.** If realised noise is intended for structures, route `structureSaleGrossCents` through `auctionRealisedGrossCents` with a stable structure id and the same `machinery.auction` RNG stream; keep `auctionSettlement` for commission/transport. If deterministic resale is intended, document it and drop the structure-auction claim from the implementation notes.

**Regression scenarios.**
- **Positive:** Two cellars of equal condition and basis but different seeded market-day draws realise different gross proceeds, both below/above book only within the published noise band.
- **Negative:** Caller-supplied `priceCents`/`grossCents` still cannot change proceeds, and a full-condition cellar still realises at most the 1.2× factor cap.

## Resolved since prior audit

The following were open or caveated in earlier reports / the prompt's post-remediation notes and were **re-verified against current source**; they are **not** re-reported as open findings.

- **COMMON-06** (`recommendationId` absent from closed `buy_machine` schema) — resolved: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` admits it via `DEALER_HANDLER_ARG_KEYS` with the snake alias normalized.
- **COMMON-08** (lay-up a silent Night no-op) — resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500 c ledger line.
- **"Invariants only at effect/tick boundaries"** — resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts#invokeToolCore` (line 1620).
- **F-EQ-02** (odometer live only in realism) — resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally.
- **Absent root helper claim** — resolved: `rootQuantityCwt`, `rootOccupancyCwt` and `storageOverflowBu` have live storage, observation and dispatcher callers (stages 1–2, 5).
- **RC-04 (failed-structure spoilage skips root stores)** — re-verified resolved in current source: `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` applies `rootStructureConditionFactor(structure.condition)` to root lots (≥1.8× at the failed threshold ≤20). The prompt note still lists RC-04 as Medium, but current source closes it; it is therefore not carried as an open finding.
- **cwt-vs-bu sale mismatch (prompt failure mode 11)** — re-verified handled: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` derives `unitPrice` from catalog `base_price.unit` (cwt for potato, t for sugar beet) for non-`bu` lots; `rootCwtToBuEquivalent` is confined to overflow/build basis.

Back to the [pack index](README.md).
