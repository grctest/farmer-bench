# Stages: postharvest lines

All rows `source-verified`. No runtime probe. Lines: `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (`:46-105`) — `wash_pack` 1,200,000c/4,000 kg/day/18% premium/3% trim; `hydro_cooler` 900,000c/6,000/12%/1%; `forced_air_cooler` 700,000c/5,000/10%/1%; `grader_sizer` 500,000c/8,000/22%/4%; `flower_grading` 350,000c/300/15%/0%.

## Stage 1: Identity and line profile
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Four produce lines plus `flower_grading`, read by status | `:46-105` |
| Reachable | `isPostharvestLineId` validates the kind | `:342` |
| Effective | `MAX_POSTHARVEST_LINES = 8` bounds records (not the 6 value-added cap) | `:177` |
| Notes | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` prunes the daily processed map; `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` is the graded lot's dated life — same value, distinct roles | `:184`, `:199`, `:558-561`, `:656-658` |

Verdict: **Pass**.

## Stage 2: Build and capital
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_postharvest_line` | `tools/registry/value-added-processing.ts` |
| Reachable | Cash ≥ line capital, < 8 lines, kind not installed | `postharvest.ts:367-390` |
| Effective | `ALREADY_INSTALLED` before posting; NAV-bearing structure | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` |
| Recovery | `decommissionPostharvestLine` releases a line while retaining the structure for salvage | `:464-497` |

Verdict: **Pass**.

## Stage 3: Batch processing and lot minting
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `process_harvest_lot` | `processHarvestLot` `:500` |
| Reachable | Installed line with condition > 0, raw lot, capacity, cash | `:506-603` |
| Executed | Consumes the lot, mints `<lot>-GRADED` (collision-checked suffix) | `:630-675` |
| Effective | Trim loss applied; grade from persisted source (`postharvestProduceGrade`, flower storage quality) | `:604-654` |
| Observable | Returns graded lot id, revenue premium and cost | `:700-731` |
| Repeatable | Already graded/processed lot refused; crop-share reserved lot refused | `:519-547` |

Verdict: **Pass** (caller cannot set quantity/grade/price).

## Stage 4: Shelf life and spoilage
| Gate | Evidence | Symbol |
|---|---|---|
| Night caller | `advancePostharvestNight` from the labour Night pass | `:739`; `lat.md/finance-night.md#Night and work-order wiring` |
| Effective | Expired graded lots haircut by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` and flagged `gradedSpoiled` | `:743-757`, `:782-791` |
| Settled | Cash-neutral `losses`/`inventory` write-down | `:759-778` |
| Repeatable | Spoiled lot skipped on later nights | `:744-749` |
| Recovery | `disposeExpiredGradedLot` posts the standard disposal cost | `:798-819` |

Verdict: **Pass**.

## Stage 5: Sale gate and price authority
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct`/`sell_product` for graded and processed lots | `market-channels.ts`; `markets.ts` |
| Effective | `gradedLotPriceCentsPerKg`/`gradedLotSaleGate` for `-GRADED`; `finishedGoodPriceCentsPerKg`/`finishedGoodSaleGate` for `processed_*` | `value-added-processing.ts:462`, `:481`, `:206`, `:625` |
| Caller proof | No caller price authority | `lat.md/crop-operations.md#Value-added processing` |
| Observable | Blocked sale names the disposal tool | `value-added-processing.ts:524-532` |

Verdict: **Pass** (with F-03 sale-selector caveat).

## Stage 6: Postharvest interaction
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Raw quality and line state feed the batch | `:643-661` |
| Effective | Produce grade from the lot, flowers from persisted flower quality | `:649-654` |
| Observable | Graded lot keeps `sourceLotId` and storage quality where present | `:652-660` |

Verdict: **Pass** (this is the strongest line for source-quality honouring).

## Stage 7: Observation and alerts
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_postharvest_status`, observation slices | `tools/registry/value-added-processing.ts`; `observe.ts#buildObservation` |
| Effective | Capacity, batches, age, shelf life, next enabling tool | `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` |

Verdict: **Pass**.

## Stage 8: Failure modes and recovery
| Guard | Code | Source |
|---|---|---|
| Unknown line or lot | `UNKNOWN_ID` (ambiguous, F-03) | `:506-515` |
| Already worked | `ALREADY_GRADED` | `:519-535` |
| Reserved crop share | `PRECONDITION_FAILED` + `settle_crop_share` | `:536-547` |
| Wrong lot type | `NON_ORNAMENTAL_LOT` for the florist bench | `:549-552` |
| Bad unit | `INVALID_UNIT` | `:553-556`, `:575-577` |
| Capacity | `CAPACITY_EXCEEDED` | `:578-593` |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `:601-603` |

Verdict: **Partial** (F-03).

## Stage 9: Profit, invariants and repeatability
| Gate | Evidence | Symbol |
|---|---|---|
| NAV | Graded lots in inventory; structure counted once | `scoring.ts#computeNav` |
| Effective | **Premium booked to income at processing, before sale** (F-01) | `:623-697` |
| Repeatable | Not proven: no 365-day run | — |

Verdict: **Not verifiable**.
