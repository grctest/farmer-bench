# Stage 9 - Crops, livestock and storage interaction

Verdict: **Fully functional** (source-verified; GB-04 weakens the failed-structure grade path).

## Claim under test

Stored grain stays a crop lot: `advanceStoredCropQuality` and `grainGradeAfterStorageDays` degrade grade from real days and conditions; `mycotoxinRiskIndex` at or above 50 pushes the lot toward sample grade; a badly stored lot earns less at sale through the same grade gates as every outlet; mixing damage is apportioned by `binMixingSpoilageShare`; feed diversion cannot duplicate bushels; and `binEntryAllowed` refuses entry below 19.5% O2, with crusted grain, without a harness, or without a standby observer, with a specific non-destructive code.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Stored grade | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` 1218+ (agronomy Night caller 2150); `#grainGradeAfterStorageDays` 2786+ read by `market-system.ts` 252 | source-verified |
| Mycotoxin | `drying.ts#mycotoxinRiskIndex` 1331-1370; `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` 50; `effectiveGradeForLot` forces `sample` at every grain outlet; `grainStorageRiskReadout` publishes `sampleGradeSuspected` | source-verified |
| Sale value | `market-sale-paths.ts#settledLotPriceCents` + `GRADE_DISCOUNTS`; storage quality persisted on the lot and read at every outlet | source-verified |
| Mixing | `binMixingSpoilageShare` 1239-1252; loss applied in the Night shrink, not a caller label | source-verified |
| Feed diversion | Livestock feed operations consume inventory lots; no second ration ledger duplicates the same bushels | source-verified |
| Entry safety | `binEntryAllowed` 1865-1884: reasons `oxygen below 19.5%`, `crusted or bridged grain must be broken externally`, `safety harness required`, `standby observer required`; `performBinEntry` returns a refusal before mutation; `assign_bin_observer` is the enabling action | source-verified |

## Notes

- The failure half of this stage depends on GB-04: because the opening bin is unlinked to `grain_bin`, a failed asset does not compound the Night shrink for its lots, though mixing, heating, wet holding and grade aging still do.
- `binEntryAllowed` is a human-entry gate, not a lot-intake gate; intake is bounded by capacity and `UNSAFE_STORAGE` (stage 5).
- Entry refusals are non-destructive: no cash, condition or grain moves.
