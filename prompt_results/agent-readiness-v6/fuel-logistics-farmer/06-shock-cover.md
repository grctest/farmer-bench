# Stage 6 - Shock cover

Source-only: no probe. Claims **source-verified**.

| Path | Source | Detail |
| --- | --- | --- |
| Price multiplier (live) | `supply-shocks.ts#supplyShockPriceMultiplier` called by `dieselQuoteCentsPerL` (`machinery.ts:1504`) | Active `fuel` shocks multiply the diesel base; result floored at 1 (a shock can raise, never discount). |
| Rationing (live for input orders) | `supply-shocks.ts#rationedSupplyQuantity` called by `input-market.ts` order path; `supplyShockRationingPct` takes the tightest active cap. | `order_input` for diesel is rationed.
| Rationing for refuel | **Not called** in `refuel`/`orderYardFuel`/`scheduleFuelDelivery` (FG-2) | The yard path can order any litres up to the 2,000 L tank during a rationing shock. |
| Quotes | `get_input_market` quote derivation applies shocks and reports `shockIds`; `refuel` data reports the quoted per-litre effective cost. | Observable. |
| Deliveries | A partial input order delivers the rationed quantity; the refuel delivery is never partial. | - |
| Inventory bridges a shock | Yard stock is burned before any new purchase; the agent can fill before a forecast shock. | Yes. |
| Rejected/partial orders do not consume cash without fuel | `order_input` partial fill posts only the filled amount; `refuel` posts prepaid only when the delivery is scheduled (and refuses outside the horizon). | Yes, except FG-3's cash authority. |

Evidence matrix: Exposed pass, Reachable pass, Executed partial (two purchase paths, one rationed), Effective partial, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **partially functional** - shock pricing is shared, but rationing is enforceable on only one of the two diesel purchase paths.
