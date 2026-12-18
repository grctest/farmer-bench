# Gate 8 - Valued and refused correctly

Run identity: seed `1`, `standard`, `full`, `herd`, `baseline`, `standard`,
`pragmatist`, 365 days. No probe authorized.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_machine` (`machineId`; price-like args echoed as `ignoredArgs`), `list_machine_auction` (`machineId`, optional `reservePriceCents`), `settle_machine_auction` (`listingId`), `relist_machine_auction`; `pledge_collateral` for fuel lots (`lender.ts#lienSaleGuard`/fuel gate). |
| Registration/availability predicate | Registered `M/A/E`; sale refuses leased, liened and in-use machines. |
| Handler | `machinery.ts#sell_machine`; `machinery-auction.ts#auctionToolEntries`. |
| Engine mutation | Machine removed from `machinery.machines`; auction listing status `sold`/`not_sold`/`relisted`/`withdrawn`; cash/equipment/other_income/equipment_disposal_loss postings. |
| Scheduler/Night caller | Not Night-driven; operator actions. `closeMachineAuctionListings` runs from sale/settlement. |
| Persisted state | Machine condition/hours/age; listing reserve, realised price, relist cost. |
| Observation/alert | `saleQuoteCents`/`bookValueCents` in status; `NEEDS_RELIST`; `SALE_REQUIRES_LIEN_RELEASE`. |
| Recovery action | `release_lien`, `relist_machine_auction`, `cancel_work_order`. |
| Buyer/disposal gate | Engine quote only. No buyer can be talked into a higher price: `IGNORED_SELL_MACHINE_PRICE_KEYS` are echoed. Auction reserve is compared to the **gross** hammer, not net. |
| Ledger/NAV settlement | `auctionSettlement` charges 3% commission + 15,000c transport; sale posts cash debit and equipment credit at book value with gain/loss balancing; NAV drops the machine from the machinery bucket in the same write. |
| Exact source symbol | `machinery.ts#machineSaleQuoteCents`, `#realisticResaleValueCents`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#auctionMeetsReserve`; `machinery-auction.ts` lines 37-384. |
| Evidence class | source-verified |

## Required proof

- Damaged asset: hammer = `bookCents (full-condition basis) x condition/100 x
  hoursFactor x ageFactor x (1 + noise)`, so a worn high-hour machine realises
  below book at every draw. The direct sale uses
  `realisticResaleValueCents` (condition once, then hours/age appraisal, then
  the 25% haircut).
- Contaminated asset: diesel lots are refused at sale/collateral/insurance by
  `fuelLotOutletGate` when `fuelContaminationShare > 0`. Machines have no
  contamination field read by valuation.
- Leased: refused (`LEASED_MACHINE`); liened: refused
  (`SALE_REQUIRES_LIEN_RELEASE` with `release_lien`); in use: refused
  (`MACHINE_IN_USE`).
- No premium relabel: caller price keys are ignored and echoed; reserve cannot
  change the gross.
- Forced basis: NAV applies a 0.75 machinery haircut, so terminal liquidation
  is always below the holding mark for the same machines.
- Failed reserve posts the flat fee once and relisting charges nothing again.

## Gap

The shared fuel-lot gate is wired for `sale`, `collateral` and `insurance`, but
not for the `burn` outlet: `refuel`'s yard draw reads only the lot's persisted
grade, never its contamination. A contaminated diesel lot that is refused at
sale can still be burned in a machine (F-01-07), which is a softer outlet than
the gate claims.

## Verdict: PASS for machine outlets, PARTIAL for fuel-lot outlets
(source-verified)

Machine sale, auction and forced liquidation all consume the same condition
and hours truth and refuse in-use/leased/liened assets. The contaminated-fuel
burn bypass is the one outlet that does not consume the shared gate.
