# Verification — cherry orchard block

## Authorized probe evidence

**None.** No fixed-seed public-dispatcher probe was authorized; per the audit instructions the
runtime behavior was **not re-probed**. No tests, lint, typecheck, `lat check`, full checks or
live providers were run. There are no call transcripts, state hashes or captured outputs to
report; every claim below is **source-verified** (or explicitly marked committed-artifact /
historical).

## Source-derived checks performed

All checks were direct reads/greps of current files; no execution.

| Check | Result | Evidence |
|---|---|---|
| `cherry` is a `PERENNIAL_PROFILES` block id, not a `CROP_IDS` entry | Confirmed: profile at `src/farmbench/engine/perennial-blocks.ts:162-177`; absent from `src/farmbench/catalog/schemas.ts#CROP_IDS:44-62` | source-verified |
| Profile facts (label, chill 1000, windows 355–65 / 105–165, bearing 5, biennial 0.1, load 68, costs 2,000,000/26,000/28,000, 10,000 lb @ 90¢) | All match `PERENNIAL_PROFILES.cherry` | source-verified |
| Structure id / lot id | `blockStructureId` → `PERENNIAL-<fieldId>` (`:274-276`); `harvestBlock` → `FRUIT-<fieldId>-<year>` (`:1000`) | source-verified |
| Tool registration | `perennialBlockToolEntries` (orders 146.6–150.85) spread into `TOOL_REGISTRY` (`tools/registry.ts:89,159`); mutations phase `M/A/E`; reads `phase:'*'`, `readOnly:true` | source-verified |
| Public care tools reach engine | Handlers call `pruneBlock`/`thinFruit`/`harvestBlock`/`sellPerennialFruitLot`/`removeBlock` (`tools/registry/perennial-blocks.ts:201-549`) | source-verified |
| Owner-hour cap | `PERENNIAL_OWNER_HOURS` establish 4 / prune 2 / thin 2 / harvest 3 / remove 2; `perennialCapacityGate` uses `OWNER_OPERATOR_BANDS.maxHoursPerDay`; `chargePerennialHours` on success only; absent wellbeing seam → `enforced:false` disclosure | source-verified |
| Establishment state + ledger | `establishBlock` writes block/structure, posts `equipment` debit + `cash` credit, sets cash from `accountBalanceCents` (`:467-499`) | source-verified |
| Care paid once | `applyBlockWork` posts `labor`/`cash`; once-per-season prune stamp (`:533`) and once-per-year thin stamp (`:585`) | source-verified |
| Factor terms | juvenile `0.25+age/(bearing×1.5)`, ×0.85 missed prune, overload `1−min(0.25,(load−target)×0.005)`, frost `1−min(0.5,injury/100)`, health factor, biennial ×0.9 when `last>mean`, noise `0.97+noise×0.03`, clamp `[0.6,1.2]`, rounded to 3 decimals (`:1466-1515`) | source-verified |
| Bearing gate | `NOT_BEARING` until `age ≥ 5` and not establishment day (`:980-987`); field-level `ALREADY_HARVESTED` (`:977-979`); duplicate lot `DUPLICATE_LOT` (`:1001-1003`) | source-verified |
| Advisory yield | `recordBlockYield` stamps `advisory:true` (`:682`); biennial history filters `advisory` and `skipped` (`:1497-1499`); real-harvest slot excludes them (`:990-999`) | source-verified |
| Skipped-year marker | `recordBlockSkippedYear` (`:854-896`) has no caller; `backfillSkippedYears` only at `:1045-1049` | source-verified |
| Grade/settlement | grade thresholds at `:1017-1024`; `valueCents = quantity×price×gradeFactor` (`:1025-1027`); sale at `lot.valueCents` (`:1194`) with `cash`/`crop_sales` posting (`:1198-1210`) | source-verified |
| Refusal / anti-laundering | `FRUIT_REFUSED_GRADES=['sample']` (`:295`); `#isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` (`:323-328`, sale `:1173-1175`); `bushelOnlyLotBlock` → `FLOWER_BUNCH_ONLY` (`:1161-1163`); `lienSaleGuard` at sale (`:1182-1185`) and removal (`:1353-1368`) | source-verified |
| Disposal | `FRUIT_DISPOSAL_COST_CENTS=2500` (`:337`); `disposePerennialFruitLot` posts `losses`/`cash` and consumes lot (`:1285-1317`); wrappers at donation/forced-sale/processing (`community.ts:226,1442`; `market-channels.ts:209,715-722,766-773`; `value-added-processing.ts:39,121`) | source-verified |
| Removal | salvage = worn `structure.resaleValueCents` minus same-year establishment-harvest charge; lien guard; history row ≤4; `lastPerennialRemovalYearIndex` (`:1325-1463`) | source-verified |
| Frost hardiness | `FROST_CROP_HARDINESS_C.cherry = -2` (`engine/weather.ts:81`); provisional list includes cherry (`water-rights.ts:1280-1288`); Night stamp caller `agronomy.ts:1370,2082-2088` | source-verified |
| Frost harvest gate | `frostHarvestGateForField` (`water-operations.ts:810-842`) has no caller; annual harvest paths call `frostHarvestGate` directly (`registry-work-order-harvest.ts:533,874`) | source-verified |
| Disease group | `ROTATION_PATHOGEN_HOST_GROUPS.cherry='orchard_replant'` (`crop-quality.ts:1674`); `orchardReplantSuccessorPressure` read only at `establishBlock:442-445`; `recordBlockDiseasePressure` uncalled | source-verified |
| Cold chain | `FRUIT_INSTANT_SALE_BASIS` no holding window (`:308-312`); `hold_produce` returns `NON_PRODUCE_CROP` for cherry (`tools/registry/storage.ts:3143-3150`); `lat.md/crops.md:152` documents instant sale | source-verified + committed-artifact |
| Structure wear | `structuresWearNight` decays every 30th day by 0.5 condition via `applyStructureConditionWrite` (`finance/structure-wear-night.ts:15-32`) — monthly, not literally nightly | source-verified |
| NAV | `computeNav` (`:1032`), `forcedLiquidationNav` (`:1242`), `scoreFarmRun` (`:1291`); haircuts `perennial:0.85`, `structures:0.5` (`:1054-1062`) | source-verified |
| Observation | `perennialBlockAlerts` joined into observation (`observe-views.ts:5049`); block view joined at `:3903-3930`; `buildObservation` (`:4013`); `perennialPaybackAlerts` (`observe-alerts.ts:1112-1143`) | source-verified |
| Horizon warning | profiles `noMonetizationPath` (`registry/perennial-blocks.ts:589-591`); status `paybackBeyondHorizon`+warning (`:669-702`); status has no explicit `noMonetizationPath` (finding F-16) | source-verified |
| Invariant | `state/invariants-extra.ts:530-546` validates canonical id/system, day, load 0–100, history ≤4, scores 0–1; no year-order/boolean/injury checks | source-verified |
| Docs map | `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` read; `lat.md/crops.md:142-169`, `design-decisions.md:73`, `invariants.md:23`, `scoring.md:23` confirm settlement/valuation descriptions; root `README.md` and `CHANGELOG.md` read (`:185` product-decision note) | committed-artifact |

## Replay / year-boundary assertions (source-derived, not executed)

1. **New Year wrap** — `careSeasonStartYear(day,355,65,yearIndex)` (`:366-374`) makes a day-355 prune and a next-year day-10 prune the same season; `lastPruneSeasonStartYear` persisted at `:555` enforces one prune per season across the boundary.
2. **Annual stamps** — `lastThinYearIndex`, `lastPerennialHarvestYearIndex`, `lastPerennialRemovalYearIndex`, `yieldHistory[].year` and `fieldHistory[].yearIndex` are absolute crop-year values; no rollover reset exists in source.
3. **History bounds** — `MAX_BLOCK_YIELD_HISTORY = 4` (`:261`) and `fieldHistory.slice(-4)` (`:1410`) bound replay growth; `boundedYieldHistory` drops skipped markers first (`:916-923`).
4. **Structure basis** — condition/resale persist in `structures[]`; decay only via the 30-day wear tick or damage; `removeBlock` reports `navBasisCents`, `removalHaircutCents` and `sameYearRemovalChargeCents` so salvage cannot exceed the carried basis.
5. **Lot uniqueness** — `FRUIT-<fieldId>-<year>` id checked against inventory before mint (`:1001-1003`); `consumeInventoryQuantity` removes the lot on sale/disposal (`:873-889`); a retry sees `NO_SUCH_LOT`.
6. **Ledger** — `postLedgerEntry` validates balanced entries (`:175-191`), supports `onceKey` (`:169-174`) and rejects postings at or before a closed watermark (`:161-168`). Perennial callers rely on state guards rather than supplying a onceKey.
7. **Seeds 2/3** — only the `uniform(seed,'agronomy.yield_noise',…)` term changes (`:1506-1513`), a 0.97–1.0 band; source arithmetic shows it cannot cross the 0.85 US No. 1 or 0.70 US No. 2 thresholds for the full-care vs missed-prune cases. **Arithmetic, not a probe.**
8. **730 days** — age and all guards use absolute `yearIndex`, so no double-posting occurs; `PERENNIAL_RUN_HORIZON_YEARS` still reports 1 (finding F-11). Terminal-state success was not executed.

## Explicit non-re-probed statement

No statement in this report asserts that a dispatcher call succeeded at runtime. All "positive
regression" and "negative regression" entries are proposed source-derived assertions for a
future authorized probe, not observed outcomes. Helper-only seams (`frostHarvestGateForField`,
`recordBlockDiseasePressure`, `recordBlockSkippedYear` at year boundary, `chillHours`) are counted
as gaps rather than implemented consequences, per the evidence contract.
