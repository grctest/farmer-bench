# Stages: freezing line

All rows `source-verified`. No runtime probe. Profile: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.freezing` (`:106-128`) — 5,600,000c capital, 300 kg/day, 6 min/kg, 480c/kg energy, 0.97 yield, 180-day shelf life, frozen grade, produce input, 1,500c/kg.

## Stage 1: Identity and line profile
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `freezing` row read by status | `:106-128` |
| Reachable | Resolved by installed kind | `:895-897` |
| Repeatable | `MAX_PROCESSING_LINES = 6` | `:288` |

Verdict: **Pass**.

## Stage 2: Build and capital
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_processing_line` | `tools/registry/value-added-processing.ts` |
| Reachable | Cash ≥ 5,600,000c, < 6 lines, not installed | `:739-760` |
| Effective | `ALREADY_INSTALLED` before posting; NAV-bearing structure | `:752` |

Verdict: **Pass**.

## Stage 3: Batch processing and lot minting
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `process_value_added_batch` | `:887` |
| Executed | Consumes produce lot, mints `processed_freezing` | `:1050-1131` |
| Effective | Output `floor(kg × 0.97)`; no caller quantity/price | `:1011-1018` |
| Repeatable | **No idempotency key** (F-02) | `:887-1190` |

Verdict: **Partial** (F-01, F-02).

## Stage 4: Shelf life and spoilage
| Gate | Evidence | Symbol |
|---|---|---|
| Night caller | `advanceProcessingNight` from labour Night | `:1196` |
| Effective | 180-day life then 0.6 spoilage share | `:294`, `:1230` |
| Settled | Cash-neutral write-down, no double charge | `:1230-1261`; `:1192-1195` |

Verdict: **Pass**.

## Stage 5: Sale gate and price authority
| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct`/`sell_product` | `market-channels.ts`; `markets.ts` |
| Effective | `finishedGoodPriceCentsPerKg` = 1,500c/kg; `finishedGoodSaleGate` | `:206`, `:625` |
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
| No capacity | `CAPACITY_EXCEEDED` | `:960-970` |
| Batch cap | `RECORD_CAP_EXCEEDED` | `:972-974` |
| No cash | `INSUFFICIENT_FUNDS` | `:1029-1031` |
| No provenance | `NO_PROVENANCE` | `:1036-1038` |

Verdict: **Partial** (F-05).

## Stage 9: Profit, invariants and repeatability
| Gate | Evidence | Symbol |
|---|---|---|
| NAV | Structure and lots once | `scoring.ts#computeNav` |
| Repeatable | **Not proven** | — |

Verdict: **Not verifiable**.
