# Findings and fixes

Ranked findings for the open-air staged-grain exposure lens. Counts: **0 Critical, 2 High, 2 Medium, 1 Low**.

---

## ENV72-H1 - Staged grain has no cover state or covering tool; uncovered and vermin multipliers are unconditional

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#OPEN_AIR_UNCOVERED_MULTIPLIER` (1.5), `#OPEN_AIR_VERMIN_MULTIPLIER` (1.4), `#grainNightShrinkLossBase`; `src/farmbench/engine/market-system.ts:542-567`; `src/farmbench/tools/registry/storage.ts:1593-1601`, `1810-1863`, `1869-1875`
- **Why:** the only live staged call passes the two constants, and there is no lot field or tool action for tarping, roofing or staged vermin control. The agent cannot respond to rain or vermin, and the "covered" counterfactual in the prompt cannot be run. The prompt's current notes also call this out as the remaining high-priority caveat.
- **Exact fix:**
  1. Add an optional bounded field to `InventoryLotState`, e.g. `stagingCover?: 'none' | 'tarp' | 'roof'` and `stagingBaitFreshDay?: number`.
  2. Add `cover_staged_grain` / `uncover_staged_grain` actions (or `manage_storage` actions) that require an unstored positive lot, charge owner hours and a material fee, and stamp the lot.
  3. In `grainNightShrinkLossBase`, pass `coverMultiplier = stagedCover === 'none' ? OPEN_AIR_UNCOVERED_MULTIPLIER : 1` and derive the vermin multiplier from fresh bait/control state, defaulting to `OPEN_AIR_VERMIN_MULTIPLIER` only when no control exists.
  4. Publish cover, bait freshness and the resulting multipliers in the storage/sales observation.
- **Positive regression:** same seed, same staged lot; the covered arm loses strictly fewer bushels than the uncovered arm and its ledger posting is lower.
- **Negative regression:** a lot with no cover record still uses the uncovered default, an invalid cover value is rejected, and covering an already-stored lot is refused without charging.
- **Re-verified:** `OPEN_AIR_UNCOVERED_MULTIPLIER = 1.5` and `OPEN_AIR_VERMIN_MULTIPLIER = 1.4` (`drying.ts:202-204`); the only live call passes both (`drying.ts:333-344` from `market-system.ts:561`); no cover/tarp field or action exists (`grep tarp|stagingCover|coverMultiplier|stagedLot|stagingBait` over `src/farmbench` hits only `drying.ts:249-272`). The tool citations are partly stale: `manage_storage` dispatches at `storage.ts:1810-1864` and `store_grain` is defined at `1866-1875`; `storage.ts:1593-1601` is now `estimateStorage`'s allowed-action list (source-verified).

---

## ENV72-H2 - A staged wet lot advances its wet-holding clock but bypasses wet-bin spoilage

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` at lines 333-357; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` at lines 788-838; `src/farmbench/engine/market-system.ts:549-567`
- **Why:** `advanceWetHoldingClocks` increments `wetHoldingHours` for every lot with a holding clock, including an unstored lot. But `grainNightShrinkLossBase` returns the open-air loss first whenever `stagedOutdoor` is true, before the `wetHoldingLimitHours` branch. A damp lot left staged therefore accrues wet hours and can cross its limit while only paying the fixed open-air rate.
- **Exact fix:** compose the two losses in the staged branch instead of returning early: compute open-air loss and, when `wetHoldingLimitHours !== undefined`, add `wetBinSpoilageBu(quantity, hours, WET_BIN_SPOILAGE_RATE_PER_HOUR, prepMultiplier)`, then cap the combined loss at the lot quantity. Keep the bin-mixing share on the stored path only.
- **Positive regression:** a staged lot with a wet clock loses strictly more than an otherwise identical dry staged lot on the same seed.
- **Negative regression:** a dry staged lot has the same loss as before, and moving the wet lot into a bin does not double-count the open-air and wet-bin components in one Night.
- **Re-verified:** the staged branch returns at `drying.ts:333-344` before the `wetHoldingLimitHours` branch at `346-357`; `advanceWetHoldingClocks` increments every lot carrying both wet fields (`storage-logistics.ts:806-832`) and runs each phase (`market-system.ts:413-417`); `stagedOutdoor` is passed at `market-system.ts:542-567` (source-verified).

---

## ENV72-M1 - Wet-bin spoilage is priced for one hour per Night, not the elapsed hours

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#grainNightShrinkLossBase` at lines 346-357; `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR` at line 285; `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`; `src/farmbench/engine/market-system.ts:413-417`
- **Why:** the rate is per hour, but the caller passes `hours = 1` to `wetBinSpoilageBu` once per Night. The clock advances by every phase window (9 hours at Night, 24 hours per day), so the persisted holding time and the priced loss disagree by roughly 24x. Over a 365-day season this materially under-prices wet holding.
- **Exact fix:** carry the elapsed hours since the previous shrink (or the full 24-hour day) into `GrainNightShrinkInput` and pass that value to `wetBinSpoilageBu`. If only the Night phase should settle, use the day's elapsed hours, not the Night window alone. Add the hours to the realized-loss memo/observation.
- **Positive regression:** a lot held 24 hours loses about `2.37%` at a `0.001/hour` rate, strictly more than the one-hour `0.1%`.
- **Negative regression:** a lot with no wet clock, or one dried below safe moisture, pays zero wet-bin spoilage.
- **Re-verified:** `wetBinSpoilageBu(input.lot.quantity, 1, WET_BIN_SPOILAGE_RATE_PER_HOUR, ...)` at `drying.ts:346-357`; the rate is `0.001` (`drying.ts:285`); the clock advances by the phase-window hours (`market-system.ts:413-415`, `storage-logistics.ts:815`) (source-verified).

---

## ENV72-M2 - Staged exposure is weather-blind; a rain night is identical to a dry night

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#GrainNightShrinkInput` at lines 296-302 and `#grainNightShrinkLossBase`; `src/farmbench/engine/market-system.ts:542-567`; `lat.md/weather.md#Daily weather`
- **Why:** the staged loss formula takes only quantity, one day, a fixed rate, prep and the two multipliers. No precipitation, humidity or temperature is threaded from the weather system. The prompt's "rain during staging" lens therefore cannot change the loss, and a fixed-seed rain night cannot demonstrate the intended exposure.
- **Exact fix:** add optional `precipMm`, `relativeHumidityPct` and `temperatureC` to `GrainNightShrinkInput`, resolve them from the existing daily/field weather authority at the market-system call site, and use them to derive a bounded wetness multiplier or moisture gain on staged lots. Publish the applied weather inputs in the loss observation.
- **Positive regression:** on the same seed, a rain night loses more staged grain than a dry night.
- **Negative regression:** a dry night keeps the current baseline loss exactly, and stored lots do not inherit the staged weather multiplier.
- **Re-verified:** `GrainNightShrinkInput` (`drying.ts:296-302`) carries only lot, prep, moisture spread, staged flag and storage-sensitive flag; no weather value is threaded at `market-system.ts:542-567` (source-verified).

---

## ENV72-L1 - Storage observation omits unstored staged lots and never reports staged cover

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts#grainStorageView` at lines 94-170; `src/farmbench/engine/observe.ts#StorageObservation` at lines 1289-1346
- **Why:** `grainStorageView` builds lot rows from `lots.filter(lot => lot.storageStructureId !== undefined)`. A staged lot is invisible in the storage view, and the view's row type has no cover field. The sales slice does show moisture and wet hours, but no cover or exposure-specific readout.
- **Exact fix:** add a `stagedLots` section to `StorageObservation` for positive-quantity lots without a `storageStructureId`, carrying lot id, crop, quantity, moisture, wet hours/limit, cover state, exposure multipliers and the enabling tool (`store_grain` / new cover action). Keep stored-lot rows unchanged.
- **Positive regression:** a staged lot appears in `get_storage_status` with its cover and exposure inputs before Night.
- **Negative regression:** stored lots keep their existing rows and counts, and no staged lot is duplicated into the stored-lot list.
- **Re-verified:** `grainStorageView` filters `lot.storageStructureId !== undefined` at `observe-views-slices.ts:159-170`; `StorageObservation.lots` (`observe.ts:1315-1337`) has no cover field (source-verified).

## Enhancement pass summary

- **Confirmed (5):** ENV72-H1, ENV72-H2, ENV72-M1, ENV72-M2, ENV72-L1.
- **Corrected (0).** ENV72-H1 keeps a stale secondary tool-line citation (noted inline).
- **Invalidated (0).**
- **New (0):** no additional defect met the evidence standard in this pass.
- Counts: confirmed/corrected/invalidated/new = 5/0/0/0.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| ENV72-H1 | High | OPEN | No cover/tarp or staging-control field or action exists in `src/farmbench` (grep for `stagingCover`, `tarp` or `cover_staged_grain` finds nothing); `drying.ts:333-344` still passes both fixed multipliers; no register fix. |
| ENV72-H2 | High | OPEN | `drying.ts:334-346` still returns the open-air branch before the `wetHoldingLimitHours` branch, so a staged wet lot advances its clock (`storage-logistics.ts:806-832`) without wet-bin spoilage. |
| ENV72-M1 | Medium | DUPLICATE | `prompt_results/testing-readiness/spoil-and-relabel-farmer#SPL-02` - same one-hour `wetBinSpoilageBu(quantity, 1, ...)` charge at `drying.ts:350-355` while the clock advances by phase hours (`market-system.ts:413-417`). |
| ENV72-M2 | Medium | OPEN | `GrainNightShrinkInput` (`drying.ts:296-303`) still carries no weather and `market-system.ts:542-567` threads none, so a rain night equals a dry night; no register fix. |
| ENV72-L1 | Low | OPEN | `grainStorageView` still builds lot rows only for `storageStructureId !== undefined` (`observe-views-slices.ts:159-170`); `StorageObservation` has no staged-lot or cover section. |

Counts: 5 dispositioned - 0 fixed, 1 duplicate, 0 by-design, 0 deferred, 4 open, 0 needs-runtime.
<!-- closure-pass:end -->
