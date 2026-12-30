# Verification — cherry orchard block

Source-derived verification at commit `412ab859d65ce51726a7d079937577f6f7ede4d6` (2026-12-28). No runtime probe was authorized or executed. No tests, lint, typecheck, `lat check`, full checks or providers were run, in accordance with the audit contract.

## Authorized probe evidence

- **None.** No fixed-seed public-dispatcher probe was authorized, so no call transcript, state hash, seed-2/seed-3 run, or 730-day live replay exists.
- All "will" statements in this report are statically derived from the live call graph; helper-only symbols are named as such.

## Source anchor checks (all source-verified)

| Symbol | File | Line | Live caller / usage |
|---|---|---|---|
| `PERENNIAL_PROFILES` (incl. `cherry`, 1000 chill, 355–65, 105–165, bearing 5, biennial 0.1, target 68, 2,000,000/26,000/28,000, 10,000 lb @ 90¢) | `src/farmbench/engine/perennial-blocks.ts` | 112, 161 | engine profile map; `get_perennial_profiles`, `perennialBlockView`, factor, care |
| `CROP_IDS` (no `cherry`) | `src/farmbench/catalog/schemas.ts` | 44 | `isCatalogCropId`; `plant_field` `UNKNOWN_CROP` |
| `isPerennialCropId`, `isTrainingSystem` | `perennial-blocks.ts` | 263, 268 | registry and engine guards |
| `TRAINING_SYSTEMS`, `TRAINING_SYSTEM_FACTORS` | `perennial-blocks.ts` | 233, 241 | establish cost, harvest yield factor |
| `MAX_BLOCK_YIELD_HISTORY` | `perennial-blocks.ts` | 260 | `recordBlockYield` slice |
| `PERENNIAL_RUN_HORIZON_YEARS` | `perennial-blocks.ts` | 109 | view/status horizon (1 year) |
| `blockStructureId`, `perennialBlockValueCents` | `perennial-blocks.ts` | 273, 278 | establish, removal preview, payback |
| `FRUIT_REFUSED_GRADES` (`['sample']`), `FRUIT_DISPOSAL_COST_CENTS` (2,500) | `perennial-blocks.ts` | 294, 336 | sale refusal, outlet disposal |
| `FRUIT_INSTANT_SALE_BASIS`, `isFruitInstantSaleBasis` | `perennial-blocks.ts` | 307, 322 | harvest stamp, sale relabel guard |
| `inWindow`, `careSeasonStartYear`, `lastPruneSeasonStartYear` | `perennial-blocks.ts` | 354, 365, 376 | prune/thin windows, wrap-season identity |
| `establishBlock` | `perennial-blocks.ts` | 397 | `establish_perennial_block` handler |
| `pruneBlock`, `thinFruit`, `applyBlockWork` | `perennial-blocks.ts` | 511, 565, 611 | care handlers and ledger |
| `recordBlockYield` | `perennial-blocks.ts` | 647 | `harvestBlock` + advisory tool |
| `recordBlockWinterInjury`, `blockWinterInjuryPctForCold`, `winterInjuryStampedField` | `perennial-blocks.ts` | 695, 732, 759 | live via `createAgronomySystem` (`agronomy.ts:1402`) |
| `blockStandHealth01`, `recordBlockDiseasePressure` (no caller), `orchardReplantSuccessorPressure` | `perennial-blocks.ts` | 779, 789, 818 | factor, successor at `establishBlock` |
| `recordBlockSkippedYear` (no production caller), `boundedYieldHistory`, `backfillSkippedYears` | `perennial-blocks.ts` | 853, 905, 931 | backfill only in `harvestBlock` (F1) |
| `harvestBlock` | `perennial-blocks.ts` | 961 | `harvest_perennial_block` handler |
| `sellPerennialFruitLot` | `perennial-blocks.ts` | 1124 | `sell_perennial_fruit` handler |
| `disposePerennialFruitLot` | `perennial-blocks.ts` | 1256 | outlet refusal helpers |
| `removeBlock` | `perennial-blocks.ts` | 1324 | `remove_perennial_block` handler |
| `perennialBlockFactor` | `perennial-blocks.ts` | 1465 | harvest, agronomy (annual path), `perennialQualityFactorForField` |
| `perennialBlockView` | `perennial-blocks.ts` | 1523 | `get_field_status`, `observe-alerts` |
| `perennialBlockRemovalPreview`, `perennialQualityFactorForField`, `perennialBlockAlerts` | `perennial-blocks.ts` | 1791, 1835, 1872 | status/observation/remove preview |
| `perennialBlockToolEntries` | `src/farmbench/tools/registry/perennial-blocks.ts` | 138 | nine tools |
| `PERENNIAL_OWNER_HOURS`, `perennialCapacityGate`, `chargePerennialHours`, `careWindowData` | registry/perennial-blocks.ts | 33, 44, 69, 112 | owner-hour cap + window disclosure |
| `get_perennial_profiles`, `get_perennial_status` | registry/perennial-blocks.ts | 582, 639 | read-only; `noMonetizationPath` in profiles only |
| `TOOL_REGISTRY` inclusion | `src/farmbench/tools/registry.ts` | 90, 160 | `...perennialBlockToolEntries` |
| `availableToolsForState` | `registry.ts` | 1092 | no perennial-specific gate; all admitted |
| `postLedgerEntry`, `accountBalanceCents` | `src/farmbench/engine/ledger.ts` | 150, 418 | all postings |
| `computeNav`, `forcedLiquidationNav`, `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` | `src/farmbench/engine/scoring.ts` | 1141, 1358, 1163 | NAV/forced NAV |
| `structureNavBasisCents`, `structureWriteDownCents`, `refusedLotNavHaircutCents` | `scoring.ts` | 458, 466, 803 | structure and refused-lot NAV |
| `consumeInventoryQuantity` | `src/farmbench/engine/storage-logistics.ts` | 1036 | sale/disposal lot removal |
| `lienSaleGuard` | `src/farmbench/engine/lender.ts` | 912 | sale/removal lien gates |
| `FROST_CROP_HARDINESS_C` (`cherry: -2`), `frostHardinessForRunDay`, `DORMANT_WOOD_HARDINESS_C` (-15), `FROST_BLOOM_HARDINESS_CROP_IDS` | `src/farmbench/engine/weather.ts` | 56, 134, 116, 119 | frost injury/gate |
| `FROST_HARDINESS_PROVISIONAL_CROP_IDS` includes `cherry` | `src/farmbench/engine/water-rights.ts` | 1280 | provisional disclosure |
| `frostHarvestGateForField` | `src/farmbench/engine/water-operations.ts` | 863 | `harvest_perennial_block` gate |
| `ROTATION_PATHOGEN_HOST_GROUPS.cherry = 'orchard_replant'`, `rotationPathogenPressure`, `perennialBlockHealthFactor` | `src/farmbench/engine/crop-quality.ts` | 1743, 1820, 2775 | successor pressure and stand health |
| `rngPhaseCoordinate`, `uniform` | `src/farmbench/core/rng.ts` | 111, 100 | seeded factor noise |
| `structuresWearNight` | `src/farmbench/engine/finance/structure-wear-night.ts` | 15, 21 | `day % 30` condition −0.5 |
| `buildObservationTail`, `perennialBlockAlerts` fan-in, `buildObservation` | `src/farmbench/engine/observe-views.ts`, `observe.ts` | 7459, 7612, 5509 | alert delivery |
| `FieldObservation.perennialBlock` | `src/farmbench/engine/observe.ts` | 1672 | block projection |
| `perennialPaybackAlerts` | `src/farmbench/engine/observe-alerts.ts` | 1343 | payback/horizon alert |
| `lotGradeHoldQuarantineBlock`, `UNSOUND_LOT_GRADES` | `src/farmbench/engine/food-safety.ts` | 625, 561 | refusal NAV path (F2) |
| outlet refusal dispatch (`disposeRefusedLotForDonation`, `...Processing`, `...ForcedSale`) | `community.ts:231`, `value-added-processing.ts:44`, `market-channels.ts:225` | — | paid disposal routes |
| `registry-work-order-planting.ts` crop rejection | `src/farmbench/tools/registry-work-order-planting.ts` | 731 | `plant_field` non-catalog `UNKNOWN_CROP` |
| `docs` claim for skipped years | `lat.md/crops.md` | 150 | "skipped years persist via `recordBlockSkippedYear`" — contradicting F1 |

## Source-derived static checks

| Check | Result | Evidence |
|---|---|---|
| Cherry profile matches the prompt's facts (label, chill 1000, 355–65, 105–165, bearing 5, biennial 0.1, target 68, 2,000,000 / 26,000 / 28,000, 10,000 lb @ 90¢) | PASS | `PERENNIAL_PROFILES.cherry` lines 161–175 |
| `cherry` absent from `CROP_IDS`; `isPerennialCropId('cherry')` true | PASS | `schemas.ts:44-68`; `perennial-blocks.ts:263` |
| Bearing gate rejects any cherry harvest in 365 or 730 days (`age < 5`) | PASS | `harvestBlock:981-984`; `PERENNIAL_RUN_HORIZON_YEARS=1` |
| `get_perennial_status` says `paybackBeyondHorizon` for cherry | PASS | `registry/perennial-blocks.ts:701-720` |
| `get_perennial_status` publishes `noMonetizationPath` per block | FAIL (F4) | field is only in `get_perennial_profiles` and `get_crop_guide` |
| Prune window 355–65, once per wrap season, 26,000¢/acre | PASS | `pruneBlock:511-563`; `careSeasonStartYear` |
| Thin window 105–165, once/year, 28,000¢/acre, sets load | PASS | `thinFruit:565-609` |
| Prune penalty ×0.85, overload `1 − min(0.25,(load−68)×0.005)`, frost `1−min(0.5, injury/100)`, health `0.85+0.15×health`, biennial ×0.9 only if last > mean, clamp 0.6–1.2 | PASS | `perennialBlockFactor:1465-1521` |
| Biennial excludes advisory and skipped entries | PASS | filter lines 1504-1506; `recordBlockYield`; `recordBlockSkippedYear` |
| Frost hardiness entry for cherry (−2) and provisional id | PASS | `weather.ts:56-149`; `water-rights.ts:1280-1288` |
| Frost harvest gate falls back to block crop id | PASS | `water-operations.ts:869-895`; `registry/perennial-blocks.ts:395-412` |
| Winter injury stamp is live on Night and recoverable via prune | PASS | `agronomy.ts:1402`; `blockWinterInjuryPctForCold:732`; `pruneBlock:556-558` |
| Skipped-year marker is live at the skip | FAIL (F1) | no caller of `recordBlockSkippedYear`; only `backfillSkippedYears` |
| Disease pressure writer is live | FAIL (F3) | no caller of `recordBlockDiseasePressure` |
| Disease host group includes cherry (`orchard_replant`) | PASS | `crop-quality.ts:1743-1774` |
| Fruit lot sale settles at book value, refuses sample, relabel, lien, duplicate | PASS | `sellPerennialFruitLot:1124-1254` |
| Alternate outlets do not launder refused/liened fruit | PASS with F7 caveat | `sell_spot` no quote; `sell_direct` no channel; `sell_product` redirect; donation/processing dispose at 2,500; forced sale lien check |
| Refused sample lot is haircut in NAV | FAIL (F2) | `refusedLotNavHaircutCents:803` / `lotGradeHoldQuarantineBlock:625` |
| No cold-chain or holding seam | GAP (F6) | `FRUIT_INSTANT_SALE_BASIS`; no lot seam |
| Disposal enforces liens | FAIL (F7) | `disposePerennialFruitLot:1256` no guard |
| Removal pays carried structure resale only; base value released once | PASS | `removeBlock:1375-1460`; `structureNavBasisCents`/`structureWriteDownCents` |
| Owner-hour cap enforced when wellbeing exists | PASS | `perennialCapacityGate:44-67`; 12h |
| Duplicate calls do not double-post | PASS | state guards before ledger |
| Year-boundary does not reset stamps/history/age/condition | PASS | no reset code; `careSeasonStartYear`; `structuresWearNight` |

## Year-boundary / replay assertions (source-derived, not re-probed)

- 365-day: `yearIndex` 0 only; cherry age 1; `NOT_BEARING`; structure wear 12 ticks → condition 94, resale 1,880,000¢ per 1-acre 2,000,000¢ block.
- 730-day: `yearIndex` 1; cherry age 2; `NOT_BEARING`; 24 ticks → condition 88, resale 1,760,000¢; no harvest record; skipped marker not written at rollover (F1).
- Prune season wrap: prune on day 360 (`yearIndex 0`) stamps season start year 0; on day 10 (`yearIndex 1`), `careSeasonStartYear(10,355,65,1)=0`, so `lastPruneSeasonStartYear` still equals the season: no duplicate prune and the prune counts for the next harvest.
- A later harvest after a skipped bearing year calls `backfillSkippedYears(bearingStartYear = establishedYearIndex + 5 − 1, yearIndex)`; it inserts skipped markers for missing years and trims with skip-first eviction; it never overwrites the current real record.
- Replay: repeating the same call id returns the dispatcher's cached result; a new call id after the state change hits the persisted guards (`ALREADY_HARVESTED`, `PRECONDITION_FAILED`, `NO_SUCH_LOT`, `NO_PERENNIAL_BLOCK`) and does not post again.

## Non-re-probed statement

This audit is **source-only**. It did not run tests, lint, typecheck, `lat check`, full checks, providers, fixed-seed dispatcher probes or multi-year replays. No seed-2/seed-3 runs and no `realism_v1` runs were performed. The exact numeric ranges in Gate 3 and the causal matrix are algebraic derivations from the published profile and formulas, with the seeded noise range `[0.97, 1.0)`; they are not claimed as probed outputs. Any statement about actual runtime state, hash or ledger balance is therefore **Not verifiable** in this pass.
