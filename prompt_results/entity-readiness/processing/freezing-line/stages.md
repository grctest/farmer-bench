# Stage gate summary — freezing line

Overall verdict: **Partially functional**. Runtime not re-probed.

| # | Stage | Gate result | Notes |
|---|---|---|---|
| 1 | Identity and line profile | Pass (source) | `freezing` profile matches prompt; `MAX_PROCESSING_LINES = 6`; profile published by status and observation |
| 2 | Build and capital | Pass, with state defect | capital debited once, `ALREADY_INSTALLED` guard, NAV structure; `lineHighWater` is lost by the next batch (FRZ-01) |
| 3 | Batch processing and lot minting | Pass, with defects | real raw conversion, 0.97 yield, `VAL-LOT-*`/`VAL-BATCH-*`; no idempotency key (FRZ-03), silent `quantity` ignore (FRZ-09) |
| 4 | Shelf life and spoilage | Pass, with friction | Night 0.6 haircut is cash-neutral and single-shot; expiry-day disposal precondition mismatch (FRZ-07), unreachable cold-storage multiplier (FRZ-11) |
| 5 | Sale gate and price authority | Partial | register price and gate callers are caller-proof; `sell_product` ignores non-flower finished grade (FRZ-02), no lot selector (FRZ-04), wrong recovery tool (FRZ-08) |
| 6 | Postharvest interaction | Pass (source) | postharvest grades/premium feed the batch; postharvest line id reuse can crash (FRZ-12) |
| 7 | Observation and alerts | Partial | status/observation expose capacity, age, shelf life and price; stale deadline mirrors (FRZ-06) |
| 8 | Failure modes and recovery | Partial | most refusals are specific and non-destructive; duplicate batch is possible across rounds (FRZ-03); line condition has no gate (FRZ-05) |
| 9 | Profit, invariants and repeatability | Source-derived | arithmetic positive, NAV counts line once, second season persists; economics not runtime-probed |

Severity legend: Critical (core-loop blocker / state corruption / harness crash / money mint),
High, Medium, Low. See [findings-and-fixes.md](findings-and-fixes.md) for the full list.
