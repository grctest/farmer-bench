# Findings and fixes (`cherry`)

Ranked Critical, High, Medium, Low. Every finding carries an exact file and symbol fix with paired positive and negative regressions.

## F-CH-01 — High

Finding: Frost and winter-injury gap: no `cherry` entry in the frost table and no injury state in the block module.

File and symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` has no `cherry` key; `src/farmbench/engine/perennial-blocks.ts` has no injury field; `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` reads only `cropStand` and has no block caller.

Fix: Add a calibrated hardiness entry with a live injury state and a block-level gate caller, or document deliberate immunity with a caller that reads the table.

Positive regression: expose a block to frost after the fix; verify persisted injury, alert, and factor effect with one ledger posting.

Negative regression: expose before the fix; verify no damage is claimed and the gap stays reported.

## F-CH-02 — High

Finding: Disease carry-over gap: no disease state and no `cherry` rotation host group.

File and symbol: `src/farmbench/engine/perennial-blocks.ts` has no disease field; `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` has no `cherry` key; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` never consumes cherry.

Fix: Add a block disease state with a calibrated host-group entry, or document deliberate exclusion.

Positive regression: move disease between blocks after the fix; verify pressure, factor effect, and observation.

Negative regression: attempt spread before the fix; verify no spread is claimed.

## F-CH-03 — High

Finding: Skipped harvest leaves no penalty: a bearing year with no harvest records no lot, no yield history entry, and no factor consequence.

File and symbol: `src/farmbench/engine/perennial-blocks.ts#harvestBlock` and `#recordBlockYield` create history only on harvest; `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` reads only recorded history.

Fix: Record an explicit unharvested-year marker that the biennial and age logic consumes, or document the no-penalty design with a caller-side reason.

Positive regression: skip harvest after the fix; verify the marker, next-year factor effect, and alert.

Negative regression: skip harvest before the fix; verify the block persists as an asset with the missing-penalty gap reported.

## F-CH-04 — High

Finding: Buyer refusal, cold-chain, and disposal gap: only lien and invalid-sale guards exist; low-grade lots have no refusal or disposal path and fruit has no cold chain.

File and symbol: `src/farmbench/engine/perennial-blocks.ts#lienSaleGuard` and `#sellPerennialFruitLot` settle at book value; no disposal tool or cold-chain seam exists for `FRUIT-<fieldId>-<year>` lots.

Fix: Add a quality-refusal gate at every outlet plus a paid disposal path, and either add a cooler seam or document ambient fruit handling.

Positive regression: present a low-grade lot after the fix; verify refusal or discount and paid disposal with one posting.

Negative regression: present before the fix; verify book-value settlement is disclosed as the gap with no mint.

## F-CH-05 — Medium

Finding: Advisory yield inflation risk if advisory observations were ever consumed as production.

File and symbol: `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` separates advisory records from the biennial mean; `record_block_yield` forces advisory true.

Fix: Keep the advisory exclusion with a regression that attempts inflation through `record_block_yield`.

Positive regression: record advisory yield; verify the biennial mean is unchanged and no lot is created.

Negative regression: attempt a real harvest record twice; verify the second record collides with no double lot.

## F-CH-06 — Low

Finding: Salvage-claim drift risk at removal if resale basis were confused with undepreciated establishment cost.

File and symbol: `src/farmbench/engine/perennial-blocks.ts#removeBlock` releases at resale basis; `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` carries wear.

Fix: Keep the resale-basis release with a removal-retry regression.

Positive regression: remove a block; verify one salvage release and preserved history.

Negative regression: retry removal; verify no second release and no NAV compounding.

## Verified as current (not findings)

Perennial identity in `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` with `cherry` absent from `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId`, `#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`, `#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`, `#perennialBlockFactor`, `#perennialQualityFactorForField`, `#recordBlockYield`, `#harvestBlock`, `#sellPerennialFruitLot`, `#removeBlock`, `#lienSaleGuard`, `#perennialBlockView`, `#perennialBlockAlerts`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`.
