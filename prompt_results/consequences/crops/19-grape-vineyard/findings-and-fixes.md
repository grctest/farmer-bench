# Findings and fixes (grape vineyard block)

Ranked Critical, High, Medium, Low. Every finding carries an exact file/symbol fix with paired positive and negative regressions.

## F-GR-01 — Medium

Finding: Frost/winter exposure has entries and injury machinery but no live exposure caller: `recordBlockWinterInjury` is never called, and `frostHarvestGateForField` reads only annual `cropStand`, so a pure vineyard field can never be gated or stamped.

File and symbol: `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury` (zero live callers); `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` (`cropStand`-only); table entry at `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` (`grape: −2`, provisional in `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`).

Fix: Add a weather/Night caller that stamps `recordBlockWinterInjury` from forecast/observed cold against the hardiness entry, plus a block-aware frost gate caller — or document deliberate immunity with a caller that reads the table.

Positive regression: Frost-expose a block after the fix; verify the persisted injury stamp, the factor drag (up to ×0.5), the alert, and clearance by one paid prune with one posting.

Negative regression: Expose before the fix; verify no injury is claimed and the gap stays reported with the provisional disclosure.

## F-GR-02 — Medium

Finding: Disease carry-over has a named host group but no block-level state or verified successor consumer: no disease field exists in the block module, and no caller prices `orchard_replant` succession for block followers.

File and symbol: `src/farmbench/engine/perennial-blocks.ts` (no disease field); `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`grape: orchard_replant`); `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` (no verified block-successor caller).

Fix: Add a block disease state with a calibrated host-group consumer, or document the deliberate exclusion with a caller-side reason.

Positive regression: Move disease between blocks after the fix; verify persisted pressure, factor effect, observation, and one posting.

Negative regression: Attempt spread before the fix; verify no spread is claimed and the gap stays reported.

## F-GR-03 — Low

Finding: No cold-chain seam for harvested fruit lots by documented design: fruit settles as an instant sale at recorded book value, so warm/long holding neither decays nor discounts the lot.

File and symbol: `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` (no cooler read; instant-sale comment); no `flowerQuality`/cooler field on fruit lots.

Fix: Either add a holding-time/condition seam to fruit lots or keep the documented instant-sale design and carry this disclosure; no code change required if the design stands.

Positive regression: Hold a lot warm/long; verify settlement still equals recorded book value with the design disclosure attached.

Negative regression: Present a decayed lot; verify no party can claim cooler-grade loss or gain beyond the recorded grade.

## Resolved since prior audit

- Prior F-GR-01, part 1 (frost table entry): RESOLVED. `grape: −2` now lives in `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C` with provisional disclosure. Part 2 (injury state + factor + recovery): RESOLVED. `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury`, factor consumption (up to ×0.5), and prune-clears-injury in `#pruneBlock` are implemented with live factor/recovery callers. Only the exposure-stamping caller is still missing (new F-GR-01, narrowed to Medium).
- Prior F-GR-02, part 1 (host group): RESOLVED. `grape: orchard_replant` now exists in `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`. Block state and consumer still missing (new F-GR-02, Medium).
- Prior F-GR-03 (skipped harvest marker): RESOLVED. `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` plus private `#backfillSkippedYears` at harvest record explicit unharvested-year markers; skipped years are excluded from the biennial mean and slot by construction.
- Prior F-GR-04 (refusal/disposal/cold-chain gap): RESOLVED except the documented cold-chain exclusion. `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES` (`sample`), `#FRUIT_QUALITY_REFUSAL_CODE`, and `#disposePerennialFruitLot` (`#FRUIT_DISPOSAL_COST_CENTS` = 2,500) are implemented; donation, processing, and forced-sale outlets internally route refused lots through the same paid disposal (new F-GR-03, Low, documented design).
- Prior F-GR-05 (advisory inflation risk): RESOLVED and verified. `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` separates advisory records from the biennial mean and from the real harvest slot.
- Prior F-GR-06 (salvage drift): RESOLVED and verified. `src/farmbench/engine/perennial-blocks.ts#removeBlock` releases `salvageBasis: structure-resale` from the written-down `resaleValueCents`.
- Training-factor consumption (prompt §6): VERIFIED as live. `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS` (pergola 1.15/1.18, spur_pruned 0.96/0.92) consumed at establishment (`#perennialBlockValueCents`) and harvest (`#harvestBlock`).

## Verified as current (not findings)

Perennial identity `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`: 700 chill h, dormancy 345–60, thin 110–170, bearing 3, biennial 0.07, target 70) with `grape` absent from `src/farmbench/catalog/schemas.ts#CROP_IDS`; `#isPerennialCropId`, `#establishBlock`, `#perennialBlockValueCents`, `#blockStructureId`, `#pruneBlock`, `#thinFruit`, `#applyBlockWork`, `#inWindow`, `#perennialBlockFactor` (0.6–1.2 clamp), `#perennialQualityFactorForField`, `#recordBlockYield`, `#harvestBlock` (`NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT`), `#sellPerennialFruitLot`, `#removeBlock`, `#lienSaleGuard` (via `src/farmbench/engine/lender.ts`), `#perennialBlockView`, `#perennialBlockAlerts`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`, `#perennialCapacityGate`, `#chargePerennialHours`, `#careWindowData`, `#PERENNIAL_OWNER_HOURS` (4/2/2/3/2); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`.
