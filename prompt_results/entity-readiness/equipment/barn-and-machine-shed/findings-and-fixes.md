# Findings and fixes — Barn / machine shed

Evidence labelling: every finding below is **source-verified** against current `src/` (no dispatcher probe, no `bun test`, no live provider was run). NAV magnitudes are **source-derived arithmetic**, not runtime-probed cash results. Committed artifacts (root `README.md`, `CHANGELOG.md`) are dated evidence only.

Severity: Critical = core-loop blocker / state corruption / money mint; High = advertised capability dead, materially misleading or economically exploitable; Medium = partial mechanic, hidden state or agent friction; Low = localized schema/document/helper drift.

Counts: **Critical 2 · High 4 · Medium 4 · Low 3**.

---

## BMS-01 (Critical) — Opening barn failure never removes 20 head of housing; sq_ft is not a stocking gate

- **Reality.** `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` (`src/farmbench/engine/infrastructure-assets.ts:300`) is consumed only by `invokeMoveHerd` (`src/farmbench/tools/registry/housing.ts:265-271`) through `failedInfrastructureCount(state, 'barn')`, which reads `extendedSystems.infrastructure.assets`. The opening barn is `state.structures` id `barn` (`src/farmbench/engine/scenario.ts:60-68`) and the opening state has no `infrastructure` seam. `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:343-429`) writes `condition`/`resaleValueCents`/`stormDamagePct` to `state.structures` and never sets `failed` on an infrastructure asset. Housing capacity comes from caller-supplied `HousingState.capacityHead` (`tools/registry/housing.ts:152-156`), not the barn's 2000 sq_ft.
- **Fix.** In `tools/registry/housing.ts#invokeMoveHerd`, derive the barn penalty from `state.structures`: add `barnCapacityLossHead(state)` in `engine/infrastructure-assets.ts` that returns `FAILED_BARN_CAPACITY_LOSS_HEAD` for each `barn`/`machine_shed` structure whose `condition` is at or below a published failure threshold, and use it in place of / in addition to `failedInfrastructureCount(state,'barn')`. Separately, cap `create_housing` capacity by available barn sq_ft (`structure.capacity` with `capacityUnit === 'sq_ft'`) converted through a published head-per-sq_ft constant, returning `HOUSING_FULL` with `nominalCapacityHead` and `enablingTool:'repair_structure'` when the barn is failed.
- **Positive regression:** open the canonical state, `create_housing capacityHead=25`, `move_herd head=25` → OK; damage `barn` to condition 0 through a storm event; a second `move_herd` for the same 25 head → `HOUSING_FULL` with `failedBarns≥1` and `capacityHead≤5`.
- **Negative regression:** the same move on a sound barn at condition 70 → OK with full 25 head; an infrastructure-only failed barn (no `state.structures` failure) must still apply the existing 20-head penalty without double-counting.

## BMS-02 (Critical) — `repair_structure` prices from the damaged basis and mints NAV

- **Reality.** `tools/registry/machinery-repair.ts:340-343` computes `costCents = resaleValueCents * gainApplied / 100` using the *written-down* resale, while the restored value at `:353-359` is `max(old, fullResaleValueCents * repairedCondition / 100)`. `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:382-387`) infers `fullResaleValueCents = resaleValueCents*100/condition` — from the opening 2.5M¢@70 this yields ≈3.57M¢ — and writes resale to ≈1.07M¢ at condition 30. One `repair_structure conditionGain=70` then costs ≈750k¢ and restores resale to ≈3.57M¢, a ~1.75M¢ asset uplift against a ~750k¢ cash debit; machine repair instead quotes from `fullConditionValueCents` (`engine/machinery.ts:181-190`, `:256-263`).
- **Fix.** In `tools/registry/machinery-repair.ts#repair_structure`, compute `costCents` from a single stable basis: `const basis = fullResaleValueCents(structureLike)` using the same `fullConditionValueCents`-style helper as machinery (add a shared `assetFullConditionValueCents` in `engine/machinery.ts` generic over `{condition,resaleValueCents,fullResaleValueCents?}`), then `costCents = round(basis * gainApplied / 100)`. Also fix `applyStructureWeatherDamage`'s basis inference and `engine/finance/household-night.ts#structuresWearNight` to stamp the true 2.5M¢/2.0M¢ full basis at opening (`engine/scenario.ts:60-76`) so scoring (`:259-281`) and sale quote the same basis.
- **Positive regression:** barn at condition 30 with full basis 2.5M¢, `repair_structure conditionGain=70` → cost 1.75M¢, resale 2.5M¢, NAV delta ≈0 after the cash debit.
- **Negative regression:** a never-damaged barn repaired one point at a time and a storm-damaged barn repaired in one call must pay the same total for the same condition gain; two identical calls in one round must refund via idempotency (`runner/dispatcher.ts#idempotencyKey:775`) with no second condition write.

## BMS-03 (High) — `machine_shed` is a dead asset; lay-up has no shed, cover or capacity linkage

- **Reality.** Whole-tree search finds `machine_shed` only at `src/farmbench/engine/scenario.ts:70`. `lay_up_machine` (`tools/registry/machinery-logistics.ts:704-810`) stamps `laidUp` on `MachineState` with no structure id; `applyMachineLayUp` (`engine/machinery-system.ts:990-1057`) charges 8,500¢ and protects from cold soak regardless of whether any shed exists; `failedStorageSpoilageFactor` (`engine/infrastructure-assets.ts:306-311`) reads only `grain_bin`/`silo`. No catalog implement is resolved for shed storage.
- **Fix.** Add `layUpStructureId?: string` to `MachineState` (`engine/state/land-state.ts:75-80`), require in `tools/registry/machinery-logistics.ts#layUpToolEntry` an existing `machine_shed` with `condition>0` and free `capacity` (sq_ft, via a published sq-ft-per-implement constant), and return `NO_COVERED_STORAGE` / `SHED_FULL` / `SHED_FAILED` codes. Have `applyMachineColdExposure` (`engine/machinery-system.ts:1064`) consult the referenced shed's condition, and clear `layUpStructureId` on `sell_structure` (`tools/registry/structures.ts:164`). Validate stored implement ids against `catalog/equipment.ts#parseEquipmentCatalog:164`.
- **Positive regression:** with a sound shed and a catalog-listed machine, `lay_up_machine` succeeds, shed free capacity drops, cold exposure suppressed; failing the shed then denies lay-up and resumes exposure.
- **Negative regression:** on a farm with no shed (or a sold shed), `lay_up_machine` returns `NO_COVERED_STORAGE` and posts no 8,500¢ charge.

## BMS-04 (High) — `protect_flood_assets` grants free, permanent, unconditional immunity

- **Reality.** `tools/registry/infrastructure.ts:546-564` accepts arbitrary comma-separated `assetId`s with no cost, no flood prerequisite and no existence check. `protectAssetsFromFlood` (`engine/infrastructure-assets.ts:432-460`) sets `floodProtected:true`; `applyFloodAssetExposure` (`:466-537`) skips protected assets and never clears the flag. Only `applyStructureWeatherDamage` resets it (`:401`), so a Day-1 free call shields all future floods until a storm happens.
- **Fix.** Add `floodProtectedThroughDay` / `floodProtectedYearIndex` to `StructureState` augmentation (`engine/storage-logistics.ts:12-28`), require an active/forecast flood (inspect `state.events`) or post a published sandbagging cost in `tools/registry/infrastructure.ts#protect_flood_assets`, validate each id against `state.structures`/`state.machinery.machines` with `UNKNOWN_ASSET`, and clear the flag in `applyFloodAssetExposure` after the exposure night or at year rollover.
- **Positive regression:** protect during an active flood → no damage that night; next year's flood without re-protection applies the 15% exposure.
- **Negative regression:** protecting a non-existent id returns `UNKNOWN_ASSET` with unchanged state; calling protect with no flood and no cost is rejected.

## BMS-05 (High) — laid-up machines remain field-available and keep wearing/breaking; no draw-out path

- **Reality.** Whole-tree `laidUp` search shows reads only in `engine/machinery-system.ts:1002,1036,1088`, observation files, and `tools/registry/machinery-logistics.ts:735,771`. `engine/scheduler/capacity.ts#capacityResourcesForState:80-105` derives slots from serviceable fleet without excluding `laidUp`; `applyMachineWear` (`engine/machinery.ts:175`) and `breakdownHazard` (`:201`) never check it. No `return_from_layup` tool exists.
- **Fix.** Exclude `laidUp` machines in `capacityResourcesForState` and in work-order machine selection (`engine/scheduler/index.ts#operatorQualifiedForOperation` / `selectNextQueuedOrder`); add a `draw_machine_from_layup` handler in `tools/registry/machinery-logistics.ts` that clears `laidUp`/`layUpRequested` and `layUpStructureId` without touching `condition`, and report availability in `get_machine_status`.
- **Positive regression:** lay up a machine → schedulable slots drop and a work order naming it queues; draw out → slots restored and the order activates, with condition unchanged.
- **Negative regression:** a laid-up machine cannot be bound to a harvest work order; no second lay-up charge is posted (`ALREADY_LAID_UP`).

## BMS-06 (High) — no buy/build path for either structure; sale is one-way

- **Reality.** Whole-tree tool-name search finds only `repair_structure`, `sell_structure`, `protect_flood_assets`, `get_structure_status`, `register_infrastructure_asset`; no `build_structure`/`buy_structure` writes `state.structures`. `register_infrastructure_asset` (`tools/registry/infrastructure.ts:76-116` → `engine/infrastructure-assets.ts#addInfrastructureAsset:133-172`) creates a separate infrastructure asset with no cash/owner-hour posting. Once `sell_structure` filters the asset (`tools/registry/structures.ts:164-166`) there is no recovery.
- **Fix.** Add a `build_structure` tool with a closed schema (`structureKind: 'barn'|'machine_shed'`, `sqFt`, `contractorId?`) that validates the ids against a catalog table, debits cash once through `postLedgerEntry`, consumes bounded owner/contractor hours, appends a `StructureState` with an explicit `fullResaleValueCents`, and rejects duplicates with `DUPLICATE_STRUCTURE`.
- **Positive regression:** build a replacement shed after sale → one ledger posting, distinct id, correct resale basis, visible in `get_structure_status`.
- **Negative regression:** a second build of `machine_shed` while one exists → `DUPLICATE_STRUCTURE` with unchanged cash/ledger.

## BMS-07 (Medium) — 15% flood exposure is a per-night step that stacks across the flood window

- **Reality.** `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (`engine/infrastructure-assets.ts:38`) and `applyFloodAssetExposure` (`:466-537`) apply up to 15% every night while an open flood incident persists (`engine/events.ts:617-637`); the catalog flood lasts 12 ticks = 3 nights (`catalog/data/events/events.json`), so up to ~45% can accumulate. The constant is documented as a *per-night* maximum, so the advertised 15% total exposure is not honoured.
- **Fix.** Stamp `lastFloodDamageYearIndex`/`lastFloodDamageEventId` on `StructureState` and `MachineState`, and have `applyFloodAssetExposure` skip an asset already charged for that flood event; alternatively raise `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` accounting to a cumulative budget per event.
- **Positive regression:** a 3-night flood with the incident open every night → each unprotected structure loses at most 15% total.
- **Negative regression:** two distinct floods in one year can each apply up to 15%; a protected structure loses 0.

## BMS-08 (Medium) — sale ignores housed livestock/laid-up machines and leaves dangling references

- **Reality.** `structureInUse` (`tools/registry/structures.ts:22-42`) checks only `inventory[].storageStructureId` and active work-order `effectData`. `sell_structure` removes the structure (`:164-166`) but never clears `herd.housingId` (`tools/registry/housing.ts:299-310`) or any laid-up machine's storage link, and there is no such link today (BMS-03).
- **Fix.** Extend `structureInUse` to scan `state.livestock` for `housingId === structureId` and `state.machinery.machines` for `layUpStructureId === structureId`, returning `PRECONDITION_FAILED` with `enablingTool: 'move_herd'` / `'draw_machine_from_layup'`. On a permitted sale, evict/clear any remaining references and assert no orphan ids in `assertStateInvariants` (`engine/state/invariants.ts:89`).
- **Positive regression:** a barn with any housed herd → sale rejected, cash/condition unchanged; after moving the herd, sale succeeds and no herd references the barn.
- **Negative regression:** selling an empty shed does not change any machine's `condition` or `resaleValueCents`.

## BMS-09 (Medium) — structure sale uses an ad-hoc price helper and caller-controlled transport; named helpers unwired for structures

- **Reality.** `tools/registry/structures.ts#structureSaleGrossCents:45-56` reproduces condition scaling inline; `resaleValueAtCondition` (`engine/machinery.ts:266`) is typed to `MachineState` and has only machine callers (`:310,611,622`), and `auctionRealisedGrossCents` (`:1195`) has callers in `tools/registry/quotes.ts:431` and `tools/registry/machinery-auction.ts:180` but none for structures. Transport is caller-set via `numberArg(input,'transportCents',0)` (`structures.ts:108`) with no catalog/state basis.
- **Fix.** Generalise `resaleValueAtCondition`/`fullConditionValueCents` to accept `{condition,resaleValueCents?,fullResaleValueCents?}` and route `structureSaleGrossCents` through it; derive transport from a published per-structure catalog figure or echo an out-of-band `transportCents` into `ignoredArgs` as ignored.
- **Positive regression:** a caller sending `priceCents=1` and `transportCents=999999999` gets the engine gross with `ignoredArgs` reporting both, and cash equals the state-derived net.
- **Negative regression:** two sound barns with identical state sell for identical proceeds regardless of caller labels.

## BMS-10 (Medium) — storm/flood notices have no structured enabling tool

- **Reality.** `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:1495-1547`, `noticeEnablingTool:1550`) maps `INFRASTRUCTURE_FAILED` and `MACHINE_BREAKDOWN` but not `STRUCTURE_STORM_DAMAGE` or `FLOOD_ASSET_DAMAGE`. `observe-views.ts:2212-2236` therefore classifies them passive; the message text says "use repair_structure"/"use protect_flood_assets" but no `enablingTool` field reaches the agent.
- **Fix.** Add both codes to `NOTICE_TOOL_BY_CODE` with validated tool references (`repair_structure`, `protect_flood_assets`), and extend `projectInfrastructureView` (`engine/observe-views.ts:1191-1221`) to include `stormDamagePct`, `floodProtected` and `cause`.
- **Positive regression:** after a storm, `get_observation` shows an actionable `STRUCTURE_STORM_DAMAGE` notice with `enablingTool:'repair_structure'`.
- **Negative regression:** unrelated notices keep their existing enabling-tool behaviour and no new code is emitted on a quiet day.

## BMS-11 (Low) — `sell_structure` provider schema omits handler aliases/args accepted by dispatch

- **Reality.** `tools/input-schema-fallbacks.json` key `sell_structure` is `['action','structureId']`, while the handler reads `structure_id` (`tools/registry/structures.ts:71-72`) and `transportCents` (`:108`). `runner/tool-validation.ts#validateToolArgs:54` uses the broad `validationInputSchema` for generated tools (`tools/registry.ts:406-427`), so dispatch accepts keys the provider-visible closed schema (`exportToolSchemas:586`) does not advertise.
- **Fix.** Extend the fallback key entry for `sell_structure` with `structure_id` and `transportCents` (and the ignored price aliases if they should be echoed), then regenerate `tools/input-schema-fallbacks.json`.
- **Positive regression:** a provider call with `structure_id:'barn'` passes schema validation and sells the barn.
- **Negative regression:** an unknown key still fails the closed provider schema; dispatch and provider schemas agree for all handler-read keys.

## BMS-12 (Low) — `stormDamagePct` is display-only and never reduced by partial repair

- **Reality.** Written by `engine/infrastructure-assets.ts:398,509`, read only by `tools/registry/infrastructure.ts:240` and cleared only at full condition by `tools/registry/machinery-repair.ts:361-368`. No settlement or production consumes it, so a barn repaired from condition 30 to 90 still displays `stormDamagePct: 40`.
- **Fix.** Derive the displayed value from `100 - condition` relative to the full basis (or reduce it proportionally on partial repair) and either consume it in a live gate (e.g. resale discount) or remove it from the public status view to avoid implying a mechanic that does not exist.
- **Positive regression:** partial repair from 30→90 reduces displayed storm damage from 40 to the proportional remainder; full repair clears it to 0.
- **Negative regression:** a sound structure always reports 0, including after a flood with `floodProtected:true`.

## BMS-13 (Low) — structure wear decrements condition without recomputing resale/basis

- **Reality.** `engine/finance/household-night.ts#structuresWearNight:13-29` writes `condition: condition - 0.5` every 30 days with no `fullResaleValueCents` stamp and no resale recompute. Machines instead route through `engine/machinery.ts#withRecomputedResale:286`. With a full basis present, `engine/scoring.ts#structureWriteDownCents:275-281` returns `resale - full` and ignores condition, so post-storm wear has no NAV effect while `sell_structure` prices the lower condition.
- **Fix.** Add `applyStructureConditionWrite(structure, condition)` next to `withRecomputedResale` in `engine/machinery.ts` (or `engine/infrastructure-assets.ts`) that recomputes `resaleValueCents` from the stable basis, and call it from `structuresWearNight`, `applyStructureWeatherDamage` and `repair_structure`.
- **Positive regression:** wear from 70→69.5 reduces resale by the published per-point basis amount once; NAV and sale quote agree.
- **Negative regression:** a no-wear 30-day window leaves both condition and resale unchanged.

---

## Verification pointers

See [verification.md](verification.md) for the exact check inventory, what was and was not run, and the evidence-class discipline applied to every claim. No source, test, catalog, config, `lat.md/` file or sibling audit folder was modified.
