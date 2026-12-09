# Land auction - gameplay UX prompt

> Adapted from `prompts/sales-prompts/52-land-auction-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The 80 acres next door come up for auction. You study the soil and the commodity cycle, guess what it is worth, set your sealed bid, and find out whether you beat the neighbours - or whether the reserve kept it off the market entirely.

## Goals

- Make land auctions a seasonal opportunity with real parcels, soil and neighbour interest.
- Show reserve guidance derived from soil quality and the commodity cycle, without revealing the exact reserve.
- Let the player submit a sealed bid once, with a confirmation, and then wait for the clearing.
- Make deterministic neighbour bids feel like a fair, repeatable market, not randomness.
- Show the outcome plainly: won (lease signed, cash posted), outbid, or reserve not met (nothing changes).

## Where it appears

- **Guided Farm:** a "Land auction" card on the Market board when a parcel is listed; a parcel listing sheet; a bid dialog; a clearing result; the lease card.
- **Manual:** Market > Land auctions, and Holdings > Leases.
- **AI cockpit:** an auction view showing the model's reserve estimate, bid and outcome.

## Core loop

1. **Notice** a land auction listing with acreage, soil and open date.
2. **Study** the parcel: soil quality, location, current use, expected annual income.
3. **Read** reserve guidance and neighbour interest hints.
4. **Set** a sealed bid with a budget check.
5. **Confirm** - the bid is sealed and cannot be edited.
6. **See** the clearing result: won, outbid, or no sale.
7. **Act** on the result: sign the lease, plan the crop, or wait for the next auction.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse auctions | Market board | Region, date | Listing cards with acreage and soil |
| Open listing | Listing card | - | Detail sheet with reserve guidance |
| Estimate value | Listing detail | Commodity, soil | A personal valuation worksheet |
| Submit sealed bid | Listing detail > Bid | Bid per acre, financing | Sealed bid recorded, deposit if any |
| Withdraw | Bid card (before close) | - | Returns the bid if the rules allow |
| View result | Results card | - | Won / outbid / reserve not met |
| Sign lease / close | Result card | Terms | Lease or purchase recorded, cash posted |

## Screens and panels

- **Auction board:** listing cards with acreage, soil grade, reserve-guidance badge and closing countdown.
- **Listing sheet:** map preview, soil quality, current use, structures, expected income, reserve guidance ("Typical reserve for this soil and corn price: $3,200-$3,600/ac"), and a "neighbours are interested" note.
- **Bid dialog:** bid per acre, total, deposit, financing source, and a warning if the bid is far above the guidance.
- **Results reveal:** three clear outcomes - "You won parcel P-22 at $3,450/ac", "You were outbid: the winning bid was $3,700/ac", "Reserve not met: parcel not sold".
- **Lease/purchase card:** terms, cash effect, and a link to the parcel.
- **Empty state:** "No land auctions open. The next listing opens on day 205."

## Feedback and consequences

- **Before commitment:** reserve guidance, an income estimate, the deposit, and what winning would cost in cash.
- **After commitment:** journal line ("Won 80 acres at auction: $276,000, deposit applied, lease signed") or ("Outbid on parcel P-22: highest bid $3,700/ac").
- **Warnings:** "This bid exceeds your cash"; "Your bid is below the likely reserve".
- **Never hide:** the reserve guidance range, the deposit, or that a sealed bid cannot be changed.

## Progression and unlocks

- **New player:** one small parcel with a transparent reserve and no competitors.
- **Mid game:** competitive auctions with neighbour interest and tighter budgets.
- **Later:** larger parcels, premium soils and multi-parcel auctions.
- **AI cockpit:** the auction view unlocks after the player uses AI mode.

## Failure and recovery

- "Your bid was below the reserve. No sale, no charge." -> "Try the next auction" with the date.
- "You were outbid by a neighbour." -> "See the winning bid" and "Bid higher next time".
- "You do not have the cash for this bid." -> shows available cash and the maximum bid.
- A failed auction leaves cash and holdings unchanged and keeps the result card in the inbox.

## Workers and automation

- After a win, the parcel appears in Holdings as a work order for soil testing or planting.
- AI mode: the cockpit shows the model's valuation, bid and result.

## Accessibility and comfort

- Keyboard path from the board to the listing and bid.
- Results are stated in words; bid figures are tabular.
- The map has a text description.
- Reduced motion removes the envelope-opening reveal.
- Reserve guidance is a range in text, not only a chart.

## Acceptance criteria

- [ ] A student can find a land auction, read it and bid without JSON.
- [ ] Reserve guidance is shown without revealing an exact reserve.
- [ ] A winning bid posts cash and records the lease/parcel; an outbid or reserve-not-met bid changes nothing.
- [ ] Neighbour bids are deterministic for the same seed and are shown as a fair result.
- [ ] A sealed bid is confirmed as final before submission.
- [ ] Insufficient cash is caught before submission.
- [ ] The result card explains the outcome in plain language.

## Core dependencies (out of scope)

- Reserve derivation from soil and commodity cycle, and neighbour bid generation, are engine logic.
- Auction scheduling and listing supply come from the market/land engine.
- Lease and purchase accounting come from the land/finance systems.
- Financing options depend on the lender system.
