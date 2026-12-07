# Stage 7: Failure modes and recovery

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Failure | Rejection | Non-destructive? | Class |
|---|---|---|---|
| Unknown field | `UNKNOWN_FIELD` ([[../../../src/farmbench/engine/soil-amendments.ts]]:232-234) | Yes | source-verified |
| Out of window | `OUT_OF_WINDOW` (soil-amendments.ts:235-237) | Yes | source-verified |
| Unknown product | `UNKNOWN_PRODUCT` (soil-amendments.ts:243-245; tool 31-33) | Yes | source-verified |
| Record cap | `RECORD_CAP_EXCEEDED` (soil-amendments.ts:247-249) | Yes | source-verified |
| Missing inventory | `MISSING_INVENTORY` exists (soil-amendments.ts:290-292) but the public tool never passes `requireInventory` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:34-39) | Unreachable | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` (soil-amendments.ts:298-300) | Yes, before ledger | source-verified |
| Caller-forged price/rate | No price/rate args; the per-acre price is catalog and the record is per field (soil-amendments.ts:239-245, 276-278) | n/a | source-verified |
| Duplicate application | Same-day repeat is an idempotent `OK`/0-cost ack (soil-amendments.ts:253-262); a later-day repeat is a new stacked record (penalized at the third) | Safe | source-verified |

## Trace

All checks precede the ledger write (soil-amendments.ts:318); a refused call returns the original `state` (tool 42).

## Stage verdict

**Partial.** Rejections are specific and non-destructive, but `MISSING_INVENTORY` cannot be reached from the public tool, so the inventory failure mode is not actually exercised (C-1).
