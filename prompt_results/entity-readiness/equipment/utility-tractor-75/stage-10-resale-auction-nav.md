# Stage 10 — Resale, auction and NAV — Utility tractor (75 hp)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: resale helpers | `engine/machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477` |
| source-verified: auction gross, commission 3%, transport 15,000¢ | `engine/machinery.ts#auctionRealisedGrossCents:1560`, `#auctionSettlement:1711`, `#AUCTION_COMMISSION_RATE:1427`, `#AUCTION_TRANSPORT_CENTS:1429` |
| source-verified: 4%/yr depreciation to 0.4 floor, ±10% noise | `engine/machinery.ts:1431,1441-1443` |
| source-verified: 7,500¢ fee posted at failed settlement, relist free | `tools/registry/machinery-auction.ts:221-270,369-465` |
| source-verified: lien-release gate | `tools/registry/machinery-auction.ts` |

## Full implementation trace

**Public tool/action.** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`tools/registry/machinery-auction.ts#auctionToolEntries`).

**Registration/availability.** Sale and auction are phase-gated and honour the lien-release gate; no buyer supplies a price.

**Handler → engine mutation.** `resaleValueAtCondition` uses condition only; `realisticResaleValueCents` adds hours. `auctionRealisedGrossCents` depreciates ~4%/yr to a 0.4 floor and applies ±10% market-day noise from the `machinery.auction` stream; `auctionSettlement` nets 3% commission and 15,000¢ transport. A failed reserve posts the 7,500¢ fee once at `settle_machine_auction`, after which `relist_machine_auction` charges nothing extra (a documented timing nuance, economically equivalent to a per-relist fee).

**Scheduler/Night.** No asynchronous settlement; cash and receivable post synchronously.

**Persisted state/invariants.** Integer cents; NAV debits true cost/proceeds once; no compounding from a low resale basis.

**Observation/alert.** Tool descriptions disclose the fee timing and lien gate.

**Ledger/NAV/settlement.** Cash and NAV post once per sale event.

## Conclusion

Resale/auction paths are caller-proof and NAV-safe. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
