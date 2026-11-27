# Stage 02 — Purchase and inventory — fertilizer-p2o5 / fertilizer-k2o

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Cash debited once | source-verified | input-market.ts:764-800 (insufficient-funds gate), ledger posting in same function |
| Integer units added to inventory | source-verified | input-market.ts:548-555, inventory lot creation |
| Lead time / delivery ETA | source-verified | input-market.ts:576-583 (`leadDays`), tool description inputs.ts:145 |
| Rejected purchase posts nothing | source-verified | all rejection returns use unchanged `state` |

## Trace

- `order_input` (inputs.ts:140-468) resolves catalog product + supplier, validates variety/seed-lot options (non-seed products reject seed-only args, :340-352), COD rating, then calls `placeInputOrder`.
- `placeInputOrder` validates integer quantity (:548-555), supplier category (:557-567), stock/rationing (:600-683), derives price (:685-735), checks cash (:764-771) and returns `INSUFFICIENT_FUNDS` with no state change on failure.
- Delivery is next-morning for `coop_standard`; inventory arrives on the delivery tick, and the tool reports `dueDay/dueYearIndex/etaTick`. A plant order before delivery cannot consume the lot.
- `cancel_input_order` (inputs.ts:472-491) refunds from state-derived price; it is a distinct recovery path.

No runtime probe.
