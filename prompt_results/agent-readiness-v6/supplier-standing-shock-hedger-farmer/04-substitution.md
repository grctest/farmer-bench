# Stage 4 — Substitution

**Question:** does an alternate product restore the capped shortfall once and cannot mint
extra inventory?

## Verdict

**Fail (SSH-01).** The "substitute" behaviour is an automatic recovery factor inside
`rationedSupplyQuantity`, not an alternate-product order flow; and the formula adds 50
percentage points rather than recovering 50% of the shortfall, which erases the cap for any
shock whose published substitute list is non-empty (e.g. `shock-fertilizer-spike`).
The "cannot mint extra inventory" half holds: recovery is bounded by the requested quantity
and delivered inventory equals the filled quantity. Runtime was not re-probed.

## Evidence matrix

| Gate | Status | Tool / symbol | Evidence class | Notes |
|---|---|---|---|---|
| Exposed | Partial | `get_input_market` returns `substitutes` per product and in each active shock record | source-verified | The substitute names are disclosed, but no tool lets the agent order an alternate SKU as a substitution. |
| Reachable | N/A | `order_input` accepts any catalog product with a `supplier_id`; `manure` (the only catalog substitute) has `supplier_id: null` and is a livestock product | source-verified | `order_input` refuses unknown suppliers with `UNKNOWN_ID`; manure is produced/applied rather than purchased. |
| Executed | Pass | `placeInputOrder` passes shock substitutes into `rationedSupplyQuantity` (`supply-shocks.ts:456` revalidation, `input-market.ts:734` order, `market-input-quote.ts:150` quote) | source-verified | Recovery happens automatically; no caller action records a substitute. |
| Effective | **Fail (SSH-01)** | `rationedSupplyQuantity` (`supply-shocks.ts:202-235`): `available = desired * min(1, rationingPct/100 + recovery/100)` | source-verified | `shock-fertilizer-spike` has `rationing_pct: 75`, `substitutes: ["manure"]`; 0.75 + 0.50 = 1.25 → capped at 1.0 → no shortfall. |
| Observable and recoverable | Partial | `get_input_market` returns `rationingPct`, `substitutes`, `available`; `order_input` returns `substituteUsed` | source-verified | `substituteUsed` is true whenever substitutes exist and recovery > 0, even with no shortfall. |
| Settled and durable | Pass | `fulfillable <= quantity`; delivered lot quantity = `fulfillable`; refund in `revalidateSupplyShockExposure` is bounded to the amount paid | source-verified | Cannot mint extra inventory; no double credit. |
| Repeatable and economical | Partial | Same helper on every quote/order; no one-time substitute token | source-verified | A second order recomputes the same provisional recovery, so the "restores once" semantics are not modelled. |

## Complete trace

| Layer | Exact source symbol | Detail | Evidence class |
|---|---|---|---|
| Public tool / action | `get_input_market` (`markets.ts:2530`), `order_input` (`inputs.ts:158`) | Substitutes appear in the board and in the order receipt. | source-verified |
| Exact schema | Read schema for `get_input_market`; `inputActionSchema('order_input')` | No substitute argument exists on either schema. | source-verified |
| Registration & availability predicate | `TOOL_REGISTRY` / `providerVisibleTools` / `availableToolsForState` | Both admitted; no substitution tool is registered. | source-verified |
| Handler | `inputMarketQuote` (`market-input-quote.ts:134-163`) and `placeInputOrder` (`input-market.ts:733-743`) | Each reads `supplyShockSubstitutes` and passes it to `rationedSupplyQuantity`. | source-verified |
| Engine mutation | `rationedSupplyQuantity` (`supply-shocks.ts:202`) returns `{availableQuantity, shortfallQuantity, substituteUsed}`; `placeInputOrder` converts to integer `fulfillable` and schedules that quantity | No inventory is created beyond `fulfillable`. | source-verified |
| Scheduler / Night caller | `revalidateSupplyShockExposure` (`supply-shocks.ts:392`) recomputes the same helper for in-flight orders when a new shock starts | Applies the same recovery to pre-existing scheduled deliveries and refunds the difference. | source-verified |
| Persisted state & invariants | `ScheduledItemState.quantity` and delivered `InventoryLotState.quantity`; shock `substitutes` validated by `assertSupplyShockRecord` (`invariants-advanced-systems.ts:1210`) | No separate substitution state or counter. | source-verified |
| Observation / alert | `get_input_market.products[].substitutes/rationingPct/available`; order data `substituteUsed` | Shock start notice points at `get_input_market`. | source-verified |
| Ledger / NAV settlement | Order charges `unitPriceCents * fulfillable`; refunds are only the prepaid difference in revalidation; `computeNav` (`scoring.ts:1141`) values the resulting lot at cost | No extra NAV from an unused shortfall. | source-verified |

## Findings touching this stage

- **SSH-01 (High)** — `rationedSupplyQuantity` over-recovers substitute-bearing shorts; no true alternate-SKU loop exists.

## Fixed-seed probe plan (not executed)

- Seed `shock-hedger-1`, ruleset `realism_v1`, standard opening farm, 365-day horizon.
- Would check: with `shock-fertilizer-spike` active, a 10,000-unit `fertilizer-n` order
  returns a non-zero shortfall (not a full fill); `substituteUsed` is true only when a
  shortfall exists; the delivered lot equals `fulfilledQuantity` and no more.
- **Not run** — no operator authorization for a dispatcher probe.
