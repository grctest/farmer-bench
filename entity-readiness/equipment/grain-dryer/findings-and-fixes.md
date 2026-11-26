# Findings and fixes — grain dryer audit

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift). Every finding carries an exact file/symbol fix plus a positive and negative regression scenario. All findings are **source-verified**; runtime is **not re-probed**.

## DRYER-001 — Critical: the dryer is not a persisted fixed asset; `DryerState` is a transient parameter

The prompt's core entity does not exist as state. `DryerState` is only an interface (`engine/drying.ts:23-26`); no `dryer` key exists on `FarmState` (`engine/state/types.ts`), no dryer entry exists in `STRUCTURES` (`engine/scenario.ts:60-109`), and the only "dryer" hardware is the `grain_dryer_controller` automation asset (`AUTOMATION_ASSET_KINDS` `engine/automation-assets.ts:14-24`). `resolveDryer` (`tools/registry/storage.ts:123-135`) therefore always falls back to `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR=500` and `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU=0.02`. Consequences: no dryer acquisition, condition, hazard, service, repair, storm/flood exposure, resale, auction or NAV bucket; caller cannot calibrate a dryer they own.

- **Fix** — add an optional `dryer` seam to `FarmState` with `{ id, capacityBuPerHour, fuelLitresPerBu, conditionPct, fullResaleValueCents }`, add one stable `grain_dryer` entry to `STRUCTURES` (`engine/scenario.ts:60-109`), and make `resolveDryer` (`storage.ts:123-135`) read that seam with a coded `NO_DRYER` rejection when absent. Add the dryer to `assertStateInvariants` (`engine/state/invariants.ts`) and a dryer NAV bucket in `computeDetailedNav` (`engine/scoring.ts:511-604`).
- **Positive regression** — a scenario that buys/builds a dryer creates one stable id, persists capacity/fuel/condition, and `scoreFarmRun` includes its condition-driven resale once.
- **Negative regression** — a scenario with no dryer receives `NO_DRYER` from `dry_batch` instead of silently using provisional constants; duplicate dryer ids fail `assertStateInvariants`.

## DRYER-002 — High: caller `availableHours` bypasses the 500 bu/h capacity throttle

`planDryerBatch` caps accepted bushels at `capacityBuPerHour × availableHours` (`engine/drying.ts:496-499`), but `availableHours` comes from `numberArg(input,'availableHours',10)` (`tools/registry/storage.ts:409-413`) and is exposed in the provider schema (`tools/input-schema-fallbacks.json`). A caller can set `availableHours` to an arbitrarily large value and dry any lot in one call, defeating the advertised 500 bu/h ceiling and changing throughput/cost economics by label.

- **Fix** — derive `availableHours` from persisted state/phase (`PHASE_WINDOWS` `engine/clock.ts`) rather than the argument; move `availableHours` into `ignoredDryerArgs` (`storage.ts:401-405`) or bound it with a hard engine cap inside `planDryerBatch` (`drying.ts:479-499`).
- **Positive regression** — a 20,000 bu lot with default 10 h dries at most 5,000 bu and reports `CAPACITY_EXCEEDED` with honest overflow.
- **Negative regression** — a caller passing `availableHours: 1e6` cannot dry more than the state-derived window; the oversized key is echoed in `ignoredArgs`.

## DRYER-003 — High: dryer fuel is display-only; the calibrated 0.018–0.022 band is unwired

`estimateDrying` computes `fuelGallons` from the hardcoded `DRYER_FUEL_GALLONS_PER_BU_PER_POINT=0.02` (`engine/drying.ts:48,102-107`), `resolveDryer` uses a separate hardcoded `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU=0.02` (`tools/registry/storage.ts:116-117,130-133`), and `planDryerBatch` labels `fuelLitres` from that rate (`drying.ts:506-510`). No path consumes fuel inventory or posts propane to the ledger: `dryBatch` posts a per-bushel `storage`/`cash` fee from the catalog elevator rate (`storage.ts:137-152,460-474`). The calibrated accessor `dryingFuelGalPerBuPerPoint()` (`engine/calibrated-livestock.ts:464-470`, band `:444`) is imported but **never called** at `engine/machinery.ts:6`; the catalog publishes a conflicting 0.015–0.018 band (`catalog/data/grain-handling.json:46`). The controller posts its own 1¢/bu/point energy (`automation-effects.ts:308,380-392`).

- **Fix** — make one calibrated rate authority: consume `dryingFuelGalPerBuPerPoint()` in `estimateDrying` and `resolveDryer`, align the catalog band to 0.018–0.022, and add a single fuel-burn settlement in `dryBatch` that debits a `fuel` inventory lot (or posts `fuel_expense`/`cash`) from `dryerBatchFuelGallons`, mirroring `refuel_generator` (`tools/registry/infrastructure.ts:450-535`). Remove the unused `machinery.ts:6` import.
- **Positive regression** — a 1,000 bu lot losing 5 points burns 100 gal at the calibrated midpoint and posts exactly one `fuel_expense`/`cash` pair; the ledger equals `estimate.fuelGallons × source price`.
- **Negative regression** — a caller-supplied `fuelLitresPerBu` cannot change gallons, and a zero-fuel scenario returns a specific `NO_DRYER_FUEL` code without posting a fee.

## DRYER-004 — High: `grain_dryer_controller` runs separate provisional math

`autoGrainDrying` (`engine/automation-effects.ts:364-441`) lowers any `bu` lot above 15 % by `AUTO_DRYER_PCT_PER_NIGHT=0.5` at `AUTO_DRYER_CENTS_PER_BU_POINT=1` (`:305-308`), with no dry-matter shrink, no `grainGradeAfterDrying` regrade, no heat-damage threshold, no capacity limit and no requirement that a dryer asset exist. It is reachable every Night via continuous automation (`engine/automation.ts:518-550`, called from `scheduler/index.ts:1331`), so it does not run the same math as `dry_batch` and can dry unlimited bushels.

- **Fix** — route `autoGrainDrying` through `planDryerBatch`/`dryGrainLot` with the persisted dryer seam from DRYER-001, cap by `AUTO_DRYER_PCT_PER_NIGHT`, and post energy through the same calibrated fuel-rate authority as DRYER-003.
- **Positive regression** — a Night controller cycle applies the same shrink, grade and fuel math as an equivalent `dry_batch`, limited to dryer capacity.
- **Negative regression** — with no serviced dryer asset, the controller records `no_execution_seam` and leaves lot moisture unchanged.

## DRYER-005 — High: no dryer wear, breakdown, storm/flood damage or repair path

Condition/hazard apply only to `state.machinery.machines` (`engine/machinery.ts#applyMachineWear`, `#rollBreakdown`, `engine/machinery-system.ts`) and structures. `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:343-429`), `protectAssetsFromFlood` (`:432-460`) and `applyFloodAssetExposure` (`:466+`) touch machines and `state.structures` only; the controller is in `extendedSystems.automationAssets` and is never a damage target. `repair_machine`/`repair_structure` (`tools/registry/machinery-repair.ts:33,300`) cannot name a dryer; only `service_automation` (`tools/registry/operations.ts:646-667`) restores controller condition.

- **Fix** — add dryer condition and `outOfService` to the DRYER-001 seam; include the dryer in `applyStructureWeatherDamage`/`applyFloodAssetExposure`/`protectAssetsFromFlood`; add a `repair_dryer` entry in `repairToolEntries` (`machinery-repair.ts:29`) priced from `repairQuoteCents`, and gate `dryBatch`/controller on `conditionPct>0 && !outOfService`.
- **Positive regression** — a storm damages dryer condition and resale, `dry_batch` returns `DRYER_BROKEN` with `enablingTool: repair_dryer`, and repair restores service once.
- **Negative regression** — a broken dryer cannot claim dried grain; an unprotected dryer loses more condition than a `protect_flood_assets` one.

## DRYER-006 — High: heat damage is caller-controlled, re-applied on no-op re-dry, and skipped over capacity

`dryingHeatShare` reads caller `dryingTempC` (default 60) and `exposureHours` (default `availableHours`) (`tools/registry/infrastructure.ts:58-69`); `heatDamageShare` enforces the 60 °C threshold (`engine/drying.ts:767-779`) but the temperature is not a persisted, observable setting. In `dryBatch`, `heatShare` is computed and applied in the non-overflow branch (`storage.ts:439-449`) **even when the lot is already dry** (`estimateDrying` no-op `drying.ts:92-95`), so repeated calls compound a value haircut; the over-capacity branch (`storage.ts:508-594`) never computes heat damage at all.

- **Fix** — move temperature into the persisted dryer seam (DRYER-001), compute `heatShare` from `estimateDrying` output only when `moisturePointsRemoved>0`, apply it in both branches, and guard with an idempotency/fault stamp on the lot so a completed batch cannot be re-haircut.
- **Positive regression** — a 70 °C batch on a wet lot applies exactly one heat discount and grade `heat_damaged`; an over-capacity 70 °C batch applies the same share to accepted bushels.
- **Negative regression** — a second `dry_batch` on the already-dried lot applies zero further damage; an out-of-band temperature (>published max) is rejected, not silently honored.

## DRYER-007 — Medium: stored grain grade ageing is not wired for grain lots

`advanceStoredCropQuality` (`engine/crop-quality.ts:465-510`) only regrades lots carrying `storageQuality`; `grainGradeAfterStorageDays` (`:905-920`) is reached only for those lots. `store_grain` writes `storageStructureId` and a wet-holding clock but never `storageQuality` (`tools/registry/storage.ts:1301-1312`), so a dried grain lot's grade does not decay with storage days; only the mycotoxin sample-grade gate is live at sale (`markets-tool-sell-spot.ts:381-393`).

- **Fix** — stamp `storageQuality: { cropId, storedYearIndex, storedDay, storability }` on grain lots in `store_grain`, and let `advanceStoredCropQuality` call `grainGradeAfterStorageDays` for them (`crop-quality.ts:465-510`).
- **Positive regression** — a dried `US No. 1` lot held 120 days regrades to `US No. 3` at sale.
- **Negative regression** — a freshly stored lot keeps its grade; a dried lot with no storage record is not silently regraded.

## DRYER-008 — Medium: `dry_batch` ignores destination capacity and moisture safety

`storageCapacityAvailable` (`engine/storage-logistics.ts:229-234`) gates `store_grain` (`storage.ts:1128-1131,1156-1159`) and the advisory `estimateStorage` (`:936-944`), but `dryBatch` (`:377-595`) mutates the lot in place without checking any structure, and `store_grain` permits wet grain with only a wet-holding clock (`:1247-1299`). `binEntryAllowed` (`engine/drying.ts:740-754`) checks confined-space safety, not lot moisture.

- **Fix** — add an optional `structureId` destination check in `dryBatch` using `storageCapacityAvailable` and a moisture/grade check mirroring `estimateStorage.safe`; surface `UNSAFE_STORAGE` with `redirect:['store_grain']`.
- **Positive regression** — drying into a full bin returns `UNSAFE_STORAGE` and leaves the wet lot unchanged.
- **Negative regression** — an unsafe destination cannot receive dried grain, and bin capacity is not double-counted.

## DRYER-009 — Medium: `commercialDryingFeeCents` is unwired

`commercialDryingFeeCents` (`engine/drying.ts:792-817`) has no callers. The commercial drying alternative is actually priced by `elevatorDryingFeeCents` in sale settlement (`engine/elevator.ts:175`, `engine/market-system.ts:1075-1091`, `engine/markets.ts:710,739-744`), so the named helper an agent would look for is dead while an equivalent fee is live elsewhere.

- **Fix** — have `elevatorDryingFeeCents`/market settlement call `commercialDryingFeeCents` (or delete the dead helper and point `lat.md` at the live one), and expose a read comparing on-farm `dryingFeePaidCents` with the commercial fee in `get_storage_status`.
- **Positive regression** — a quoted wet lot shows both fees from one shared helper and the cheaper option is selected.
- **Negative regression** — no caller price can override the commercial fee; both paths agree arithmetically.

## DRYER-010 — Medium: non-bushel lot throws a harness fault; already-dry/wrong-crop lots have no specific code

`dryBatch` only checks for a missing lot (`storage.ts:383-391`); a non-`bu` lot reaches `dryGrainLot`, which throws `RangeError` (`drying.ts:344-346`) that `classifyToolError` treats as `HARNESS_ERROR`, and no code distinguishes an already-dry lot or a wrong crop profile (`:397-405` silently defaults rate/target).

- **Fix** — add `ToolInputError` guards in `dryBatch` for `lot.unit !== 'bu'`, `moisturePct <= targetMoisturePct` and missing/non-grain handling profile with codes `NON_GRAIN_LOT`, `ALREADY_DRY`, `GRAIN_HANDLING_PROFILE_UNAVAILABLE` (`storage.ts:383-405`).
- **Positive regression** — a root lot and an already-dry corn lot return specific `VALIDATION`-class codes with no ledger post.
- **Negative regression** — no agent argument can produce `HARNESS_ERROR` from `dry_batch`.

## DRYER-011 — Medium: wet-holding clock is stamped at storage, not harvest

`wetHoldingClockAtHarvest` (`engine/drying.ts:606-639`) is called only from `store_grain` (`storage.ts:1288-1293`); its wrapper `withWetHoldingClockAtHarvest` (`:642-648`) has no caller at all. A wet lot that waits before `store_grain` carries no `wetHoldingHours`, so `advanceWetHoldingClocks` (`storage-logistics.ts:263-313`) cannot punish pre-storage delay; `buildObservation` still publishes a `WET_HOLDING_LIMIT` enabling tool (`observe-alerts.ts:1505`).

- **Fix** — stamp the clock in the harvest-completion path (`engine/crop-completion.ts` lot construction near `:1238-1250`) using `withWetHoldingClockAtHarvest`, and keep `store_grain` as a fallback.
- **Positive regression** — a wet lot held 48 h before storage shows `wetHoldingHours` and incurs Night shrink.
- **Negative regression** — a dry lot is never stamped; no duplicate clock is written by harvest and storage together.

## DRYER-012 — Medium: dryer cannot be resold or auctioned, and its controller is not disposed with it

`resaleValueAtCondition`/`auctionRealisedGrossCents` (`engine/machinery.ts:266-278,1195+`) are live only for `MachineState`; no sale tool can name a dryer, and no disposal path removes the linked `grain_dryer_controller` together. NAV has no dryer or outstanding-fuel-liability bucket (`engine/scoring.ts:511-604`); only controller capital is counted (`:190-201`).

- **Fix** — add a dryer disposal action that calls the DRYER-001 resale basis once, removes the dryer seam and any controller with `linkedId: dryerId`, and posts `cash`/`equipment` plus a NAV bucket (or explicit exclusion).
- **Positive regression** — selling a worn dryer yields less than a maintained one, posts cash once and removes both assets from NAV/status.
- **Negative regression** — a second disposal of the same id fails with `UNKNOWN_DRYER` and cannot mint cash.

## DRYER-013 — Low: sale path hardcodes the sample-grade threshold

`markets-tool-sell-spot.ts:390` uses literal `50` while the canonical constant is `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` (`engine/drying.ts:562`). Observation already imports the constant (`observe-views.ts:57`), so a future band change would desynchronize price grading from the readout.

- **Fix** — import and use `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` at `tools/registry/markets-tool-sell-spot.ts:390`.
- **Positive regression** — changing the constant changes both the readout and the sale grade together.
- **Negative regression** — no sale can grade a lot `sample` below the published threshold.

## DRYER-014 — Low: stale symbol reference and no dryer-specific schema entry

Prompt §4 cites `tools/registry/machinery-repair.ts#repairStructureToolEntries`, but the live export is `repairToolEntries` (`machinery-repair.ts:29`) with only machine/structure schemas; `buy_automation` schema is `['action','assetKind','kind','linkedId']` (`tools/input-schema-fallbacks.json`) with no `grain_dryer_controller`-specific fields. This is localized documentation/schema drift that obscures the absence of dryer-specific repair.

- **Fix** — update `lat.md/tool-catalog.md` / `lat.md/tool-domains.md` to name `repairToolEntries`, and add dryer keys (`dryerId`, `capacityBuPerHour`, `fuelLitresPerBu`) only if DRYER-001 lands; otherwise keep them out of the provider schema.
- **Positive regression** — latent references resolve to live symbols and the schema matches the handler's real arguments.
- **Negative regression** — no stale symbol passes a `lat check`-style link validation.

## Cross-cutting verification note

No `runtime-probed` claim appears in this audit. Committed artifacts (reference baseline, `lat.md` docs) are dated intent, not proof that today's source behaves identically; source-derived arithmetic here establishes defects/impossibilities (e.g. no persisted dryer, unused calibration accessor, caller-controlled capacity) but never runtime success.
