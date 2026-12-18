# Findings and fixes - structure and land sale

Severity: **Critical / High / Medium / Low**. Every finding cites a file/symbol pair with its live-caller chain and, where a runtime claim is made, a fixed-seed dispatcher probe (`--seed 1`) run for this audit. Probes were short play-session calls or one-run scripts, not the test suite. No fresh 365-day run was executed (operator compute constraint); the committed reference artifact is cited where relevant.

Summary: **1 Critical, 3 High, 6 Medium, 6 Low.**

---

## Critical

### F51-01 - Building a structure and selling it mints cash without bound

- **Where**: `src/farmbench/tools/registry/structures.ts#structuresToolEntries` - `build_structure` prices from `STRUCTURE_BUILD_SPECS` / `infrastructureRegistrationCostCents`, `sell_structure` prices from `structureResaleValueAtCondition` via `auctionSettlement`.
- **Conflict**: `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_BUILD_SPECS` (:347-366) barn cost 2,000,000 / full resale 2,500,000, machine shed 1,600,000 / 2,000,000; `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents` (:69-78) grain bin 475,000 per 1,000 bu while the sale basis is 800,000 per 1,000 bu (structures.ts:474-476).
- **Probe (seed 1)**: first sell the opening barn (+2,410,000), then with hired `W-1` as `contractorId` (ownerHours 0): build -2,000,000 -> sell +2,410,000 repeated three times, **+410,000 per cycle**, no owner-hour cost. Grain bin: sell opening bin +761,000, build 21,000 bu -9,975,000, sell +16,281,000 - **cash 10,000,000 -> 17,067,000 in three calls**.
- **Caller chain**: `TOOL_REGISTRY` -> `availableToolsForState` -> `invokeToolCore` -> handler -> `postLedgerEntry` -> committed state, with no exploit probe in `src/farmbench/validity` covering structure flips.
- **Fix**: make the sale basis derive from the same recorded cost basis as the build (never above it) for every spec; round the basis once. Add a `structureFlipBot` to `src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS` and a build->sell mechanic scenario to `SALES_MECHANIC_SCENARIOS`. Charge contractor labour when `contractorId` is used.

---

## High

### F51-02 - A zoned growing crop bypasses the land-sale block and is destroyed

- **Where**: `src/farmbench/tools/registry/leases.ts#standBlocksLandSale` (:259-264) reads only `field.cropStand`; `sell_land` calls it at :1094. Zone stands are written by `src/farmbench/engine/crop-zones.ts#plantZone` (:581).
- **Probe (seed 1)**: same parcel, same stand shape. Whole-field stand -> `PRECONDITION_FAILED`, `rejectionCode: CROP_STAND_BLOCKS_SALE`, fields left 2. Zone stand on `zones[0]` -> **`OK`, netCash 6,297,480, fields left 1, zone stands left 0** - the crop is destroyed with the field.
- **Caller chain**: `plant_field` accepts `zoneId`/`zones[]` (documented in `crop-operations`) -> `plantZone` writes `zone.cropStand` -> `sell_land` never reads it -> fields filtered out at leases.ts:1267.
- **Fix**: one helper over `field.cropStand` plus every `field.zones[].cropStand`/`cropId`; return the blocking zone ids and the per-zone `terminate_crop`/`harvest_field` path with the same `CROP_STAND_BLOCKS_SALE` payload.

### F51-03 - Structure sale leaves its linked infrastructure asset; part of the NAV structures bucket has no outlet

- **Where**: `src/farmbench/engine/infrastructure-assets.ts#buildGrainBinStructure` (:844-906) creates a `grain_bin` asset and stamps `structure.infrastructureAssetId` through `#addInfrastructureAsset` (:730-781). `sell_structure` never reads that field. `src/farmbench/engine/scoring.ts#collectRawSums` (:790-796) adds `#infrastructureAssetNavValueCents` and `#manureFacilityNavValueCents` (`scoring-nav-helpers.ts`:27-58) into the structures bucket. No disposal tool exists in `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` or `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`.
- **Probe (seed 1)**: `infrastructureAssetNavCents` = 665,000 against a structures bucket of 9,992,382 (raw structure resale basis 9,327,382). After selling a built grain bin, rebuilding returned **`HARNESS_ERROR: duplicate infrastructure asset grain-bin-hopper`**.
- **Fix**: remove or retire the linked asset atomically on sale (or refuse and name the retirement tool); add an infrastructure/manure disposal action; publish the three audit sub-buckets in `navComponents` (`observability.ts`:1399-1426) so the unrealizable share is visible.

### F51-04 - Selling land leaves leases and field-bound enterprises on the sold parcel

- **Where**: `src/farmbench/tools/registry/leases.ts#sell_land` state update (:1247-1281) touches only parcels, fields, CRP keys and a CRP cover restriction. `#buy_land`'s buyout path by contrast retires leases and filters scheduled rent (:948-1010).
- **Probe (seed 1)**: buy `crp_ready_strip_35`, `lease_pasture` on `F-002`, then sell the parcel. `sell_land` returned `OK`; `PASTURE-1` still exists with `annualRentCents 857,500`, two unpaid installments and `pastureFieldId: F-002` - a removed field. Same structural gap for `extendedSystems.aquaculture.ponds`, `protectedStructures` and `landEnterprises.enrollments`, none of which are checked or cleared by the sale.
- **Fix**: before mutation, refuse with a named enabling tool while any lease, scheduled rent, pond, protected structure or land-enterprise enrollment is bound to a field on the parcel; otherwise terminate/clear them atomically (mirroring the buyout cleanup) and report the ids on the ticket.

---

## Medium

### F51-05 - Land sale can fail as an opaque invariant violation when a work order or installed machine references the field

- **Where**: `sell_land` removes fields (leases.ts:1267); the dispatcher validates the result (`src/farmbench/runner/dispatcher.ts#invokeToolCore` :1620 `assertStateInvariants`); `src/farmbench/engine/state/invariants.ts#assertWorkOrders` rejects a work order whose field is gone (:928-930), `#assertMachineInstallSeam` rejects an installed machine on a missing field (:1487-1497), and `assertScheduledItems` rejects a contractor booking whose field is gone (`invariants-extra.ts`:768).
- **Evidence**: source chain only (the sale would return `VALIDATION_ERROR` / `INVARIANT_VIOLATION`, not a named precondition).
- **Fix**: pre-check those references in `sell_land` and return a named code with `enablingTool` (`cancel_work_order`, `configure_machine`, ...), or migrate/clear them in the same mutation.

### F51-06 - Structure sale credits a phantom basis, driving the structures account negative

- **Where**: `src/farmbench/tools/registry/structures.ts#structuresToolEntries` :257-297 - `bookValueCents = grossCents`, then credits `structures` by that amount.
- **Probe (seed 1)**: opening `structures` ledger balance 0. After the barn sale: **`structures = -2,500,000`**, `losses = 90,000`, cash 12,410,000. No gain is recognized.
- **Fix**: credit the asset's recorded carrying basis; when none exists, book the proceeds as income instead of crediting a zero-balance asset account.

### F51-07 - A loss on a land sale is dropped and the basis stays on the books

- **Where**: `src/farmbench/engine/parcel-transfers.ts#parcelCapitalGainCents` (:91-102) floors at zero; `sell_land` credits `land` only `min(costBasis, salePrice)` (leases.ts:1172, :1227-1231) and posts no loss.
- **Probe (seed 1)**: basis 6,426,000, forced quote 3,000,000, gain 0, closing 60,000, net 2,940,000. After the parcel was gone, the **`land` account still held 3,426,000**.
- **Fix**: keep the tax floor as a separate helper, but credit the full basis and debit `losses`; publish signed gain/loss on the ticket.

### F51-08 - A fish pond's structure can be sold while the pond stays live

- **Where**: `src/farmbench/engine/animal-enterprises.ts#buildFishPond` appends a `POND-*` entry to `state.structures` (:1182-1192). `src/farmbench/tools/registry/structures.ts#structureInUse` has no pond case; the pond invariant (`invariants-extra.ts`:222-256) never ties a pond to a structure.
- **Evidence**: source chain (the sale would commit and leave `extendedSystems.aquaculture.ponds` pointing at a field with no pond capital).
- **Fix**: block the sale with `enablingTool` for the pond exit, or remove the pond atomically when its structure is sold.

### F51-09 - Fixed-structure rebuild always fails the owner-hours invariant without a contractor

- **Where**: `structures.ts#structuresToolEntries` :560-583 adds `spec.ownerHours` (barn 40, shed 32) to `wellbeing.workedHoursToday`, capped at 24 by the wellbeing invariant.
- **Probe (seed 1)**: after selling the barn, `build_structure {structureKind:'barn', sqFt:2000}` returned `VALIDATION_ERROR` / `INVARIANT_VIOLATION` - "wellbeing.workedHoursToday must be finite in 0..24".
- **Fix**: queue owner hours across days or cap with a named result code; charge real contractor labour when `contractorId` is supplied.

### F51-10 - The sales observation slice is pruned to nothing at opening and after buying land

- **Where**: `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (:82-92), `#SALES_SLICE_CHAR_BUDGET` = 900 (:48), `#SALES_SLICE_PRUNE_ORDER` (:51-69).
- **Probe (seed 1)**: `buildObservation(state).sales === undefined` at opening (6 structures, 4 lots) and again after `buy_land`. `buildSalesObservationSlices` returns `undefined` because every slice, including `assetSales`, is deleted to fit the budget.
- **Fix**: reserve a floor for `assetSales`/`saleableLots`, or budget per slice; never prune the whole sales view to empty while saleable state exists.

---

## Low

### F51-11 - `sell_land` is undiscoverable from the text prompt; the structure lever promises land

- **Where**: `src/farmbench/providers/prompt.ts#visibleToolNames` (:321-371, cap 200 at :217); `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` (`sell_structure` label "Sell owned land or a fixed asset..." with `tool: 'sell_structure'`, :348-352).
- **Probe (seed 1)**: prompt tool slice had 200 names; `sell_land` absent, `get_profit_levers` absent, `get_structure_status` absent; `sell_structure` at 28, `buy_land` at 21. Opening opportunities showed `sell_cull` but not `sell_structure`; after `buy_land` they showed `sell_structure` first.
- **Fix**: add `sell_land` (and the lever list) to the prompt priority set or add a `sell_land` lever; correct the `sell_structure` label.

### F51-12 - `get_profit_levers` rejects its documented `focus` argument

- **Where**: `src/farmbench/tools/registry/profit-levers.ts` reads `focus` (:30) but no schema key declares it.
- **Probe (seed 1)**: `get_profit_levers {focus:'sell_structure'}` -> `VALIDATION_ERROR ... must NOT have additional properties`.
- **Fix**: declare `focus` in the tool schema (or remove the handler branch and the doc claim).

### F51-13 - `get_structure_status` points every structure at `repair_structure`, even at full condition

- **Where**: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `get_structure_status` (:475-503) - `enablingTool: 'repair_structure'` unconditionally.
- **Probe (seed 1)**: after the barn sale, all five rows carried `enablingTool: 'repair_structure'`; none named `sell_structure`.
- **Fix**: derive the hint from condition/in-use state: `sell_structure` for an idle structure, `repair_structure` for a damaged one.

### F51-14 - Opening structures persist a non-integer `fullResaleValueCents`

- **Where**: `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` (:540-552) stores the unrounded `basis`.
- **Probe (seed 1)**: barn `fullResaleValueCents = 3571428.5714285714`, machine shed 2857142.8571428573, grain bin 1142857.142857143, water system 714285.7142857143, fence 666666.6666666666.
- **Fix**: round the stamped basis once (`Math.round`) so money stays whole cents.

### F51-15 - Observation parcel quote omits revaluation and the crop block

- **Where**: `src/farmbench/engine/observe-views.ts` parcel slice (:1856-1879) uses `parcelSaleQuoteCents`/`parcelSaleNetCashCents` with no `revaluedLandQuoteCents` and no block state; `sell_land` applies revaluation (:1137-1142) and can refuse on `CROP_STAND_BLOCKS_SALE` (:1096-1116).
- **Evidence**: source; in year 0 the quotes match, after year 0 the observation is 3%/year low, and the block is never shown.
- **Fix**: reuse the settlement quote helper and attach `blockedByCropStand`/`blockingCode`/`enablingTool`.

### F51-16 - Sale descriptions and the caller-price contract disagree with behavior

- **Where**: `sell_land` description says "Blocked only while a live growing annual crop occupies the parcel" (leases.ts:1049) though it also blocks lien and non-owned parcels; `priceCents` (structure) and `salePriceCents`/`costBasisCents` (land) are accepted and echoed rather than rejected, while the audit prompt requires rejection.
- **Probe (seed 1)**: `priceCents` -> `ignoredArgs:['priceCents']`; land `salePriceCents`/`costBasisCents` -> `ignoredArgs:[...]`.
- **Fix**: make the description exact, and choose one contract - reject price keys or document the echo policy in the prompt.

---

## Coverage gap (recorded, not a defect)

No committed 365-day artifact exercises `sell_structure`: `SALES_MECHANIC_SCENARIOS` has only `structure_land_sale` (which calls `sell_land`), and `src/farmbench/runner` contains no `sell_structure` call. The structure leg's long-horizon evidence is therefore probe-only until a scenario is added (see F51-01).
