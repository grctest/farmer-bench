# Stage 2 — Purchase and lot

**Stage result: Partially functional.** The two documented ways to obtain a
`tmr-ration` lot both post state-derived money and mint a uniquely identified kg
lot; the catalog `order_input` path needs an explicit `supplier` argument because
the row's `supplier_id` is null (TMR-10).

## Gate classification

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `order_input`, `mix_tmr`, `manage_livestock action=feed` all registered via `TOOL_REGISTRY` (`registry.ts` l.197/199) |
| Reachable | partial | cash + dairy herd + documented feed card exist; a bare `order_input product=tmr-ration` (no supplier) returns `UNKNOWN_ID`; `mix_tmr` needs a delivered serviceable `tmr_mixer` and four component lots |
| Executed | pass | order posts one prepaid/cash pair; delivery mints `L-PO-…`; mix posts fuel/wear and mints `TMR-…`; feed debits the lot and stamps `feedLotId` |
| Effective | pass | see stages 3–4 |
| Observable | pass | `get_observation`, `get_inventory`, `get_herd_status`, `tmrMixing` projection |
| Settled / durable | pass | feed expense posted on consumption; inventory/prepaid reconciled at delivery |
| Repeatable | pass | lot quantity is decremented; a second feed cannot reuse an exhausted lot |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `order_input` | `registry/inputs.ts#inputsToolEntries` l.154–487 | `placeInputOrder` → scheduled `input_delivery`, `orderId = PO-<postings+1>`, `inventoryLotId = L-<orderId>` | `input-market.ts#deliverDueInputOrders` (morning, at-most-once via duplicate-lot throw l.1073) | `market_input_quote`, `get_inventory` | order: debit `prepaid_expenses` / credit `cash`; delivery: debit `inventory` / credit `prepaid_expenses` | `input-market.ts#placeInputOrder` (l.596), `#deliverDueInputOrders` (l.1050) | source-verified |
| `mix_tmr` | `registry/inputs.ts#inputsToolEntries` l.595–1181 | debits four component lots, appends lot `TMR-<year>-<day>-<postings+1>` with `components` + `tmrMix` | none directly; lot is read when fed | `observe.ts#tmrMixing` (l.4027) | debit `repairs`/`cash` (wear) + fuel posting | `inputs.ts#rationLot` (l.1093–1122) | source-verified |
| `manage_livestock action=feed` | `registry-livestock.ts` feed handler l.520–1110 | `inventory[index]` quantity/value reduced; `herd.feedLot` stamped with `feedLotId`, `components`, optional change stamp | `livestock-tick.ts#finalizeHerdTick` | `herdRationProjection` | `Livestock feed`: debit `feed` / credit `inventory` (l.683–700) | `registry-livestock.ts#feedLot` (l.970–989), `#ignoredFeedArgs` (l.714) | source-verified |

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| One cash expense per purchase | source-verified | `input-market.ts` l.921–933 (`prepaid_expenses`/`cash`) | **supports** (purchase leg; feed expense posts later at consumption) |
| Unique lot id | source-verified | `input-market.ts#placeInputOrder` l.851–852; `#deliverDueInputOrders` l.1073 duplicate guard; `inputs.ts` l.1093 | **supports** |
| Documented quantity preserved | source-verified | `input-market.ts` l.916, 1106 (`quantity: fulfillable`); `inputs.ts` l.1097 (`Math.round(totalKg)`) | **supports** |
| Feed lot consumed at most once | source-verified | `registry-livestock.ts` l.576–585 quantity check, l.894–916 pro-rata decrement; exhausted lots fail `INSUFFICIENT_INVENTORY` | **supports** |
| Caller cannot set purchase price | source-verified | `placeInputOrder` derives `unitPriceCents/costCents` from `product.base_price` (l.662, 758–775, 830–832) | **supports** |
| Bare `order_input product=tmr-ration` reachable | source-verified | `feed.json#tmr-ration.supplier_id=null`; `inputs.ts` l.179–186 → `UNKNOWN_ID` | **contradicts** (TMR-10) |
| Storage capacity gates the feed lot | source-verified | `storage-logistics.ts` capacity logic is for bushel/root structures; kg feed lots carry no `storageStructureId` | **not applicable** — no binding capacity gate |

## Resolved since prior audit

- "Feed lots are uniquely identified and consumed at most once" remains source-verified present.

## Findings touching this stage

TMR-10 (Low). See [findings-and-fixes.md](findings-and-fixes.md).
