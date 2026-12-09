# Live animal auction - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/43-live-animal-auction-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported. Livestock auctioning exists inside `manage_livestock` as an `auction` action with a deterministic bid ladder, but it is hidden from the Guided Farm and there is no auction sheet, reserve guidance, bid reveal or itemized deductions.

## What the prompt asks for

- An auction day as a market event with species, date and bid climate.
- Consigning animals singly or as a lot, with transport and listing fees posted.
- A reserve with a guidance band and an explanation of what happens if it is not met.
- A reserve failure that is a recorded loss (fees plus transport), not a free retry.
- A sealed-bid reveal, highest first, with the reserve line.
- A results panel itemizing hammer, commission, shrink, yardage, trucking and net, or `UNSOLD`.
- A next-step card: re-consign, sell privately or keep.
- Deterministic bids for the same seed, and no editable price field.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Auction day card with species and date | no | no | no | No auction calendar; generic `alerts`/`deadlines` text only |
| Consign animals and group as a lot | no | partial | no | `sell-livestock` maps to `manage_livestock` action `sell` (`action-catalog.ts:250`); `auction` is only reachable by editing the raw action in `PlayScreen.tsx` |
| Set a reserve with guidance | no | partial | no | Reserve is a schema argument; no guidance band exists |
| Reveal sealed bids | no | no | no | Engine computes a bid ladder; no view renders it |
| Itemized deductions | no | no | no | Result message only; `TurnResultView` has no breakdown |
| Unsold card with recorded loss | no | no | no | No state is kept in the UI; the journal shows a code |
| Compare with cull or direct sale | no | no | no | No comparison surface |

## Gaps

- The auction action is not in the Guided Farm catalog: `action-catalog.ts:250` hard-codes `{ action: 'sell' }`, so the auction path requires Manual mode and a tool name.
- No auction sheet, lot grouping, transport estimate or listing fee preview.
- No reserve guidance from recent clearing prices, and no warning when a reserve is above comparables.
- No bid reveal: the deterministic ladder is internal to the handler and only a summary message returns.
- Deductions (commission, shrink, yardage, trucking) are never itemized before or after.
- An unsold lot has no persistent card, so the fees are a forgotten journal line.
- `AIScreen.tsx` shows raw logs only; the model's reserve reasoning cannot be inspected.

## Proposed UX

- **Guided Farm, Market board > Livestock auction.** An `Auction day` card when an auction is scheduled, with species, date and a bid-climate badge; otherwise an empty state naming the next date.
- **Auction sheet.** Header with auction house, date and species; lot cards with animal count, estimated weight and grade; a `Consign animals` action.
- **Consignment dialog.** Animal picker with weight and condition, `Group as one lot` toggle, reserve input with a slider and a guidance band (`Recent similar lots cleared 180-210¢/lb`), transport estimate, listing fee and a downside panel (`If unsold: -$140 fees, animal returns`).
- **Reserve guidance.** A small table of recent clearing prices plus a plain note (`At this reserve roughly 1 in 5 similar lots went unsold last sale`).
- **Bid reveal.** Rows highest first with bidder labels, the reserve line highlighted and a `Skip reveal` button.
- **Results panel.** Hammer, commission, shrink, yardage, trucking, net; or `UNSOLD - reserve not met` with the loss and two actions (`Re-consign lower`, `Sell privately`).
- **Unsold card** persists in the inbox with the numbers and the animal's feed cost until resolved.

Primary flow: auction card -> auction sheet -> consign -> reserve -> confirm -> bid reveal -> results -> settle or re-consign.

## Data and server needs

- Expose the auction action in the Guided catalog as its own `auction-livestock` definition with a herd target, reserve input and a preview.
- Add a `livestockAuction` projection: scheduled auctions, lots, per-herd estimated weight/grade, recent clearing band, fee schedule and the deterministic bid ladder for the selected consignment.
- Extend `PreviewResult.details` with the expected hammer, deductions and net, and `TurnResultView` with a settlement receipt (hammer, commission, shrink, yardage, transport, net) or persist it in the inbox.
- Herd weight/condition already come through the herd observation; expose them in the typed herd tiles for the animal picker.
- Reserve-guidance history needs engine-published comparable sales; if the engine keeps none, that is core work.

## Accessibility

- Keyboard path from the auction card through consignment, reserve, confirm and results.
- Deductions are a table with a total, readable in order by screen readers.
- Prices show `¢/lb` and total dollars; weights show lb and kg.
- Reserve guidance is a table with a text summary, not only a chart.
- The reveal can be skipped or replayed; reduced motion removes gavel and stamp animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can consign an animal, set a reserve and read the result without a tool name.
- [ ] Commission, shrink, yardage and transport are itemized before and after the sale.
- [ ] A reserve-failed sale leaves the animal unsold, records the loss and keeps a card visible.
- [ ] Reserve guidance shows a plausible range and the consequence of setting it too high.
- [ ] The animal leaves the herd only when the sale settles.
- [ ] The same seed produces the same bids on replay.

## Core dependencies (out of scope)

- Bid generation from price, reserve fraction and commission rates are engine values; the UI displays resulting bids and deductions.
- Shrink and yardage rates, and transport welfare rules, come from the livestock/logistics systems.
- Auction scheduling and buyer-demand events come from the market calendar.
- Premium sale tiers and buyer-standing effects depend on the core auction model.
