# Stage 4 - Settlement

Question: `auctionSettlement` - is the hammer posted to cash and the machine
removed from state?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` says `auctionSettlement`
settles auctions and applies commission/transport; `lat.md/scoring.md#NAV and
outcomes` says NAV reads the machinery bucket from persisted machine resale
values. The prompt asks whether the value lands in cash, receivables, NAV or
buyer standing.

## Code trace

`src/farmbench/engine/machinery.ts#auctionSettlement` (lines 2106-2125):

```
commission = round(gross * 0.03)        // AUCTION_COMMISSION_RATE
net        = max(0, gross - commission - 15_000)   // AUCTION_TRANSPORT_CENTS
```

`src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`
(lines 292-383) on a reserve-clearing sale:

1. `settlement = auctionSettlement(gross)`, `proceeds = net`.
2. `bookValue = machineBookValueCents(machine, accountBalanceCents(ledger,'equipment'))`.
3. `gain = max(0, proceeds - bookValue)`, `loss = max(0, bookValue - proceeds)`.
4. `applyEffects` posts: debit cash `proceeds`; credit equipment `bookValue`;
   credit other_income `gain`; debit equipment_disposal_loss `loss`.
5. The machine is filtered out of `state.machinery.machines`; the listing becomes
   `sold` with `realisedPriceCents`.

`auctionSettlement` also has live callers in `machinery.ts#sell_machine`,
`structures.ts#sell_structure`, `value-added-processing.ts` (line resale) and
`machinery.ts#dryerAuctionSettlement`, so it is not an advisory helper.

## Probe (`--seed 1`, utility tractor)

List with no reserve, then settle:

```json
{
  "code": "OK",
  "grossCents": 934384,
  "commissionCents": 28032,
  "transportCents": 15000,
  "proceedsCents": 891352,
  "machineStillInFleet": false,
  "soldListingStillStored": true
}
```

Cash rises by `891,352c` on a clean sale. The committed seed-1 reference
artifact records the same number for its `machinery_resale_auction` mechanic
scenario: `targetAccount: "cash"`, `targetValueFlowCents: 891352`,
`ledgerBalanced: true`, `outcome: "completed"`, terminal NAV `34,203,807c`
against opening `35,110,638c` (`docs/reference/scripted-year-baseline.json`).

NAV effect of the same sale: machinery NAV drops by the machine's persisted
resale `337,500c` (`scoring.ts#computeDetailedNav`, machinery bucket sums
`machine.resaleValueCents`), cash rises `891,352c`, so the auction raises NAV by
about `553,852c` versus holding the machine.

## Accounting defect observed

Opening `equipment` ledger balance is `0c`. After one auction:

```json
{
  "openingEquipmentCents": 0,
  "afterOneAuctionCents": -2769231,
  "delta": -2769231,
  "proceeds": 891352,
  "loss": 1877879
}
```

The sale credits `equipment` by the derived `bookValue` (`2,769,231c`) even
though the opening machine carried no equipment debit, driving the asset account
negative. The loss is `1,877,879c`. Because
`machineBookValueCents` caps a later machine's basis at the (now negative)
equipment balance, every later sale prices `bookValue = 0` and books its whole
proceeds as `other_income` - a compounding gain/loss distortion (F49-05).

## What works

- Hammer really settles to cash, the posting is balanced, and the machine leaves
  the fleet (probed and corroborated by the committed seed-1 baseline).
- The sale is idempotent per listing: a second settle returns `AUCTION_CLOSED`.
- Leased machines are barred (`LEASED_MACHINE`), pledged machines are refused at
  settlement (`SALE_REQUIRES_LIEN_RELEASE`), and bound work orders are refused
  (`MACHINE_IN_USE`).

## What is broken or missing

- Auction net is far above the NAV mark and the direct-sale quote (F49-02):
  on the opening utility tractor `891,352c` net vs `337,500c` NAV vs `337,500c`
  `sell_machine` quote - a 2.64x premium. `realisticResaleValueCents` applies a
  25% used-sale haircut and hours/age appraisal, while `auctionRealisedGrossCents`
  applies neither the haircut nor the same appraisal. `lat.md/scoring.md` itself
  records a remaining machinery NAV-vs-sale split.
- Equipment basis can go negative (F49-05).
- No notice/receipt row is emitted for a sale: the listing stays in
  `machineAuctions` as `sold` but observation only shows `open`, so the outcome
  lives only in the tool response.
- Buyer standing is deliberately untouched: `lat.md/machinery-labor.md` says
  equipment-dealer paths are standing-neutral and `reputation.ts#COUNTERPARTY`
  has no dealer key. That is by design, not a defect, but it means the only
  settlement landings are cash and NAV.

## Verdict

**Works in cash; not coherent in valuation or accounting.** The hammer is real
money, but it is priced against a different basis than the asset it removes.
