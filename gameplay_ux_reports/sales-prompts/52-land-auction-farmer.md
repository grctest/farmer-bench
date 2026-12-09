# Land auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/52-land-auction-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `get_land_auctions` and `bid_on_land_auction` are available as raw tools with deterministic neighbour bids, but there is no auction board, listing sheet, bid dialog with budget check or result reveal.

## What the prompt asks for

- Land auctions as a seasonal opportunity with real parcels, soil and neighbour interest.
- Reserve guidance derived from soil and commodity cycle, without revealing the exact reserve.
- A sealed bid submitted once, with confirmation, then a wait for clearing.
- Deterministic neighbour bids that feel like a fair, repeatable market.
- Plain outcomes: won (lease signed, cash posted), outbid, or reserve not met (nothing changes).
- A budget check before submission.
- A result card that explains the outcome in plain language.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction board with acreage and soil | partial | partial | no | `get_land_auctions` read tool in `tool-index-dialog.tsx`; output is inbox text |
| Listing sheet with reserve guidance | no | partial | no | Guidance exists only as text inside the read result |
| Bid dialog with budget check | partial | partial | no | `bid_on_land_auction` specialist form; cash is shown in the HUD but not checked in the form |
| Sealed-bid confirmation | no | no | no | No confirm step or "cannot be edited" notice |
| Result reveal (won / outbid / not met) | no | no | no | Result message in journal only |
| Lease/purchase card after a win | no | partial | no | `get_lease_status` is a raw tool |

## Gaps

- No auction surface; the listing is prose in the inbox and the bid is a generic form.
- Parcel ids and auction ids are free text unless a matching record appears in `records-dialog.tsx`.
- Reserve guidance, soil quality, current use, structures and expected income are not laid out as a sheet.
- There is no `Your bid is below the likely reserve` or `This bid exceeds your cash` warning before submission.
- The sealed bid has no finality notice or confirmation.
- Results are not presented as three distinct outcomes with next actions.
- A won auction has no lease card linking to the parcel.

## Proposed UX

- **Guided Farm, Market board > Land auction.** Listing cards with acreage, soil grade, a reserve-guidance badge and a closing countdown; empty state names the next opening day.
- **Listing sheet.** Map preview plus list alternative, soil quality, current use, structures, expected annual income, reserve guidance range (`$3,200-$3,600/ac`) and a `neighbours are interested` note.
- **Bid dialog.** Bid per acre, computed total, deposit, financing source, available cash and a warning when the bid is far above guidance or above cash. A final `Submit sealed bid` step states it cannot be edited.
- **Results reveal.** Three cards: `You won parcel P-22 at $3,450/ac`, `You were outbid: winning bid $3,700/ac`, `Reserve not met: parcel not sold`, each with a next action.
- **Lease/purchase card.** Terms, cash effect and a link to the parcel in Holdings.

Primary flow: board -> listing -> study -> bid -> confirm sealed -> results -> lease card.

## Data and server needs

- Return `get_land_auctions` as structured data: lot id, acres, soil, use, structures, expected income, reserve-guidance range, closing day, neighbour-interest hint and recorded outcomes.
- Add a `landAuctions` projection to `TurnContext`, or render the read tool's structured output in a dedicated panel.
- Expose cash and the maximum affordable bid from `context.finance` for the budget check.
- Extend `TurnResultView` with a result receipt (won/outbid/reserve-not-met, winning bid, price per acre, deposit applied, lease id) or persist it in the inbox.
- Reserve guidance needs an engine-derived range that never includes the exact reserve; if the engine cannot produce one safely, that is core work.

## Accessibility

- Keyboard path from the board to the listing and bid.
- Results are stated in words; bid figures are tabular.
- The map has a text description.
- Reserve guidance is a range in text, not only a chart.
- Reduced motion removes the envelope-opening reveal.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A land auction can be found, read and bid without a tool name.
- [ ] Reserve guidance is shown without revealing an exact reserve.
- [ ] A winning bid posts cash and records the lease/parcel; an outbid or reserve-not-met bid changes nothing.
- [ ] A sealed bid is confirmed as final before submission.
- [ ] Insufficient cash is caught before submission.
- [ ] The result card explains the outcome in plain language.

## Core dependencies (out of scope)

- Reserve derivation from soil and commodity cycle, and neighbour bid generation, are engine logic.
- Auction scheduling and listing supply come from the market/land engine.
- Lease and purchase accounting come from the land/finance systems.
- Financing options depend on the lender system.
