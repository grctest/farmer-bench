# Findings and fixes - layer hens and eggs

All findings **source-verified**; no runtime probe. Shared findings also in
`01-beef-cow-calf/findings-and-fixes.md`.

## Resolved since prior audit

- Egg cold-chain storage decay: **partially resolved**. `advanceSpeciesChoresNight` now steps
  settled egg-lot grades down for warm or long storage and emits `EGG_COLD_CHAIN`/`EGG_STALE`
  notices (`EGG_SAFE_STORAGE_TEMP_C` 7, haircut 7 days, spoil 14, stale 21).
- Floor eggs and contamination disposal: **resolved**. `poultry.ts#floorEggDegradationFor`,
  `food-safety.ts#eggLotContaminationShare`, `#disposeContaminatedEggs`.
- Manure handling wage for layers: **still open** (LY-02).
- Disposal compounding escalation: **still open** (LY-03).

## LY-01 (Medium) - Warm-storage egg decay is unreachable for farm egg lots

- **Where**: `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` egg
  cold-chain block; egg lot writers `#performSpeciesChore` (`collect_eggs`) and
  `src/farmbench/engine/automation-effects.ts` (egg lot creation).
- **Evidence**: writers persist `storageQuality.storedYearIndex/storedDay` but never
  `holdingTempC`. The Night block computes
  `warm = (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > EGG_SAFE_STORAGE_TEMP_C`, so a lot
  with no stamped temperature is always treated as cold; the warm haircut/spoil branches cannot
  fire. `holdingTempC` is stamped only by crop/produce quality paths and the flower cooler
  (`src/farmbench/engine/crop-quality.ts`, `infrastructure-assets.ts`).
- **Persisted before/after**: egg lot grade; no warm stamp exists to read.
- **Ledger/NAV effect**: warm-stored eggs keep full grade; the documented cold-chain consequence is
  not realized.
- **Fix**: stamp `holdingTempC` from the bound storage/cooler state (or the ambient coop
  temperature) when an egg lot is created or stored, and read that value in the Night block.
- **Positive regression**: egg lot stored at 3 C for 30 days steps to B at 21 days only.
  **Negative**: egg lot stored at 15 C for 14 days must step to C and emit `EGG_COLD_CHAIN`.

## LY-02 (Medium) - Manure handling wage is not posted for layer flocks

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night swine-only block.
- **Evidence**: layer manure accrues; the generic per-head wage is not charged.
- **Fix / regressions**: see FB-02.

## LY-03 (Medium) - Disposal compounding is one-shot per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`.
- **Fix / regressions**: see FB-05.

## LY-04 (Low) - Pen-cleaning overdue is feedlot-only

- **Where**: `src/farmbench/engine/care.ts#penCleaningDueDays`.
- **Fix**: remove the species guard; poultry litter is separately managed by species chores.
