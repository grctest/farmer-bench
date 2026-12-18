# Stage 5 — Culling and replacement (sell/auction, send_to_processing, processor queues)

**Stage verdict:** Fully functional for sale-gate parity and state-derived pricing. All live-animal and product outlets funnel through the authoritative gate; caller prices are ignored and echoed; genetics premium/discount is applied on the auction outlet (though not on flat cull quotes — noted as Low). Evidence: source-verified + historical (BG-17).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `sell_product`, `send_to_processing` in `LIVESTOCK_ONLY_TOOLS` (`registry.ts:1041–1051`); `manage_livestock action=sell` and depth `action=auction`; `cull_livestock` (`animal-care.ts#animalCareToolEntries`); `marketsToolEntries` (`registry/markets.ts`). **source-verified** |
| Exposed (schema) | Partial | Exported `manage_livestock` schema lacks `herd_id` (BG-C1), which also blocks targeting a cull/auction on a multi-herd farm. `send_to_processing`, `cull_livestock`, `sell_product` schemas carry `herd_id`, `headCount`, ignore-price keys. **committed-artifact + source-verified** |
| Reachable | Pass | Sales need a herd with head; `auction` checks `headCount` integer, `<= herd.head`, and gate; `send_to_processing` requires species/product compatibility and processor capacity (`markets.ts` 1500–1565). **source-verified** |
| Executed | Pass | `livestockSaleGate` called at `registry-livestock-depth.ts:285`, `registry-livestock-sales.ts:419,1392`, `registry/animal-care.ts:1283`, `registry/markets.ts:1533`. **source-verified** |
| Effective | Pass | `removeHeadAndValue` / `removeHead` retire head and book value; processor slot ledger (`processorSlotLedgerKey`) refuses over-capacity before value removal; proceeds posted to `livestock_sales`/`cash`. **source-verified, documented in `lat.md/scoring.md#Settlement trust boundaries`** |
| Observable/recoverable | Pass | Gate codes and enabling tools published: `STANDSTILL_BLOCK`→`manage_livestock action:standstill_status`, `CERTIFICATE_REQUIRED`→`...action:movement`, `DEADSTOCK_NOT_SALEABLE`→`...action:depopulate`, withdrawal codes→inspect (`livestock-sale-gate.ts#livestockSaleEnablingTool` 124–137). `get_cull_quote`, `get_auction_quote` provide read-only quotes. **source-verified** |
| Settled/durable | Pass | Cash/inventory posted once; `livestockSaleGate` evasion fine posted once per movement id via `livestockEvasionFines` (437–443). **source-verified** |
| Repeatable/economical | Pass | Gate is fail-closed and re-runnable; retired animal ids cannot be resold (`saleGateForHerd` scope check). |

## Complete trace

- **Public tool / action / schema:** `manage_livestock action=sell|auction`; `cull_livestock`; `sell_product`; `send_to_processing`; `get_cull_quote`, `get_auction_quote`.
- **Registration / availability:** tool entries as above; `sell_product` also admitted for processed/value-added inventory on a no-livestock farm (`registry.ts#availableToolsForState` 1077). **source-verified**
- **Handler:** `registry-livestock.ts#sellLivestock` (via `liveSaleListedPriceCentsPerHead` 2531–2580, `cullQuoteForHerd` 2587+), `registry-livestock-depth.ts#manageLivestockDepth` auction branch (269+), `registry-livestock-sales.ts#sellLivestockProduct`, `registry/animal-care.ts` cull branch (1050+), `registry/markets.ts#send_to_processing` (1533+).
- **Engine mutation:** `livestockSaleGate` (`livestock-sale-gate.ts#livestockSaleGate` 471–755) checks, in order: clinical sickness → arrival standstill → quarantine (herd, bought-in, material vector) → standstill/control zone → withdrawal (`saleGateForHerd`) → deadstock → movement certificate → broiler maturity. `defaultCullPriceCentsPerHead` (`livestock-breeding.ts#defaultCullPriceCentsPerHead` 145–164) uses state weight/condition; `cullValueCents` condition factor `0.6+(condition-1)/4*0.4` (line 105). **source-verified**
- **Scheduler / Night caller:** `settleDueProcessing` and Night pickup operate on persisted due date with crop-year rollover (`lat.md/tool-plumbing.md#Livestock sales and processing`). **documented / source-linked**
- **Persisted state / invariants:** `herd.head`, `herd.valueCents`, `herd.movements`, `herd.treatments`, `herd.individuals`, `state.inventory` lots, `livestockEvasionFines`. **source-verified**
- **Observation / alert:** withdrawal cause view names blocking treatment and days remaining; gate refusal codes are registered and classified (`lat.md/tool-catalog.md` + `error-model`). **source-verified**
- **Ledger / NAV settlement:** sale proceeds vs removed book value via `livestockSaleBookValueEntries`/`removeHeadAndValue`; caller price keys ignored and echoed (`animal-care.ts:1057–1066`; `markets.ts:1726–1736`). **source-verified**
- **Evidence class:** source-verified; BG-17 resolution historical.

## Notes

- BG-17 (resolved since prior audit): public sales now funnel through the single `livestockSaleGate` rather than a divergent handler; the cull path forwards `DEADSTOCK_REJECTION_CODE` = `DEADSTOCK_NOT_SALEABLE`. **historical + source-verified**
- Genetics premium/discount is consumed only by the auction path (`registry-livestock-depth.ts#auctionBookValueCentsPerHead` 167, 337 via `geneticsBookValueAdjustment`), not by flat cull quotes or processor payouts — BG-L2 (Low). It is a species-wide average across active ledger records, not per-herd, so improving one herd lifts the premium for every herd of that species. **source-verified**
- Caller-supplied `distanceToInfectedPremisesMiles` is read by the gate (`livestock-sale-gate.ts:605`) and can influence standstill/control-zone checks; however a zero/near distance still lands inside the standstill radius and a poultry flock with an unresolved distance fails closed (633–645), so it is not a practical free-move bypass. Not raised as a finding. **source-verified**
