# Gate 4 — Propagating

A refusal or spill reaches sibling lots, the herd, food-bank intake, neighbours, water/soil, processor capacity, insurance markers and NAV through real callers. Evidence class: **source-verified**.

| Source | Spread path | Real caller | Persisted evidence |
|---|---|---|---|
| Uncontained spill | soil/water liability + neighbour complaint notice | `advanceWasteNightTick` → `postLedgerEntry` fines/cash; `COMMUNITY_COMPLAINT` notice | `applications` stamp, ledger posting |
| Uncollected carcass | higher predation risk and disease introduction | `predationRisk` reads `uncollectedCarcassCount`; `predationIntroductionMultiplier` feeds `advanceHerdDisease` | death movements, care tasks |
| Unsafe forage | feed refusal across all feed outlets | `unsafeForageConsumptionBlock` → `lotConsumptionBlock`; Night disposal charge | lot grade/price factor, applications stamp |
| Contaminated eggs | every outlet for that lot | `lotGradeHoldQuarantineBlock` in `lotConsumptionBlock` and `sharedOutletLotBlock` | `eggContaminationPct` |
| Food-bank gift | daily intake capacity is farm-wide; standing receipt | `commitDonation` decrements `remainingUnits`, adds `donations`, mirrors neighbour standing | `FoodBankIntakeState` |
| Expired finished good | graded/finished-good gates at every outlet | `gradedLotSaleGate`, `finishedGoodSaleGate` | batch output lot, shelf-life stamp |
| Insurance claim | policy markers and year pool | `preventedPlantingClaimKey` / `PaidKey` / `CumulativeKey` | `programsState.funds` |
| Processor head | daily slot ledger across herds | `processorDeliveryAcceptance` + `withProcessorSlotBooking` | `processorSlotLedger` |
| NAV | environmental-quality bucket is signed and neutral when absent | `environmentalQualityBreakdown`; `computeNav` | none extra |

Donation standing is deliberately *not* a NAV gain: `environmentalQualityBreakdown` neutralises the donated standing so a gift cannot book a free credit. The food-bank capacity is shared, so one large gift reduces what another lot can donate that day; the history (`donations`) survives the nightly reset.

## Verdict

Gate 4 passes: each spread has a named caller and persisted evidence, and no path routes an unsound lot into a paying channel.
