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

## Enhancement pass

Re-verified source-first against the current tree. No runtime probe was run; the fixed setup above is kept for any future probe.

**Re-verified claims**

- `build_root_storage` registration and handler: `operations.ts:496-504` (operations domain, order 59.7), quote/cash at `:519-531`, owner hours at `:532-547`, duplicate id at `:548-555`, `StructureState` creation at `:556-563` (source-verified).
- `nextRootStructureId`: `storage-logistics.ts:194-208` emits only `ROOT-STORAGE-n` (source-verified).
- Weight/occupancy: `rootQuantityCwt` `storage-logistics.ts:142-146`, `rootOccupancyCwt` `:253-269`, `rootStructureConditionFactor` `:216-219` (source-verified).
- Root decay: `crop-quality.ts:1330-1332` (elapsed-day clock), `:1414-1418` (storability), `:1419-1442` (potato cellar multiplier and rot share), `:1443-1457` (clamp + condition), `:1458-1467` (ventilation, clamped 0.01-0.6) (source-verified).
- Cure-band penalty: `crop-quality.ts:1146-1181`, warm term `:1169` (`(temp - 10) * 0.12`) (source-verified).
- Failed-asset gap: `infrastructure-assets.ts:1172-1194` recognises `grain_bin`, `silo`, `flower_cooler` only (source-verified).
- Night callers: `agronomy.ts:2137-2153` (decay then frost exposure) (source-verified).
- Single root-decay writer: `market-system.ts:495-507` skips root weight units (source-verified).

**Not re-verifiable from source**

- Whether the storage ledger debit matches root shrink (not traced).
- Invariant conservation of root weight and the double-sale guard line by line.
- Any economic outcome.

**Queries used in this pass (read/grep only, no lat CLI)**

- `grep potatoCellarRotSharePct|rootCellarConditionMultiplier|curingDays` over `src/farmbench/engine` (`*.ts`).
- `grep failedStorageSpoilageFactor|FAILED_BIN_SPOILAGE_STEP` over `infrastructure-assets.ts`.
- `read operations.ts:485-564`; `read storage-logistics.ts:125-274`; `read crop-quality.ts:1140-1229, 1320-1479`; `read infrastructure-assets.ts:1160-1219`; `read agronomy.ts:2125-2169`; `read market-system.ts:490-519`; `read storage.ts:435-524`.

**Evidence-class summary**

- source-verified: RC-01, RC-03, RC-04, RC-05.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.

**Disposition summary:** confirmed 2 (RC-01, RC-05); corrected 2 (RC-03 scope, RC-04 premise); invalidated 0; new 0.
