# Stage 6 — Caller-proof pricing at every outlet — flower grading line

**Stage verdict:** PASS (FG-01 resolved) (source-verified)

All outlets compute price from persisted grade/line state; cull is barred from florist outlets and has a dedicated disposal channel.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Register price | `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195-203` | source-verified | PASS — processed_* only. |
| Grade discounts | `engine/grade-discounts.ts:61-64 + market-sale-paths.ts:128-141` | source-verified | PASS — a>b>c. |
| Cull guard | `engine/direct-channels.ts:54-80 + market-channels.ts:536-551` | source-verified | PASS — FG-01 resolved. |
| Caller price keys | `market-channels.ts:691-699 / markets.ts:704-706` | source-verified | PASS — echoed ignored. |
| Standing bands | `market-channels.ts:928-947` | source-verified | PASS — price moves within published premium band. |

## Complete trace

1. Public tools: `sell_direct`, `sell_product`, specialty florist programmes.
2. Price authority: engine register plus persisted grade; no caller price argument is read.
3. Gates: cull rejected at non-cull channel with `UNACCEPTED_GRADE`; gate codes for withdrawal/expiry.
4. Observation: status discloses register price; realised price channel-derived.
5. Ledger: cash posts once per sale; buyer standing records.
6. Invariants: no caller can relabel a cull or set a price.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
