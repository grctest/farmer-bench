# Stage 2 - Structure sale

- **Status: works at the call boundary, broken economics.** `sell_structure` is exposed, reachable, settles condition-scaled resale into cash, blocks in-use/liened assets explicitly - and pairs with `build_structure` into an unbounded mint.
- Evidence: **source** + **probe** (`--seed 1`).

## Symbols and paths

- `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (`sell_structure` order 46.6 at :191, `build_structure` order 46.7 at :358), `#structureInUse` (:51-173), `#structureSaleGrossCents` (:176-183), `#IGNORED_STRUCTURE_PRICE_ARGS` (:28-37), `#IGNORED_STRUCTURE_TRANSPORT_ARGS` (:40-43).
- `src/farmbench/engine/machinery.ts#structureResaleValueAtCondition` (:527-532), `#auctionSettlement` (:2106-2125), `#AUCTION_COMMISSION_RATE` = 0.03 (:1820), `#AUCTION_TRANSPORT_CENTS` = 15,000 (:1823).
- `src/farmbench/engine/scenario.ts#STRUCTURES` (:113-162) - the opening six structures.
- Registry: `src/farmbench/tools/registry.ts` spreads `structuresToolEntries` (:143); dispatcher context carries the catalog (`src/farmbench/runner/dispatcher.ts#invokeToolCore` :1537-1554).

## What works (probe)

- Reachable in morning through `invokeBatch`/`invokeTool`: `sell_structure {structureId:'barn'}` returned `OK`.
- Engine quote and settlement: `grossCents 2,500,000`, `commissionCents 75,000`, `transportCents 15,000`, `proceedsCents 2,410,000`, `bookValueCents 2,500,000`, `gainCents 0`, `lossCents 90,000`. Cash rose 10,000,000 -> 12,410,000 and the structure was removed.
- NAV lands: holding NAV 22,511,000 -> 22,421,000, exactly the 90,000 fee loss. The structures bucket fell 3,571,429 and `environmentalQuality` rose 1,071,429, netting the 2,500,000 resale basis. This is not cosmetic.
- Block is explicit: `sell_structure {structureId:'fuel_tank'}` returned `PRECONDITION_FAILED` with `reason: 'structure is holding inventory'` and `enablingTool: 'manage_storage'`. Other blocks name `move_herd`, `draw_machine_from_layup`, `remove_perennial_block`, `decommission_processing_line`, `decommission_postharvest_line`, `retire_enterprise` (:51-173); a pledge returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` (:230-244).
- Dry run works: `sell_structure {structureId:'machine_shed', dry_run:true}` returned `OK` with `previewDigest`, `stateChanged:true`, `previewChanges:['finance','ledger','structures']` and left the shed in place.
- Caller price is not paid: `priceCents` is echoed in `ignoredArgs` (probe). The main price spellings (`salePriceCents`, `marketValueCents`, `transportCents`) are rejected at the schema boundary (`VALIDATION_ERROR ... additional properties`).

## What is broken

1. **Critical - build/sell mints money.** Build specs price the asset below its sale basis: barn cost 2,000,000 / full resale 2,500,000, machine shed 1,600,000 / 2,000,000 (`infrastructure-assets.ts#STRUCTURE_BUILD_SPECS` :347-366); grain bin cost 475,000 per 1,000 bu / full resale 800,000 per 1,000 bu (`infrastructure-service.ts#infrastructureRegistrationCostCents` :69-78 vs structures.ts :474-476). Probe with a hired `W-1` as `contractorId` (owner hours 0): sell barn (+2,410,000) -> build (-2,000,000) -> sell (+2,410,000) -> build -> sell, repeating +410,000 every two calls. The grain-bin probe was larger: sell opening bin (+761,000), build 21,000 bu (-9,975,000), sell (+16,281,000) = cash 10,000,000 -> 17,067,000 in three calls.
2. **The linked infrastructure asset is never disposed.** `buildGrainBinStructure` creates a `grain_bin` infrastructure asset and stamps `structure.infrastructureAssetId` (`infrastructure-assets.ts` :844-906). `sell_structure` removes the structure but never reads that field or the asset. Probe: the next build returned `HARNESS_ERROR: duplicate infrastructure asset grain-bin-hopper`. There is no tool to retire an infrastructure asset (`infrastructureToolEntries` registers register/inspect/repair/get only).
3. **The sale credits a phantom carrying basis.** `bookValueCents = gross` (structures.ts :257), and the opening ledger has `structures = 0` (opening balance posts only cash/inventory/equity). Probe after the barn sale: `structures = -2,500,000`, `losses = 90,000`. The asset account goes negative, and no gain is ever recognized even though cash arrives.
4. **A legal sale can leave the pond it backs alive.** Fish ponds append a `POND-*` structure (`animal-enterprises.ts` :1182-1192), but `structureInUse` has no pond case and the pond invariant does not tie a pond to its structure (`invariants-extra.ts` :222-256). Selling that structure decapitalizes a producing pond.
5. **Fixed-structure rebuild is refused by an invariant.** `build_structure` adds `spec.ownerHours` (barn 40, shed 32) to `wellbeing.workedHoursToday` (structures.ts :560-583), which the invariant caps at 24. Probe: `VALIDATION_ERROR` / `INVARIANT_VIOLATION` - "wellbeing.workedHoursToday must be finite in 0..24". The only escape is a `contractorId`, and the handler charges no contractor wage.

## Fix

- Give build and sale one valuation authority: set `fullResaleValueCents` from the recorded cost basis (or lower), not above it, for every spec in `STRUCTURE_BUILD_SPECS`, `FLOWER_COOLER_BUILD_SPEC` and the grain-bin proration. Add a structure-flip bot to `src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS` so V6 covers it.
- On sale, remove or retire `structure.infrastructureAssetId` atomically (or refuse the sale while a linked asset exists and name the retirement tool); add a published infrastructure-disposal tool so the sub-bucket can be realized.
- Credit the asset's carrying basis, not the gross quote; when no basis is recorded on the ledger, book the proceeds as income rather than driving the asset account negative.
- Add pond/other structure-backed seams to `structureInUse` (or clear them atomically).
- Let owner hours queue or cap with a named result code; charge contractor labour when `contractorId` is used.
