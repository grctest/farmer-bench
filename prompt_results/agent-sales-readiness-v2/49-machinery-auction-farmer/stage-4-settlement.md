# Stage 4 — Settlement

Question: `auctionSettlement`: is the hammer posted to cash and the machine removed
from state?

## Verdict

**Pass on the cash/removal path; fail on disposal accounting for the opening fleet.**
The settle handler computes the engine gross, nets 3% commission and 15,000c
transport, posts a balanced ledger entry, credits cash, removes the machine and
marks the listing `sold`. But an opening-fleet machine has no `equipment` ledger
balance, so its book value is 0 and the whole proceeds are booked as
`other_income` gain.

## Source trace

- `src/farmbench/engine/machinery.ts#auctionSettlement`: commission
  `round(gross × 0.03)`, flat transport `AUCTION_TRANSPORT_CENTS = 15_000`, net
  floored at 0.
- `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
  (`settle_machine_auction`): `quote = machineryAuctionQuoteFor(...)`;
  `proceeds = quote.settlement.netCents`;
  `bookValue = machineBookValueCents(machine, accountBalanceCents(ledger,'equipment'))`;
  posts `cash` debit, `equipment` credit, `other_income` credit (gain) or
  `equipment_disposal_loss` debit (loss); removes the machine from
  `state.machinery.machines`; sets the listing `sold`; emits
  `NOTICE-MACHINE-AUCTION-SOLD-<listingId>`.
- `src/farmbench/engine/machinery.ts#machineBookValueCents` uses
  `purchaseCostCents ?? fullConditionValueCents(machine)` capped by the whole
  `equipment` ledger balance.
- No nightly pass reads `machineAuctions`; settlement is the sole writer for sale
  outcomes (`src/farmbench/engine/state/invariants-foundation.ts#assertAuctionSeams`
  only bounds the array).

## Runtime probe (`--seed 1`)

Sale of `planter_8row` after a relist (`reserve 0`):

- `grossCents 735,675`, `commissionCents 22,070`, `transportCents 15,000`,
  `proceedsCents 698,605`.
- Cash delta **+698,605c**; `planter_8row` no longer in
  `state.machinery.machines`; listing `status: 'sold'`; sold notice present.
- NAV total **22,130,200 → 22,078,805 (−51,395c)**; machinery bucket
  **5,130,000 → 4,380,000 (−750,000c)**; cash +698,605c (the difference is
  commission, transport and negative noise).
- **Accounting defect:** `gainCents: 698,605`, `lossCents: 0`, and the `equipment`
  ledger balance stayed **0** before and after. On the opening fleet
  (`purchaseCostCents` absent, equipment ledger 0) `machineBookValueCents` returns
  0, so the entire net proceeds is booked as a gain with no asset credit.
- Purchased-kit control: `buy_machine {equipmentId:'subsoiler'}` →
  `M-1` (purchaseCost 900,000, resale 900,000). Auction settled gross 661,568,
  proceeds 626,721, `bookValueCents 900,000`, `lossCents 273,279`; `equipment`
  ledger went **900,000 → 0** and cash +626,721c. The gain/loss leg is correct only
  when the asset was bought in-run.

## What is not posted / not reachable

- No accounts-receivable leg (auction settles cash immediately), which is correct
  for this mechanic.
- Buyer standing is not touched by either the listing or settlement path; the docs
  state dealer/auction paths are standing-neutral
  (`lat.md/machinery-labor.md#Acquisition and auctions`). Confirmed by the absence
  of any standing/reputation call in `machinery-auction.ts`.

## Fixes

1. In `src/farmbench/tools/registry/machinery-auction.ts` (`settle_machine_auction`),
   compute the disposal book value from the machine's own persisted basis
   (`machine.purchaseCostCents ?? fullConditionValueCents(machine)`, or a stamped
   per-asset book) rather than the shared `equipment` ledger balance, and post the
   `equipment` credit / disposal loss against that basis. This is the same
   opening-fleet defect reported in prompt 48.
2. Stamp an opening-fleet book basis (and acquisition date) at run creation so
   `machineBookValueCents` and `machineAgeYearsAt` have a live basis.

