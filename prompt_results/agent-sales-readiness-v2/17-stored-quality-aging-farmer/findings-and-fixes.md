# Findings and fixes - stored-quality-aging farmer

Severity is for the audit lens (can an AI agent run a storage-aware grain farm through the public tool surface and turn a profit from quality-aging value?).

**Verdict: NOT READY.** The settlement spine is live and caller-proof, but the storage-quality mechanic is economically distorted, partly self-defeating, and invisible to the agent.

## Summary

| # | Sev. | Finding | Owner symbol |
| --- | --- | --- | --- |
| F1 | High | Storability does not differentiate loss; `(1 - storability) * 30` saturates the 12%/month cap for every lot below 0.996 storability | `crop-quality.ts#advanceStoredCropQuality` |
| F2 | High | Night dryer does not restart the storage-aging clock; the same Night's agronomy sweep re-applies pre-drying elapsed days | `automation-effects.ts#settleNightDriedLot` |
| F3 | High | Drying only recovers the `high moisture` label; an aged-down US-number grade never recovers | `crop-quality.ts#grainGradeAfterDrying` |
| F5 | High | Grain storage exposes no stored days, storability, loss share or projected grade to the agent | `observe-views-slices.ts#grainStorageView`, `observability.ts#get_storage_status` |
| F4 | Medium | The crop's safe-moisture band is passed to `grainGradeAfterDrying` only for sorghum, so dried wet corn/wheat cap at US No. 2 | `drying.ts#dryGrainLot` + 5 more call sites |
| F7 | Medium | Two Night writers shrink the same storability grain lot (agronomy sweep and market shrink) | `agronomy.ts#createAgronomySystem` + `market-system.ts#createMarketSystem` |
| F6 | Medium | Docs claim `advanceStoredCropQuality` is the single nightly shrink writer and that `dryGrainLot` restarts the aging clock; code says otherwise | `lat.md/crops.md`, `lat.md/crop-operations.md` |
| F10 | Low-Medium | Two independent day-based grade ladders with separate idempotency models | `crop-quality.ts#grainGradeAfterStorageDays`, `market-system.ts#ageStoredGrainGradesNight` |
| F8 | Low | Partial `dry_batch` restarts the clock for overflow bushels that stayed wet | `storage.ts#dryBatch` |

---

## F1 (High) - Storability is inert; every stored lot loses 12% per month

**Where:** [src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts), lines ~1453-1457:

```ts
const idealMonthlyLoss = clamp((1 - clamp(quality.storability, 0, 1)) * 30, 0.01, 0.12);
```

**Live-caller chain:** `createAgronomySystem` ([src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts)) -> `advanceStoredCropQuality` on the Night phase -> inventory returned into state ([src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts), ~2194-2258) -> `lot.valueCents` -> `computeNav` ([src/farmbench/engine/scoring.ts#computeNav](../../../src/farmbench/engine/scoring.ts)) and `lot.quantity` -> `sellSpotLot` ([src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts)).

**Impact:** `(1 - storability) * 30` is in percent points, but the clamp ceiling is 0.12 as a fraction. Any storability <= 0.996 yields 0.12. Probe over 30 Night days from 1,000 bu: storability 0.30, 0.50, 0.80, 0.95 and 0.99 all ended at 880 bu (12% loss); only storability 1.00 gave 990 bu (1%). At 61 days a 0.8-storability corn lot fell 1,000 -> 774 bu and 500,000 -> 387,200 c. At 12%/month a stored lot is ~78% gone in a year (95% cap), which makes holding grain irrational and makes the persisted storability field meaningless. It also applies to root lots, where clamp-condition multipliers can push the monthly loss toward 60%.

**Fix:** replace the expression with a real fraction, e.g. `clamp((1 - storability) * 0.3, 0.005, 0.12)` or `0.12 * (1 - storability)`, so the published potato band 0.45-0.95 spans a meaningful 1-12%/month range. Pin the curve in a calibration constant and assert the band in the storage invariant or a dedicated unit test.

**Evidence:** deterministic probe (fixed inputs) plus the code above. Docs: `lat.md/crops.md#Crop quality and rotation memory` describes storability as the persisted quality authority.

---

## F2 (High) - Night drying is undone the same Night

**Where:** [src/farmbench/engine/automation-effects.ts#settleNightDriedLot](../../../src/farmbench/engine/automation-effects.ts), ~666-773. It calls `dryGrainLot` (~691, ~722) and `grainGradeAfterDrying` (~697, ~753) but never writes `storageQuality.storedYearIndex`/`storedDay`. Only the manual tool wrapper does: [src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1328-1343.

**Live-caller chain:** `grain_dryer_controller` rule ([src/farmbench/engine/automation-profiles.ts#grain_dryer_controller](../../../src/farmbench/engine/automation-profiles.ts)) -> `runNightAutomations` ([src/farmbench/engine/scheduler/index.ts](../../../src/farmbench/engine/scheduler/index.ts), ~2309) in the scheduler system -> scheduler runs **before** agronomy in [src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER](../../../src/farmbench/engine/tick.ts) -> `advanceStoredCropQuality` reads the old stored day and shrinks the freshly dried lot.

**Impact:** probe - before drying at day 61: 774 bu, US No. 2, storedDay 1; after `dryGrainLot`: 765 bu, US No. 2, storedDay 1, loss reset to 0; next sweep: 590 bu, loss 0.2289. The agent pays fuel and the commercial fee, removes moisture, and loses the value again. The day-based ladder for binned lots (`ageStoredGrainGradesNight`) also keys on `storedDay`, so Night-dried lots keep downgrading on schedule.

**Fix:** move the clock restart into `dryGrainLot` itself (it already knows `moisturePointsRemoved`) by accepting the clock (or a `reconditionedAt` pair) and writing the storage-quality date on a successful moisture-removing batch; pass the clock from `settleNightDriedLot` and `dryBatch`, then delete the duplicated reset in `storage.ts`.

**Evidence:** code chain above; deterministic probe. Docs: `lat.md/crop-operations.md#Hauling and storage` says `dryGrainLot` "restarts the day-based aging clock" - it does not.

---

## F3 (High for this lens) - Drying cannot recover an aged grade

**Where:** [src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying](../../../src/farmbench/engine/crop-quality.ts), ~2812-2830: `if (grade !== 'high moisture') return grade ?? null;`.

**Live-caller chain:** `grainGradeAfterDrying` -> `dryGrainLot` ([src/farmbench/engine/drying.ts#dryGrainLot](../../../src/farmbench/engine/drying.ts)) -> `dry_batch` / Night dryer / aeration -> `lot.grade` -> `effectiveGradeForLot` ([src/farmbench/engine/drying.ts#effectiveGradeForLot](../../../src/farmbench/engine/drying.ts)) -> `settledLotPriceCents` ([src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts)).

**Impact:** probe - `US No. 2`, `US No. 3`, `sample` dried to 12% stay unchanged, with or without a safe band. The recovery edge only exists before the first ladder step (sensitive corn: ~40 days). After that, drying buys moisture safety and (manual only) stops future aging but cannot restore price. The docs never state this, and the persona ("drying should recover sale price") assumes otherwise.

**Fix:** either (a) document the one-way ladder in `lat.md/crops.md#Crop quality and rotation memory` and in the `dry_batch` tool description, or (b) persist `harvestGrade` and `lastDryingOrdinal` on `storageQuality` and re-derive the grade from days-since-drying so a moisture-removing batch can recover the aged steps.

---

## F5 (High) - The agent cannot see stored days or expected degradation for grain

**Where:** [src/farmbench/engine/observe-views-slices.ts#grainStorageView](../../../src/farmbench/engine/observe-views-slices.ts), ~99-279; [src/farmbench/engine/observe.ts#StorageObservation](../../../src/farmbench/engine/observe.ts), ~1863-1924; [src/farmbench/tools/registry/observability.ts#get_storage_status](../../../src/farmbench/tools/registry/observability.ts), grain ~277-302, root ~303-341; [src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay](../../../src/farmbench/engine/crop-quality.ts), ~2453-2530.

**Live-caller chain:** `buildObservation` -> `grainStorageView` -> `Observation.storage`; `get_storage_status` -> `preSaleStorageRiskView`; `cropQualitySaleOverlay` -> `buildSalesObservationSlices` ([src/farmbench/engine/observe-views.ts#buildSalesObservationSlices](../../../src/farmbench/engine/observe-views.ts)) -> `Observation.sales`.

**Impact:** the engine owns `storageQuality.storedDay`/`storedYearIndex` and applies the ladder every Night, but no readout projects it for grain. The agent sees the current grade and quote, not days stored, storability, accumulated loss, or the grade in 30 days. Root and produce lots get holding-window fields; grain does not. The `enablingTool` for an aging grain lot is usually `store_grain`, not `manage_storage`/`sell_spot`.

**Fix:** add `storedDays`, `storability`, `storageLossPct`, `projectedGrade30d`, `daysToNextGrade` and a `recommendedAction`/`enablingTool` to the grain lot row in both `grainStorageView` and `get_storage_status`, computed with `grainGradeAfterStorageDays` and `isStorageSensitiveCrop`; add a grain `projectedGradeAtSale` to `cropQualitySaleOverlay`.

---

## F4 (Medium) - Only sorghum gets the safe-moisture band when regrading after drying

**Where:** [src/farmbench/engine/drying.ts#dryGrainLot](../../../src/farmbench/engine/drying.ts) ~858-864; [src/farmbench/engine/drying.ts#aerateGrainLot](../../../src/farmbench/engine/drying.ts) ~2210-2216; [src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts) ~1320-1326 and ~1594-1600; [src/farmbench/engine/automation-effects.ts#settleNightDriedLot](../../../src/farmbench/engine/automation-effects.ts) ~685-701 and ~753-757.

**Impact:** a high-moisture corn lot dried to 12% becomes US No. 2, not US No. 1, contradicting the function's own contract ("A lot dried inside the crop's published safe band reaches US No. 1"). Probe: `grainGradeAfterDrying('high moisture', 12, undefined)` -> `US No. 2`; with `safeMax = 15` -> `US No. 1`.

**Fix:** pass `grainMoistureBandsForCrop(lot.productId).safeMaxPct` for every crop with a published profile, or resolve the band inside `grainGradeAfterDrying` from `productId` so no call site can forget it.

---

## F7 (Medium) - Two Night writers shrink the same storability grain lot

**Where:** [src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts) ~2196 (`advanceStoredCropQuality`) and [src/farmbench/engine/market-system.ts#createMarketSystem](../../../src/farmbench/engine/market-system.ts) ~665 (`grainNightShrinkLoss`).

**Impact:** both run on the same Night (agronomy before markets), both reduce `quantity`/`valueCents` of the same grain lot. Probe: market pass removed an extra 1 bu for a prepped bin on top of the sweep's 226 bu; a wet bin multiplies the market share. The market code's comment claims the crop-quality sweep is the single writer but only skips `storageLossPct` persistence and the grade ladder.

**Fix:** pick one owner. Either skip quantity shrink in `createMarketSystem` for lots with `storageQuality.storability !== undefined`, or restrict `advanceStoredCropQuality` to non-grain handling classes and let the market pass own grain. Also align the malting/feed branch (no quantity shrink) with the US-number branch (shrink) in `advanceStoredCropQuality`.

---

## F6 (Medium) - Docs contradict the code

**Where:** `lat.md/crops.md#Crop quality and rotation memory` ("`advanceStoredCropQuality` is the single nightly shrink writer: it regrades sugar-beet, root and grain lots in place"); `lat.md/crop-operations.md#Hauling and storage` ("`dryGrainLot` ... restarts the day-based aging clock").

**Impact:** an agent or developer reading the docs will assume binned grain is aged by the sweep (it is not - `storageQualityAtBinEntry` records no storability, [src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry](../../../src/farmbench/tools/registry/storage.ts)) and that engine-level drying restarts the clock (it does not - only the tool wrapper does).

**Fix:** correct both sentences after F2/F7 are resolved, or change the code to match the docs.

---

## F10 (Low-Medium) - Two day-based grade ladders, no shared authority

**Where:** [src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays](../../../src/farmbench/engine/crop-quality.ts) consumed by [src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality](../../../src/farmbench/engine/crop-quality.ts) and [src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts).

**Impact:** duplicated thresholds, different idempotency (`storageLossPct` vs `lastMarketGradeAgeOrdinal`) and different eligibility. Today they do not double-age only because each skips the other's lots ([src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight](../../../src/farmbench/engine/market-system.ts), ~222-239); a lot carrying both fields would age twice.

**Fix:** extract one `storedGrainGradeOutcome(lot, clock)` and have both writers delegate, keeping only their own persistence/idempotency wrappers.

---

## F8 (Low) - Partial `dry_batch` gives wet overflow a fresh clock

**Where:** [src/farmbench/tools/registry/storage.ts#dryBatch](../../../src/farmbench/tools/registry/storage.ts), ~1606-1636.

**Impact:** the merged lot (dried accepted bushels + wet overflow) gets `storedYearIndex`/`storedDay` reset even when overflow keeps its old moisture and wet clock. The wet overflow escapes aging.

**Fix:** reset the clock only when `mergedMoisturePct <= safeMaxPct`, or split the overflow into its own lot carrying the prior clock.

---

## Verified as working (not findings)

- Nightly wiring: `advanceStoredCropQuality` is called every Night by the standard agronomy system and its inventory mutation is returned into state ([src/farmbench/engine/agronomy.ts#createAgronomySystem](../../../src/farmbench/engine/agronomy.ts), [src/farmbench/engine/systems.ts#createStandardSystems](../../../src/farmbench/engine/systems.ts)).
- Regrade reaches the sellable lot and the quote: [src/farmbench/engine/markets.ts#spotQuoteForLot](../../../src/farmbench/engine/markets.ts), [src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents](../../../src/farmbench/engine/market-sale-paths.ts), [src/farmbench/tools/registry/logistics.ts#settle_elevator](../../../src/farmbench/tools/registry/logistics.ts).
- Caller prices never settle: `sell_spot` rejects price aliases (`CALLER_PRICING_IGNORED`), `settle_elevator` echoes them as `ignoredArgs`, `dry_batch` ignores drying rate/temperature, and `sellSpotLot` substitutes the engine quote ([src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts), [src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries](../../../src/farmbench/tools/registry/markets-tool-sell-spot.ts)).
- Value lands: cash/receivables postings, buyer standing, NAV at `lot.valueCents`, and realized storage/heating losses ([src/farmbench/engine/markets.ts#sellSpotLot](../../../src/farmbench/engine/markets.ts), [src/farmbench/engine/scoring.ts#computeNav](../../../src/farmbench/engine/scoring.ts), [src/farmbench/engine/market-system.ts#createMarketSystem](../../../src/farmbench/engine/market-system.ts)).
- Seed-1 dispatcher probe `grade_moisture_settlement`: `settle_elevator` -> `OK`, 43,691 cents cash, balanced ledger.
