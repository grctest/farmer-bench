# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_product` (productId, quantity, outlet, animalIds), `sell_machine`, `list_machine_auction`/`settle_machine_auction`, `pledge_collateral`. |
| Registration and availability predicate | Milk sale needs a milk lot; machine sale needs an owned, unleased, unliened machine; alternate outlets are the six names in `MILK_ALTERNATE_OUTLETS`. |
| Handler | `registry-livestock-sales.ts#sellLivestockProduct`; `dairy-operations.ts#milkOutletBlock`, `#milkGrade`, `#milkSettlementMultiplier`, `#blendMilkSettlementMultiplier`; `machinery.ts#machineSaleQuoteCents`, `#auctionSettlement`; `lender.ts#lienSaleGuard`. |
| Engine mutation | Milk settlement removes inventory at book value and posts proceeds against it; a refusal returns without removing the lot. Machine sale removes the machine and books proceeds/book value. |
| Scheduler/Night caller | Night writes the tank temperature and SCC the gate reads. |
| Persisted state | Milk lot frozen `milkFatPct/milkProteinPct/scc/grade/netPriceMultiplier`; herd `tankTempC`, `scc`; machine condition/resale. |
| Observation/alert | Refusal data carries block reason, temperature, SCC, enabling tool, ignored args; success data carries grade and multipliers. |
| Recovery action | Cool the tank, treat mastitis, clear hold, clean the spill, re-test. |
| Buyer/disposal outlet | Processor and all six alternate outlets run the same `milkOutletBlock` when a dairy herd exists; alternate payable is capped at 1.0 while the processor can reach 1.25. Machine outlets are `sell_machine` and auction. |
| Ledger/NAV settlement | Processor sale debits cash and credits inventory book plus margin; alternate outlets settle through the same lot gate; machine sale posts cash against equipment book value with gain/loss. |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Correct parts, verified:

- Caller-supplied grade, premium, SCC, price, buyer and outlet overrides are echoed in `ignoredArgs`, never applied (`MILK_OUTLET_OVERRIDE_KEYS`, `ignoredLotOutletArgs`).
- Donation, feed diversion, custom slaughter, insurance, salvage and collateral all map onto the same shared lot gate; they cannot pick a softer gate than the processor.
- The lot's frozen SCC/component multiplier is blended over the lots actually sold, so a later herd spike does not reprice an already checked shipment.
- Machine resale prices from persisted condition/hours/age through `machineSaleQuoteCents` and `auctionSettlement`; caller price keys are ignored and a lien blocks the sale.

Bypass found (FB-10-01): the whole milk-quality and lot-quarantine block is guarded by `productId === 'milk' && welfareHerds.length > 0`. `welfareHerds` is the live herd list for the product species. If the dairy herd is sold or dies, stored milk settles at the catalog base with no SCC discount, no dump share, no spoilage share, and no lot-quarantine check (only the first lot is checked even when a herd exists). Selling the herd therefore launders a low-grade or quarantined milk lot through the same outlet that would have discounted or refused it while the herd was alive. The milk-lot stamps already persisted at collection are sufficient to close this; the gate should not depend on a live herd.
