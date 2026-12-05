# Stage 4 — Substitution

Gate: an alternate product restores the capped shortfall once, cannot mint extra
inventory. Verdict: **PARTIAL/FAIL** (no over-delivery beyond the requested quantity,
but the "substitute" is phantom units of the same scarce product — SUP-05).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `get_input_market` publishes `substitutes` names per product; `order_input` result publishes `substituteUsed`; no tool orders a named substitute as such |
| Registration / availability | Quote/order handlers pass `supplyShockSubstitutes(active, category)` into the rationing helper when non-empty |
| Handler | `placeInputOrder` (`input-market.ts:716`) and `revalidateSupplyShockExposure` (`supply-shocks.ts:430`) |
| Engine mutation | `rationedSupplyQuantity` (`supply-shocks.ts:200`): `recovery = substitutes.length>0 ? 50 : 0`; `available = desired * min(1, rationingPct/100 + recovery/100)`. The extra quantity is scheduled/delivered **as the original `productId`** (single scheduled item, `input-market.ts:889`) at the original product's shocked price — no substitute lot, product, or price delta exists anywhere |
| Scheduler / Night caller | Same helper in shock revalidation of already-scheduled orders (`supply-shocks.ts:431`), with proportional refund of the removed quantity |
| Persisted state / invariants | One scheduled item per order; delivery mints one inventory lot of the ordered product (`deliverDueInputOrders:1080`) |
| Observation | `substituteUsed:true`, `shortfallQuantity` in helper result; quote `substitutes` list |
| Ledger / NAV | Charged once for fulfilled (incl. "recovered") quantity at the scarce product's price |
| Exact symbols | `rationedSupplyQuantity`, `supplyShockSubstitutes`, `revalidateSupplyShockExposure` |

**Reality:** substitution never delivers an alternate product; listing substitute names
in catalog shock definitions silently raises same-product availability by up to 50% of
the request (capped at the request, so no minting beyond desired quantity — the one
gate that holds).
