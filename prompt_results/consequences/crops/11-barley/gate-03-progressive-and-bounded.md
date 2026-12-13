# Gate 3 — Progressive and bounded (barley)

Verdict: **supported** for moisture/shrink/grade aging; **partial** for germination.

## Trace tuple

- Public action: harvest wet or late, hold in a wet bin, store without prep.
- Handler: `drying.ts#grainNightShrinkLoss` (storage-sensitive multiplier from
  `catalog/crops.ts#isStorageSensitiveCrop`), `storage-logistics.ts#binSpoilageLossBu`,
  `#binMixingSpoilageShare`, `#siloHeatingRisk`, `crop-quality.ts#advanceStoredCropQuality`,
  `#grainGradeAfterStorageDays`.
- Engine mutation: integer bushels removed per Night; `storageQuality.storageLossPct` rises;
  grade ages malting→feed at 180 effective days (barley `storage_sensitive` = 1.5×, so 120 real
  days) and →sample at 365 (`crop-quality.ts:2805-2809`).
- Bounds: wet-bin spoilage 0.001/hour capped at 24 h/night (`drying.ts:605,631-635`); silo-heating
  one-night loss 0.002/day (`storage-logistics.ts:1152`); storage loss capped 0.95
  (`crop-quality.ts:1477`); grade ladder monotone.
- Persistence: lot quantity, value and grade survive ticks; `storageQuality` records the loss.
- Observation: `WET_HOLDING_LIMIT` and `SILO_HEATING` notices name lot id, realized loss and
  `manage_storage`.
- Recovery: fresh bin prep cuts spoilage; aeration/drying clears the wet clock
  (`drying.ts#clearWetClockIfDry`).
- Settlement: loss bushels reduce lot value and post the storage/heating ledger debit.
- Exact symbols: `drying.ts#grainNightShrinkLoss`, `crop-quality.ts#grainGradeAfterStorageDays`.
- Evidence class: **source-verified**.

## Gap

Germination decay (`germinationDecayPctPer30Days`, 12/5/1 pp per 30 days) is a monotone step, but
for a `malting`/`feed` lot `advanceStoredCropQuality` returns before the germination update
(`crop-quality.ts:1483-1504`), and the settlement re-derivation needs `holdingDays`
(`crop-quality.ts:2330`) that no caller supplies. See finding BG-3. Not a bound violation; a
missing progression channel.
