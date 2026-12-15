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

- **Bid form:** bid per acre is a dollar field with a stepper and quick chips (guidance low, midpoint, high), bounded by cash and by a listing maximum; the total and the deposit update live beside it, and the financing source is a select defaulted to cash.
- **Listing picker:** auctions are opened from the board by parcel name and acreage, never by a listing id; the parcel map carries a text description on focus.
- **Sealed confirm:** the confirm step restates per-acre bid, total, deposit and "sealed and final" before the one Submit button, which reads "Submit sealed bid - $276,000".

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
- **In-dialog receipt:** the clearing outcome stays on the listing with the seal - "Won at $3,450/ac", "Outbid - winning bid $3,700/ac" or "Reserve not met - nothing charged" - plus the cash effect, with "Back to the board".
- **Deal visible before commitment:** guidance range, your bid, total, deposit, cash after and the maximum bid sit together above Submit, so the commitment is legible before it is sealed.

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
- Keyboard: the board, listing sheet, bid field, quick chips and Submit are reachable in order; Escape closes the bid dialog with a discard guard once a bid is typed, and focus returns to the listing card.
- At 360 px the listing sheet and the bid summary stack in one column with no horizontal overflow; bid chips and stepper buttons keep 44 px targets and bid figures use tabular numerals.

## Player mental model and learnability

- **Prerequisites:** the student knows parcels have soil quality and acreage, and has seen a crop income estimate somewhere.
- **Likely misconception:** reserve guidance is the reserve. It is a range derived from soil and the commodity cycle, so the listing must say "guidance, not the reserve" and never reveal an exact number.
- **First success:** bid on the first small parcel with no competitors, win it inside the guidance band, and see the lease card.
- **Teaching order:** read the listing and soil, estimate income, read reserve guidance, bid once, then read a won, outbid or reserve-not-met result.
- **Safe practice:** the new-player auction has one transparent parcel and no competitors, so a sealed bid is learned without a loss.

## Usability risks

- **Treating a sealed bid as editable** - prevention: the confirm step says "sealed and final" and shows the exact per-acre and total; recovery: where the rules allow, a withdraw action exists before close.
- **Bidding more than cash on hand** - prevention: the bid dialog checks the budget and shows the maximum bid; recovery: the field is capped or a financing source must be chosen.
- **Reading "outbid" as a loss of cash** - prevention: the result card states "Nothing was charged"; recovery: the result card stays in the inbox with the winning bid and the next auction date.
- **Trusting a neighbour bid as random** - prevention: the result explains the neighbour-interest hint that preceded it; recovery: a replay with the same seed shows the same clearing.
- **Guidance read as the reserve** - prevention: the range chip says "typical reserve - guidance, not the reserve" and no exact reserve is ever shown; recovery: the result card states whether the reserve was met and at what level.
- **The deposit treated as the full price** - prevention: the bid summary shows deposit and balance due side by side; recovery: the lease card itemizes deposit applied against the purchase price.
- **A no-sale result read as a charge** - prevention: "Reserve not met" and "Outbid" both lead with "Nothing was charged"; recovery: the cash line on the result card confirms the unchanged balance.

## Emotional experience and pacing

- **Before:** curiosity and a competitive itch while reading the parcel and the neighbour-interest note.
- **During:** commitment tension as the sealed bid is entered and cannot be edited.
- **After:** elation on a win, a fair sting on an outbid, and relief that a no-sale costs nothing.
- **Peak and ending:** the envelope reveal is the peak; the lease or purchase card with the cash effect is the ending. Remove any sense that the outcome was arbitrary.

## Juice and feedback moments

- **Bid confirm** (level 1): the total and deposit lock into a sealed-bid summary that cannot be edited; reduced motion: same; sound: none.
- **Results reveal** (level 3): the envelope opens and the outcome stamp lands with the winning bid beside yours; reduced motion: direct result card; sound: seal crack, opt-in.
- **Reserve guidance badge** (level 0): a quiet range chip on the listing with no gauge; reduced motion: same; sound: none.

## Open questions

- Does showing neighbour interest hints make the auction feel fairer or more like a tease?
- What is the right first parcel value so a win feels earned but not trivial?
- Should losing bidders see the whole bid ladder or only the winning bid?

## Acceptance criteria

- [ ] A student can find a land auction, read it and bid without JSON.
- [ ] Reserve guidance is shown without revealing an exact reserve.
- [ ] A winning bid posts cash and records the lease/parcel; an outbid or reserve-not-met bid changes nothing.
- [ ] Neighbour bids are deterministic for the same seed and are shown as a fair result.
- [ ] A sealed bid is confirmed as final before submission.
- [ ] Insufficient cash is caught before submission.
- [ ] The result card explains the outcome in plain language.
- [ ] No listing id, tool name or JSON appears on the board, listing sheet or bid dialog; the auction is opened from a named parcel card.
- [ ] The bid per acre is bounded, dollar-labelled and defaulted, with total, deposit, cash after and maximum bid shown before Submit.
- [ ] The confirm step restates the bid as sealed and final, and the Submit button names the total.
- [ ] The clearing result is an in-dialog receipt with the seal, the winning bid beside yours and the cash effect.
- [ ] Reserve guidance is always labelled as guidance, and no exact reserve is rendered anywhere.
- [ ] The bid flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Reserve derivation from soil and commodity cycle, and neighbour bid generation, are engine logic.
- Auction scheduling and listing supply come from the market/land engine.
- Lease and purchase accounting come from the land/finance systems.
- Financing options depend on the lender system.
