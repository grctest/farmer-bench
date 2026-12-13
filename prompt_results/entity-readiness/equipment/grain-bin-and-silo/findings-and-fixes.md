# Findings and fixes - Grain bin (hopper) / silo

2 High, 3 Medium, 1 Low. No Critical. Source-verified unless noted.

## GB-04 (High) - Opening hopper bin is not linked to its failure assets

- Where: `src/farmbench/engine/scenario.ts` 136-144 (structure, no `infrastructureAssetId`) vs 190-201/813-825 (`grain_bin`, `silo` assets); `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` 1205-1233; `src/farmbench/tools/registry/storage.ts` 2425-2436.
- Why: the factor falls back to `assetId = structureId` when unlinked, so a failed `grain_bin` never raises spoilage or refuses stores for `grain_bin_hopper`. The advertised .25 failed-structure step is unreachable for the main bin.
- Fix: set `infrastructureAssetId: 'grain_bin'` on the opening bin (or resolve by kind/capacity when unlinked) and keep the store refusal.
- Positive regression: failing `grain_bin` raises the Night multiplier to 1.25 and `store_grain` returns `STRUCTURE_FAILED`.
- Negative regression: a healthy asset leaves the multiplier at 1 and stores normally.

## GB-05 (High) - The silo has no storage structure

- Where: `src/farmbench/engine/scenario.ts` 195-201; `src/farmbench/tools/registry/storage.ts#store_grain` (requires `capacityUnit === 'bu'`).
- Why: `silo` exists only as an infrastructure asset; no `StructureState` with silo capacity exists anywhere, so no grain can be stored in it and bin-vs-silo behavior (aeration, unloading, heating) cannot differ.
- Fix: add a silo `StructureState` linked to the silo asset, or document the silo as non-storage and drop it from the entity scope.
- Positive regression: grain stored in the silo consumes silo capacity and takes silo heating.
- Negative regression: hopper-bin storage does not consume silo capacity.

## GB-02 (Medium) - Fixed 25 C warm-grain assumption

- Where: `src/farmbench/engine/market-system.ts` ~627 (`PROVISIONAL_WARM_GRAIN_TEMP_C = 25`); `src/farmbench/engine/drying.ts` 1773; `bin-entry.ts` 223-234 (temperature only stamped at entry).
- Why: lots without a recorded temperature are gated at 25 C regardless of season, aeration or holding temperature, so heating loss can be over- or under-charged.
- Fix: derive from persisted `holdingTempC`/aeration metadata with provenance, then a documented seasonal default.
- Positive regression: an aerated 8 C lot does not trip the 20 C gate.
- Negative regression: a 30 C wet lot still trips it.

## GB-03 (Medium) - Published resale anchor is not the cash realisation

- Where: `src/farmbench/engine/scoring.ts#structureNavBasisCents` 454-461 and `#structureWriteDownCents` 463-483; `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` 161-168 + `auctionSettlement` 235-239.
- Why: NAV carries 800,000c for the opening bin while a same-day sale nets 761,000c; a later condition drop without a stamped full basis leaves NAV at 800,000c while the sale scales down.
- Fix: stamp the full-condition basis at opening or price NAV from the condition-scaled disposal basis.
- Positive regression: opening NAV equals the net sale quote.
- Negative regression: a storm-damaged bin values below a maintained one in both views.

## GB-06 (Medium) - Prep freshness observation disagrees with the Night multiplier

- Where: `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear` 654-680 vs `#binPrepFreshDaysRemaining` 722-755.
- Why: the multiplier resets at the year boundary regardless of the 180-day window, while the status view reports absolute 180-day remaining days. A day-300 prep protects 65 days inside that year, yet on next-year day 10 the status reports 105 days remaining.
- Fix: one rule in both functions, or publish the year-boundary cut in the status and tool description.
- Positive regression: a late-season prep keeps the same freshness in status and shrink.
- Negative regression: a 200-day-old prep prices unprepped in both.

## GB-07 (Low) - `siloHeatingRiskLots` has no production caller

- Where: `src/farmbench/engine/storage-logistics.ts` 1080-1100; only referenced by a comment at 1134 and tests.
- Why: it is an exported helper without a live caller; the Night path calls `siloHeatingRisk` per lot directly.
- Fix: use it in the Night pass (or the proposed event gate) or remove the export.
- Positive regression: a warm wet lot appears in the Night risk list.
- Negative: a dry lot never does.
