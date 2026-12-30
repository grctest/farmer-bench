# 07 — Profit

Stage verdict: **Not established** (source-verified, no run).

No fixed-seed 365-day run was executed, so no persona profit is claimed. Source-derived mechanics: seed ordering is prepaid at full cost, delivered into inventory one morning later, consumed once at plant binding with a matching ledger transfer, and the resulting crop can be sold through the normal crop-sale gates. Early and late seed orders have the same unit price (no `price_index`, no seed shock). A cancelled seed order forfeits 10% of the prepaid total. Because no seed shock exists, "early" buying carries no price advantage and "late" buying carries no stock risk.

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| Entry | `order_input` (`inputs.ts:158`) → `placeInputOrder` (`input-market.ts:595`) | source-verified |
| Prepaid posting | `prepaid_expenses` debit / `cash` credit for the fill cost (`input-market.ts:915-940`) | source-verified |
| Delivery → inventory | `deliverDueInputOrders` posts `inventory` debit / `prepaid_expenses` credit (`input-market.ts:1081-1102`) | source-verified |
| Plant binding | `createPlantingWorkOrder` (`registry-work-order-planting.ts:1676,1734,1740`) gates `requireSeedInventoryForPlantOrder` and consumes once via `consumeSeedInventoryForPlantOrder`; queued orders defer to `runScheduler` (`scheduler/index.ts:1466-1530`) | source-verified |
| Seed expense | `postPlantingSeedExpense` (`registry-work-order-planting.ts:544-625`) posts `seed` debit / `inventory` credit at consumed value (or `cash` when provisional) | source-verified |
| Harvest / sale gates | unchanged crop pipeline; seed provenance flows via `seedLotId`/`variety` (out of scope beyond the link) | source-verified |
| NAV | `scoreFarmRun` includes `inventory` at basis (`scoring.ts:852`) and `prepaidExpenses` at par (`scoring.ts:911`); seed is never double counted because prepaid transfers to inventory | source-verified |
| Cancellation | `cancelInputOrder` (`input-market.ts:395`): refund = amount − `seedOrderCancellationFeeCents(amount,true)` = amount − round(amount×10%); debits `marketing` for the forfeit; `SEED_RESTOCKING_PCT = 0.1` (`specialty-contracts.ts:440`) | source-verified |
| Partial fill | `placeInputOrder` charges `costCents` on `fulfillable` only; no refund leg; the shortfall is simply not ordered | source-verified |
| Deposit readout | `seedOrderDepositCents` (`input-market.ts:313`) = `max(1, round(cost×0.1))`, reported in `depositCents`; the cancellation fee equals it for seed orders | source-verified |
| Observation | `INPUT_ETA_REVISED`, `INPUT_DELIVERY_LATE`, `INPUT_ORDER_CANCELLED`, `SEED_REFUGE_SHORTFALL` notices; `get_input_market` in-transit exposure | source-verified |
| Invariants | balanced ledger (`ledger.ts#postLedgerEntry`), cash = ledger cash (`invariants.ts:286`), unique order/lot ids (`invariants.ts:1462,1471`), positive integer scheduled amounts (`invariants-extra.ts:865`) | source-verified |
| Ledger/NAV | prepaid→inventory→seed expense; cancellation reclassifies the forfeited deposit to `marketing`; NAV carries prepaid at par, inventory at basis | source-verified |

### Order-to-settlement comparison (source-derived)

| Scenario | Cash | Prepaid/inventory | Net effect | Evidence class |
|---|---|---|---|---|
| Early order (day 1) | −cost | +cost prepaid, then inventory | Same unit price as late (seed `price_index` null) | source-verified |
| Late order (just before planting) | −cost | +cost prepaid | Same price; loses the safety buffer because no seed shock exists | source-verified |
| Short / partial fill | −fillCost | +fillCost | Charge only on filled quantity; no top-up penalty other than repeat ordering | source-verified |
| Cancelled seed order | +90% refund; −10% fee | prepaid cleared | 10% forfeit posted to `marketing`; supplier standing −1 | source-verified |
| Compliant dealer seed | −cost | +cost | Full fill after standing grows (neutral first order only 90%); 10% bulk discount on large orders | source-verified |

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass — order → deliver → bind → plant | source-verified |
| Executed | Pass (static) | source-verified |
| Effective | Partial — prepaid/inventory/NAV chain is coherent; no seed price risk to exploit | source-verified |
| Observable | Pass — ETA, fill, deposit, cancellation and shortage notices | source-verified |
| Settled/durable | Pass — ledger balanced, invariants cover order/lot ids and cash | source-verified |
| Repeatable/economical | Not established — no fixed-seed run; source shows flat seed price and 90% neutral fill | source-verified |

## Findings in this stage

- **SSR-01 (High, economics):** no seed supply shock or alternate supplier means the "buy early, hold buffer, reroute" strategy has no price or availability risk to price in.
- **SSR-11 (Low):** seed `price_index` is null on every seed product, so the seasonal/macro price timing that exists for other inputs is absent; early vs late ordering is economically identical.
- **SSR-04 (Medium):** the 90% neutral fill means the agent pays twice in round-count for the same seed; a single bulk order cannot fill the field in one call.
- **SSR-05 (Medium):** a caller that declares `refugeAcres` on a seed order can later fail specialty settlement on the harvest field's separate acreage denominator, losing the premium (source-verified).

No runtime probe was executed for this stage; profitability of the persona is not established.
