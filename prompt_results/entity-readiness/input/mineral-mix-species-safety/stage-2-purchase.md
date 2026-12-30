# Stage 2 — Purchase

## Scope

Each purchase posts one expense and creates a uniquely identified mineral lot; feeding it consumes the lot at most once.

## Verdict

Source-verified **Reachable / Executed**; runtime not re-probed.

`order_input` accepts both mineral SKUs and schedules a next-morning delivery. The order posts one prepaid-expense ledger pair and mints a unique `L-PO-######` lot id; the morning delivery moves prepaid expense to inventory. Feeding the lot through `manage_livestock action=minerals` consumes the lot quantity/value and records a chain-audit row. **Caveat (MIN-04):** the minerals handler reduces the lot's inventory value but posts no `feed` expense, so the mineral cost never enters the P&L (unlike Night feed expense).

## Evidence matrix

| # | Claim | Source | Evidence class | Result |
|---|---|---|---|---|
| 2.1 | Purchase is reachable on the public surface with a catalog product | `src/farmbench/tools/registry/inputs.ts:158` (`order_input`, order 51, no `available` gate) | source-verified | present |
| 2.2 | Order creates one ledger pair (prepaid_expenses debit / cash credit) | `src/farmbench/engine/input-market.ts#placeInputOrder` (595), ledger at 921-941 | source-verified | present |
| 2.3 | Delivery posts inventory debit / prepaid_expenses credit and mints the lot | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` (1041), ledger 1074-1091, inventory append 1093-1105 | source-verified | present |
| 2.4 | Lot id is unique and deterministic | `inventoryLotId = L-${orderId}`, `orderId = PO-${postings.length+1}` (`input-market.ts:851-853`) | source-verified | present |
| 2.5 | Cash check is enforced | `if (state.finance.cashCents < costCents) INSUFFICIENT_FUNDS` (`input-market.ts:839-849`) | source-verified | present |
| 2.6 | Feeding consumes the lot and records an audit row | `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (692), inventory reduction 731-739, `recordChainAudit` 878-885 / 814-821 | source-verified | present |
| 2.7 | A lot cannot be consumed beyond its remaining quantity | `quantityKg > lot.quantity → VALIDATION_ERROR` (`registry-livestock-followups.ts:717-726`) | source-verified | present |
| 2.8 | Consumption posts no `feed` expense | `mineralsFollowup` computes `valueCents` (728-731) and drops it; no `postLedgerEntry` on the clean path, only the vet bill on the poison path (790-800) | source-verified | caveat MIN-04 |
| 2.9 | Tested purchase-to-lot flow | `tests/unit/engine/chunk-t6-copper.test.ts:20-40` (stocked lots), `:166-200` | committed-artifact | pass on record |

## Complete trace

| Leg | Value |
|---|---|
| Public tool | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`) with `product: mineral-mix|sheep-mineral`, `quantity` (kg) |
| Handler | `order_input` invoke → `placeInputOrder` (`src/farmbench/engine/input-market.ts#placeInputOrder`, 595) |
| Mutation | `scheduled` gains an `input_delivery` item; `ledger` gains one posting; `finance.cashCents` updated |
| Night caller | Morning tick `deliverDueInputOrders` (`input-market.ts:1041`) called from the phase/delivery pipeline |
| Observation | `get_inventory` / `get_observation` show the delivered lot with id `L-PO-######` and value; `pendingInputs` shows the pre-delivery order |
| Ledger effect | Order: debit `prepaid_expenses` / credit `cash`. Delivery: debit `inventory` / credit `prepaid_expenses`. **No P&L expense is posted when the mineral is consumed (MIN-04).** |
| Exact symbols | `inputs.ts#inputsToolEntries` (155), `input-market.ts#placeInputOrder` (595), `input-market.ts#deliverDueInputOrders` (1041), `registry-livestock-followups.ts#mineralsFollowup` (692) |
| Evidence class | source-verified; committed-artifact tests; runtime not re-probed |

## Notes

- "One expense" in the prompt is, in the engine's ledger terms, one **prepaid expense** debit at order time, later capitalised into `inventory` at delivery. The engine never posts a `feed` expense for the minerals handler (MIN-04).
- `coop_standard` offers `feed` with `next_morning` delivery and bulk discounts at 10/25/50 units (`manifest.json:47-77`), so a 10 kg order ships the next morning and a 50 kg order earns the 10% tier.
- Stage-2 gate status: **Reachable / Executed** (source-complete; MIN-04 open).
