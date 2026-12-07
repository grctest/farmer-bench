# Stage 2: Acquisition

Ordering seed, fertilizer, lime and crop protection, and ensuring undelivered input cannot be silently planted.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified (doc) | `order_input`, `get_input_market`. |
| Reachable | Partial | Cash/deposits and bulk rules; not re-traced. |
| Executed | Verified (symbol) | Seed is consumed at dispatch, not proposal: `engine/scheduler/index.ts:1329-1384` calls `consumeSeedInventoryForPlantOrder`; a shortage leaves the order queued with `order_input` recovery (`:1352-1353`). |
| Effective | Partial | Committed-artifact note says CRO-04 resolved: proposed orders no longer consume seed before binding. |
| Observable | Verified | Queued-order reason names `order_input`. |
| Settled | Partial | Seed expense posted once on first bind (`:1360-1379`). |
| Repeatable | Partial | Delivery lead times bound cycles. |

## Trace

- Public tool/action: `order_input`, `get_input_market`.
- Registration/availability: input-market group.
- Handler: input order handler; `engine/input-market.ts#consumeSeedInventoryForPlantOrder`.
- Engine mutation: pending deliveries → inventory.
- Scheduler/Night caller: scheduler consumes seed when a planting order binds.
- Persisted state/invariants: inventory lots, pending inputs.
- Observation/alert: `pendingInputs`, queued-order reason.
- Ledger/NAV: seed expense to seed/cash or seed/inventory.
- Source symbol: `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`.
- Evidence class: source-verified (dispatch consumption).

## Verdict

Partially functional. The important property — planting cannot consume undelivered seed because consumption happens at dispatch with a queued fallback — is verified in source.
