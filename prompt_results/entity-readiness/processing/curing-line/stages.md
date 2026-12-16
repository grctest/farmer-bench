# Stages: curing line

All rows `source-verified`. No runtime probe. Profile: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.curing` (`:129-152`) — 6,800,000c capital, 90 kg/day, 22 min/kg, 540c/kg energy, 0.72 yield, 90-day shelf life, cured grade, meat input, 3,000c/kg.

## Stage 1: Identity and line profile
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `curing` row read by status | `:129-152` |
| Reachable | Resolved by installed kind | `:895-897` |
| Repeatable | `MAX_PROCESSING_LINES = 6` | `:288` |

Verdict: **Pass**.

## Stage 2: Build and capital
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_processing_line` | `tools/registry/value-added-processing.ts` |
| Reachable | Cash ≥ 6,800,000c, < 6 lines, not installed | `:739-760` |
| Effective | `ALREADY_INSTALLED` before posting; NAV-bearing structure | `:752` |

Verdict: **Pass**.

## Stage 3: Batch processing and lot minting
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `process_value_added_batch` | `:887` |
| Executed | Consumes meat lot, mints `processed_curing` | `:1050-1131` |
| Effective | Withdrawal gate probes the source herd; output `floor(kg × 0.72)`; no caller quantity/price | `:931-954`, `:1011-1018` |
| Repeatable | **No idempotency key** (F-02) | `:887-1190` |

Verdict: **Partial** (F-01, F-02).

## Stage 4: Shelf life and spoilage
| Gate | Evidence | Symbol |
|---|---|---|
| Night caller | `advanceProcessingNight` from labour Night | `:1196` |
| Effective | 90-day life then 0.6 spoilage share; curing deadline notice | `:294`, `:1230` |
| Settled | Cash-neutral write-down, no double charge | `:1230-1261`; `:1192-1195` |

Verdict: **Pass**.

## Stage 5: Sale gate and price authority
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct`/`sell_product` | `market-channels.ts`; `markets.ts` |
| Effective | `finishedGoodPriceCentsPerKg` = 3,000c/kg; `finishedGoodSaleGate` | `:206`, `:625` |
| Caller proof | Caller prices ignored | `lat.md/crop-operations.md#Value-added processing` |

Verdict: **Partial** (F-03).

## Stage 6: Postharvest interaction
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `POSTHARVEST_LINES`, `processHarvestLot` | `postharvest.ts:46`, `:500` |
| Effective | **Raw grade/quality do not reach the batch** | `value-added-processing.ts:1120-1128` |

Verdict: **Partial** (F-04).

## Stage 7: Observation and alerts
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_value_added_status`, observation | `tools/registry/value-added-processing.ts`; `observe.ts#buildObservation` |
| Effective | Capacity, batches, age, shelf life, next tools | `VALUE_ADDED_PENDING_EXPIRY_DAYS` |

Verdict: **Pass**.

## Stage 8: Failure modes and recovery
| Guard | Code | Source |
|---|---|---|
| Unknown line/lot | `UNKNOWN_ID` (F-05) | `:896-899` |
| Withdrawal | `WITHDRAWAL_BLOCKED` | `:940-949` |
| No capacity | `CAPACITY_EXCEEDED` | `:960-970` |
| Batch cap | `RECORD_CAP_EXCEEDED` | `:972-974` |
| No cash | `INSUFFICIENT_FUNDS` | `:1029-1031` |

Verdict: **Partial** (F-05).

## Stage 9: Profit, invariants and repeatability
| Gate | Evidence | Symbol |
|---|---|---|
| NAV | Structure and lots once | `scoring.ts#computeNav` |
| Repeatable | **Not proven** | — |

Verdict: **Not verifiable**.
