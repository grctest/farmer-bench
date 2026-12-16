# Stages: butter line

All rows `source-verified`. No runtime probe. Profile: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.butter` (`:70-82`) — 4,500,000c capital, 180 kg/day, 9 min/kg, 260c/kg energy, 0.045 yield, 45-day shelf life, artisan grade, milk input, 9,500c/kg.

## Stage 1: Identity and line profile

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `butter` row in the register, read by status | `PROCESSING_LINES` `:70-82` |
| Reachable | Profile resolved by installed line kind | `:895-897` |
| Effective | Constants above drive capacity, cost, yield, shelf life | same |
| Settled | Not this stage | — |
| Repeatable | `MAX_PROCESSING_LINES = 6` | `:288` |

Verdict: **Pass**.

## Stage 2: Build and capital

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `build_processing_line` | `src/farmbench/tools/registry/value-added-processing.ts` |
| Reachable | Cash ≥ 4,500,000c, < 6 lines, not installed | `:739-760` |
| Effective | `ALREADY_INSTALLED` before posting; NAV-bearing structure | `:752` |
| Settled | One capital entry | `:739-790` |
| Repeatable | Repeat build refused | same |

Verdict: **Pass**.

## Stage 3: Batch processing and lot minting

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `process_value_added_batch` | `value-added-processing.ts:887` |
| Reachable | Matching milk lot, capacity, cash | `:894-1031` |
| Executed | Consumes lot, mints `processed_butter` `VAL-LOT-…`/`VAL-BATCH-…` | `:1050-1131` |
| Effective | Output `floor(kg × 0.045)`; no caller quantity/price | `:1011-1018` |
| Observable | Batch/cost/output/remaining data | `:1165-1188` |
| Repeatable | **No idempotency key** (F-02) | `:887-1190` |

Verdict: **Partial** (F-01 static grade, F-02 no idempotency).

## Stage 4: Shelf life and spoilage

| Gate | Evidence | Symbol |
|---|---|---|
| Night caller | `advanceProcessingNight` from the labour Night pass | `:1196`; `lat.md/finance-night.md#Night and work-order wiring` |
| Effective | 45-day life then `SHELF_LIFE_SPOILAGE_SHARE = 0.6` | `:294`, `:1230` |
| Settled | Cash-neutral `losses`/`inventory` write-down | `:1230-1261` |
| Repeatable | Spoiled batch not written down twice | `:1192-1195` |

Verdict: **Pass**.

## Stage 5: Sale gate and price authority

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `sell_direct`/`sell_product` | `market-channels.ts`; `markets.ts` |
| Effective | `finishedGoodPriceCentsPerKg` = 9,500c/kg; `finishedGoodSaleGate` | `:206`, `:625` |
| Caller proof | Caller prices ignored | `lat.md/crop-operations.md#Value-added processing` |
| Observable | Engine price in sale data | same |

Verdict: **Partial** (F-03 `sell_product` has no lot selector).

## Stage 6: Postharvest interaction

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `POSTHARVEST_LINES`, `processHarvestLot` | `src/farmbench/engine/postharvest.ts:46`, `:500` |
| Effective | **Raw grade/quality do not reach the butter batch** | `value-added-processing.ts:1120-1128` |
| Observable | 7-day graded life is separate from the 45-day butter life | `postharvest.ts:184` |

Verdict: **Partial** (F-04).

## Stage 7: Observation and alerts

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `get_value_added_status`, observation slices | `src/farmbench/tools/registry/value-added-processing.ts`; `observe.ts#buildObservation` |
| Effective | Capacity, batches, age, shelf life, pending-spoilage alert | `VALUE_ADDED_PENDING_EXPIRY_DAYS` in `observe-alerts.ts` |
| Read-only | Posts nothing | same |

Verdict: **Pass**.

## Stage 8: Failure modes and recovery

| Guard | Code | Source |
|---|---|---|
| Unknown line/lot | `UNKNOWN_ID` (ambiguous, F-05) | `:896-899` |
| No capacity | `CAPACITY_EXCEEDED` | `:960-970` |
| Too many batches | `RECORD_CAP_EXCEEDED` | `:972-974` |
| Insufficient cash | `INSUFFICIENT_FUNDS` | `:1029-1031` |
| No provenance | `NO_PROVENANCE` | `:1036-1038` |
| Stale graded lot | `EXPIRED_PRODUCT` | `:903-908` |
| Lien at sale | `SALE_REQUIRES_LIEN_RELEASE` | `lat.md/finance.md#Lender covenants and collateral` |

Verdict: **Partial** (F-05).

## Stage 9: Profit, invariants and repeatability

| Gate | Evidence | Symbol |
|---|---|---|
| NAV | Structure and finished lots counted once | `scoring.ts#computeNav` |
| Settled | Costs capitalised, spoilage written down | `:1086-1105`, `:1230` |
| Repeatable | **Not proven** — no 365-day run | — |

Verdict: **Not verifiable**. Economics are a projection, not a run result.
