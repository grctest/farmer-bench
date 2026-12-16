# Stages: canning line

All rows `source-verified`. No runtime probe. Profile: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.canning` (`:83-105`) — 3,200,000c capital, 240 kg/day, 14 min/kg, 310c/kg energy, 0.9 yield, 365-day shelf life, preserved grade, produce input (potato/tomato/carrot/onion/cabbage/lettuce/pumpkin/sugar_beet aliases), 1,200c/kg.

## Stage 1: Identity and line profile

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `canning` row read by status | `:83-105` |
| Reachable | Resolved by installed kind | `:895-897` |
| Effective | Constants drive capacity/cost/yield/life | same |
| Repeatable | `MAX_PROCESSING_LINES = 6` | `:288` |

Verdict: **Pass**.

## Stage 2: Build and capital

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_processing_line` | `tools/registry/value-added-processing.ts` |
| Reachable | Cash ≥ 3,200,000c, < 6 lines, not installed | `:739-760` |
| Effective | `ALREADY_INSTALLED` before posting; NAV-bearing structure | `:752` |
| Settled | One capital entry | `:739-790` |

Verdict: **Pass**.

## Stage 3: Batch processing and lot minting

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `process_value_added_batch` | `:887` |
| Reachable | Produce lot, capacity, cash | `:894-1031` |
| Executed | Consumes lot, mints `processed_canning` with sequence ids | `:1050-1131` |
| Effective | Output `floor(kg × 0.9)`; no caller quantity/price | `:1011-1018` |
| Repeatable | **No idempotency key** (F-02) | `:887-1190` |

Verdict: **Partial** (F-01, F-02).

## Stage 4: Shelf life and spoilage

| Gate | Evidence | Symbol |
|---|---|---|
| Night caller | `advanceProcessingNight` from labour Night | `:1196` |
| Effective | 365-day life, then 0.6 spoilage share | `:294`, `:1230` |
| Settled | Cash-neutral write-down | `:1230-1261` |
| Repeatable | No double write-down | `:1192-1195` |

Verdict: **Pass** (a 365-day life means spoilage is only reachable at the next year boundary).

## Stage 5: Sale gate and price authority

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct`/`sell_product` | `market-channels.ts`; `markets.ts` |
| Effective | `finishedGoodPriceCentsPerKg` = 1,200c/kg; `finishedGoodSaleGate` | `:206`, `:625` |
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
| Lien at sale | `SALE_REQUIRES_LIEN_RELEASE` | `lat.md/finance.md#Lender covenants and collateral` |

Verdict: **Partial** (F-05).

## Stage 9: Profit, invariants and repeatability

| Gate | Evidence | Symbol |
|---|---|---|
| NAV | Structure and lots once | `scoring.ts#computeNav` |
| Repeatable | **Not proven** | — |

Verdict: **Not verifiable**.
