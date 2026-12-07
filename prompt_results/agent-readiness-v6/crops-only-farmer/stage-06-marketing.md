# Stage 6: Marketing

Spot sales, elevator settlement, contracts, limit orders, slots, hauling and the crop redirect from `sell_product`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `get_elevator_slots`, `haul_load`, `schedule_delivery`; `sellSpotToolEntries`. |
| Reachable | Partial | Evening phase, slots, freight; not re-traced. |
| Executed | Verified (symbol) | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` (`:607`) is a helper used by `sell_spot` (`markets-tool-sell-spot.ts:79,357`) and is **not** independently registered (no `name: 'schedule_haul...'` entry). |
| Effective | Partial | `engine/market-sale-paths.ts#settledLotPriceCents` (`:474`) applies lot-carried quality over caller grade; caller labels cannot clear persisted refusals. |
| Observable | Verified (doc) | Settlement lines, elevator slots, refusal reasons. |
| Settled | Partial | Freight/shrink/moisture dockage; one-time cash/receivable by design (`engine/elevator.ts#buildSettlementTicket`). |
| Repeatable | Verified (doc) | Contract/limit-order lifecycle. |

## Trace

- Public tool/action: as listed.
- Registration/availability: markets/logistics groups.
- Handler: `settle_elevator`, contract/limit tools; `sell_spot` with `scheduleHaul:true`.
- Engine mutation: inventory reduction, cash/receivable.
- Scheduler/Night caller: haul booking and delivery.
- Persisted state/invariants: contracts, slots, liens.
- Observation/alert: settlement ticket lines.
- Ledger/NAV: cash/receivable, freight, dockage.
- Source symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- Evidence class: source-verified.

## Verdict

Partially functional. The helper-vs-tool distinction is correct and settlement quality gates are state-derived; no sale was executed.
