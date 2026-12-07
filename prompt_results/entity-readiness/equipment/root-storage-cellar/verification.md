# Verification: Ventilated root cellar / root store

## Fixed evidence setup

- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no probe authorized; no tests, check chain, provider or lat CLI).

## Verified in source

- Build path `build_root_storage` in operations domain prices from the calibrated band,
  checks cash, owner hours and duplicate ids (`operations.ts:496-555`).
- Root id generator emits `ROOT-STORAGE-n` only (`storage-logistics.ts:193-208`).
- Root weight conversions and occupancy (`storage-logistics.ts:137-269`).
- Root store funding posts `structures`/`cash` once (`storage-logistics.ts#fundRootStore`,
  228-250).
- Root move capacity refusal and unit isolation (`storage.ts:439-511`).
- Night decay `advanceStoredCropQuality` is called from `agronomy.ts:2139` and applies
  storability, cellar, clamp, structure-condition and ventilation multipliers
  (`crop-quality.ts:1218-1567`).
- Frost exposure at Night (`agronomy.ts:2145-2153`).
- Structure resale/auction helpers have live handler callers (`machinery.ts:488,1822`).

## Not verified / not re-probed

- Whether agronomy posts the matching `storage` ledger debit for root shrink (the market
  comment asserts a single writer; the posting was not traced).
- `assertStateInvariants` root-weight conservation and double-sale guard line by line.
- Full flood/storm event wiring to a root cellar.
- Any 365-day economic outcome.

## Queries used

`rg` over `src`: `advanceStoredCropQuality|grainGradeAfterStorageDays|resaleValueAtCondition|auctionRealisedGrossCents`; `build_root_storage|store_root_crop|manage_storage|dry_batch|build_structure|repair_structure|lay_up_machine|configure_root_store`; `barnCapacityLossHead|HOUSING_SQ_FT_PER_HEAD|SHED_SQ_FT_PER_IMPLEMENT|layUpCoverActive|laidUp`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
