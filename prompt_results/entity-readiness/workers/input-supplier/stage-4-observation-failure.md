# Input supplier stages 6-7: observation/alerts and failure modes

## Stage 6 - Observation and alerts

| Item | Evidence | Class |
| --- | --- | --- |
| `get_reputation` per-id read | `src/farmbench/tools/registry/community.ts:449` | source-verified |
| `order_input` response carries standing score/multiplier | `src/farmbench/engine/input-market.ts:991` | source-verified |
| `inputMarketObservation` exposes in-transit cash and seed shortage | `src/farmbench/engine/input-market.ts:1570` | source-verified |
| No supplier standing entry in `buildObservation` | `observe-views.ts` grep for `inputSupplier` found none | source-verified |
| Seed-shortage alert enables `order_input` | `src/farmbench/engine/input-market.ts:1555` | source-verified |

The standing band and next enabling tool are **not** disclosed in the observation tail. The agent must call `get_reputation` or place an order to see a standing change. This is a genuine gate miss (INS-01), so stage 6 is **partially functional**.

## Stage 7 - Failure modes and recovery

| Failure | Behaviour | Evidence | Class |
| --- | --- | --- | --- |
| Missing counterparty key | neutral fallback | `src/farmbench/engine/reputation.ts:144` | source-verified |
| Out-of-range standing | clamped 0..100 | `src/farmbench/engine/reputation.ts:494` | source-verified |
| Supplier does not offer category | `VALIDATION_ERROR` | `src/farmbench/engine/input-market.ts:623` | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` with required/available | `src/farmbench/engine/input-market.ts:839` | source-verified |
| Stock-out / strike | `STOCK_OUT` | `src/farmbench/engine/input-market.ts:694` | source-verified |
| Unknown order on cancel | `UNKNOWN_ORDER` | `src/farmbench/engine/input-market.ts:405` | source-verified |
| Caller-forged band | no tool accepts one | `src/farmbench/engine/input-market.ts:688` | source-verified |

Rejections are specific and non-destructive (state returned unchanged). Verdict: **fully functional**.
