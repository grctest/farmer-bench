# Stage 5 - Reputation consequences

Question: do the reputation writers record the right key, and does a later interaction read the updated standing?

## Verdict

Partially functional. The per-supplier key is written and later read by the quote and purchase paths, so the feedback loop closes. Two defects: the writer mirrors every delta onto the shared legacy key (INS-02), and standing is credited at placement and only partly docked on cancellation, a repeatable mint (NEW-01).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Single writer | `reputation.ts#recordInputSupplierStanding` lines 405-435 | source-verified | Pass |
| Per-id key written | `input_supplier:<id>` via `inputSupplierReputationKey` (381-385) | source-verified | Pass |
| Legacy key also written | Second `adjustReputation(..., COUNTERPARTY.inputSupplier, delta, ...)` at lines 428-434 | source-verified | **Fail - INS-02** |
| Later read uses per-id key | `getInputSupplierReputationScore` (387-396) -> `input-market.ts:686`, `market-input-quote.ts:76` | source-verified | Pass |
| Credit booked once per order | `input-supplier-standing.ts#inputSupplierSettlementKey` marker checked in `withSupplierSettlementStanding` (24-53) | source-verified | Pass (once, but at placement) |
| Credit timing | `input-market.ts#placeInputOrder` lines 976-994 (before delivery); `deliverDueInputOrders` credits nothing | source-verified | **Fail - NEW-01** |
| Cancellation dock | `input-market.ts#cancelInputOrder` lines 453-474: flat `-1` once per order, full refund for non-seed | source-verified | **Fail - NEW-01** (net +1 for orders >= 50,000c) |
| Neighbour writer (different entity) | `reputation.ts#recordCommunityReputation` 459-473 | source-verified | Pass |
| Processor writer (different entity) | `reputation.ts#recordWelfareReputation` 438-456 | source-verified | Pass |
| Landlord key (different entity) | `reputation.ts#landlordReputationKey` 173-189 | source-verified | Pass |

## Trace

`recordInputSupplierStanding` resolves the per-id key, seeds it from the existing per-id or legacy record, adjusts it, and - when an id was supplied - also adjusts the legacy `input_supplier` key by the same delta. Later reads prefer the per-id key, so the consequence loop works; but the legacy record accumulates every supplier's activity and `get_reputation` shows the duplicated movement, so a supplier B read falls back to a legacy score that supplier A's trading inflated.

The timing defect is more serious. `placeInputOrder` calls `withSupplierSettlementStanding` immediately after charging the prepaid amount, writing `input_supplier_settled:<orderId>` and a `+1` (or `+2` at 50,000c+). If the agent cancels before delivery, `cancelInputOrder` refunds the full amount for non-seed orders and docks exactly `-1`. For any non-seed order of 50,000c or more, the round trip is cash-neutral and nets `+1` standing; repeating it reaches the 100 cap, which lowers the service-fee multiplier to 0.95 and raises availability to 1.0. The design doc says the writer is "credited once per settled order and docked once on cancellation" (`lat.md/community-welfare.md` counterparty reputation), but the code credits at placement and docks less than it credited.

## Findings

- **NEW-01 (High)** - place-then-cancel mints supplier standing.
- **INS-02 (Low)** - dual-key mirror double-counts supplier activity.

See [findings-and-fixes.md](./findings-and-fixes.md).
