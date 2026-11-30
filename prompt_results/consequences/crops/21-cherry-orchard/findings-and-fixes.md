# Findings and fixes (cherry)

## Open findings

### F-CH-01 — Medium: winter-injury exposure has no reachable writer

Finding: `cherry` now owns a hardiness entry (-2 C, provisional), the block owns a
persisted `frostInjuryPct` stamp consumed by the factor with a paid prune recovery
and a frost alert, but no public tool or Night/scheduler caller writes the stamp,
and `frostHarvestGateForField` reads only annual `cropStand`, so a pure block field
is always ungated. Exposure is consequence-free at runtime reachability level.

Exact file/symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`
(cherry entry present); `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury`
(no caller outside its module); `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`
(`cropStand`-only read); `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor`
frost-drag term and `#pruneBlock` recovery patch (implemented but untriggered).

Caller chain: none — searched tools, scheduler, and Night paths contain no writer.
Persisted before/after: no change on exposure. Ledger/NAV effect: none.

Fix: add a block-level frost gate caller that reads `FROST_CROP_HARDINESS_C` for the
block crop id and writes `recordBlockWinterInjury` from weather/Night, or document
deliberate immunity with a caller that reads the table. Keep the prune recovery.

Positive regression: expose a block below -2 C after the fix; verify injury stamp,
factor drag, frost alert naming `prune_perennial_block`, and single prune recovery
posting clearing the stamp.

Negative regression: keep a block above hardiness; verify no stamp, no alert, no
ledger movement, factor unchanged.

### F-CH-02 — Medium: no block-level disease state; only the successor map entry exists

Finding: cherry now maps to the `orchard_replant` host group, so successor annual
crops price replant pressure, but `perennial-blocks.ts` carries no disease or stand
field and no block-to-block or block-to-factor disease coupling exists. Moving work
from a diseased block to a healthy one changes nothing on the blocks.

Exact file/symbol: `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`
(cherry entry present); `src/farmbench/engine/perennial-blocks.ts` (absent
disease/stand seam); `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`
(no block caller).

Fix: add a persisted block health field consumed by `perennialBlockFactor` with a
priced removal/replant exit, or document deliberate exclusion with a caller-side reason.

Positive regression: carry disease into a successor after the fix; verify pressure,
factor effect, and an enabling-tool alert.

Negative regression: clean succession today; verify host-group pressure prices only
the annual successor and block factors stay unchanged.

### F-CH-03 — Low: no cold-chain or holding-time seam for harvested fruit

Finding: fruit lots carry quantity, grade, and value but no cooler or time fields;
`sellPerennialFruitLot` settles at book value regardless of holding delay. Held fruit
never loses value. The engine comment documents instant sale as the design, shared
with flower bunch lots that do gate through cooler codes.

Exact file/symbol: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`
(book-value settlement, no cooler read); `InventoryLotState` provisional extension
(no time/temperature fields).

Fix: add a persisted holding-time/cooler seam consumed at sale (downgrade or
spoilage write-down with an enabling alert), or keep instant sale as the documented
and disclosed design.

Positive regression: hold a lot warm past the threshold after the fix; verify
downgrade posts once with an alert beforehand.

Negative regression: prompt sale today; verify full book value with one posting.

## Resolved since prior audit

Prior F-CH-01 (frost table and injury state absent): substantially resolved. The
`cherry` hardiness entry, provisional disclosure, `frostInjuryPct` stamp, factor
drag, frost alert, and prune recovery now exist. Residual reachability gap remains
as new F-CH-01 above.

Prior F-CH-02 (no cherry host group): narrowed. The `orchard_replant` entry now
exists. Residual block-state gap remains as new F-CH-02 above.

Prior F-CH-03 (skipped harvest leaves no marker): resolved by
`src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` with harvest-time
backfill, biennial exclusion, and the `perennial:harvest:<fieldId>` alert.

Prior F-CH-04 (no refusal or disposal path): resolved by
`src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`,
`#FRUIT_QUALITY_REFUSAL_CODE`, `#disposePerennialFruitLot`, and
`#FRUIT_DISPOSAL_COST_CENTS` alongside lien and invalid-sale guards. Only the
cold-chain portion stays open as new F-CH-03.

Prior F-CH-05 (advisory inflation risk): verified contained.
`src/farmbench/engine/perennial-blocks.ts#recordBlockYield` excludes advisory and
skipped entries from the biennial mean and never consumes the real harvest slot;
`record_block_yield` forces advisory true with a 0-1 range guard.

Prior F-CH-06 (salvage basis risk): verified contained.
`src/farmbench/engine/perennial-blocks.ts#removeBlock` salvages the worn structure
resale only (`salvageBasis: structure-resale`); `blockStructureId` is now exported.

## Verified as current (not findings)

Perennial identity: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`
cherry row with `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId`, absent
from `src/farmbench/catalog/schemas.ts#CROP_IDS`. Establishment, valuation, and
structure: `#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`.
Care: `#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`,
`src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`,
`#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`,
`#PERENNIAL_OWNER_HOURS`. Yield and harvest: `#perennialBlockFactor`,
`#perennialQualityFactorForField`, `#recordBlockYield`, `#harvestBlock`,
`#fastBearingProvisionalHaircutPct` (defined; cherry lots carry zero haircut).
Sale and removal: `#sellPerennialFruitLot`, `#lienSaleGuard`,
`#disposePerennialFruitLot`, `#removeBlock`. Settlement:
`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`,
`src/farmbench/engine/ledger.ts#postLedgerEntry`,
`src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
Observation: `#perennialBlockView`, `#perennialBlockAlerts`,
`get_perennial_status`, `get_perennial_profiles`,
`src/farmbench/engine/observe.ts#buildObservation`.
