# Neighbour farmer (Hansen Family Farm) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-11-neighbour-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are a good neighbour and a sharp operator at the same time. Hansen Family Farm is next door, and your relationship with them is a working asset: you trade, lend, borrow, notify before you spray and repair things when they go wrong. At the same time, Hansen Farms is a competitor for the same elevator slots, and you never confuse the two.

## Goals

- Make a neighbour relationship legible as standing, history and current terms, not a hidden number.
- Turn good behaviour into better terms and bad behaviour into visible, repairable cost.
- Teach the difference between a neighbour relationship and a competing NPC farm.
- Make shared capacity (elevator slots) feel fair and negotiated.
- Keep lend/borrow honest: a machine leaves, comes back and is accounted for.

## Where it appears

- **Guided Farm:** the Neighbours directory, the neighbour detail card, trade and lend/borrow dialogs, complaint prompts and the elevator slot board.
- **Manual:** community, reputation, trade, donation and complaint tools in the tool browser.
- **AI cockpit:** a relationship view with standing history, trade decisions, complaint events and NPC competition for slots.

## Core loop

1. **Notice.** The neighbour card shows a standing change, a trade offer, a complaint or a contested elevator slot.
2. **Choose.** Open the neighbour and pick an action: trade, lend, borrow, donate, notify or respond.
3. **Confirm.** Preview the terms derived from standing, the inventory and cash movement, and any return obligation.
4. **See.** Standing updates with a reason, the history timeline gains an entry, and the trade or transfer settles.
5. **Next.** Repair a complaint, return a borrowed machine, or rebook a slot.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a neighbour | Neighbours directory | neighbour card | Detail panel with standing, band, distance and history |
| Trade | Neighbour card → Trade | good, quantity, buy or sell | Standing-adjusted price preview and settlement |
| Lend equipment | Machine card → Lend, or neighbour card | machine, return date | Machine transfers with condition and a return obligation |
| Borrow equipment | Neighbour card → Borrow | machine, return date | Machine arrives with condition and a due-back date |
| Donate | Neighbour card → Donate | good, quantity | Genuine transfer, no cash minted |
| Notify before spraying | Spray planner → Notify, or neighbour card | window | Notification recorded in the history |
| File or respond to a complaint | Neighbour card → Complaints | kind, response | Standing changes with a recorded reason |
| Book a shared elevator slot | Elevator queue board | slot, load | Slot reserved or queued with fairness shown |
| Set a trade quantity | Trade dialog | quantity (stepper, bounded by your stock or theirs) | Price, standing effect and cash line update; the maximum is the sellable stock |

## Screens and panels

- **Neighbours directory:** cards for each neighbour with an icon that distinguishes relationship types (family farm, co-op, food bank, town, water body) and a standing band badge.
- **Neighbour detail:** name, kind, acres, main crop, distance and bearing, standing with a band, a plain-language "what this affects", and a history timeline of trades, complaints and repairs.
- **Competitor card:** a separate visual treatment for the NPC farm with its own label ("Competing farm"), acreage, crew, machines and contractor share.
- **Trade dialog:** good picker, quantity, standing-adjusted price, and a compare line against spot.
- **Lend/borrow sheet:** machine, condition, return date, and an outstanding-obligation banner until returned.
- **Elevator slot board:** available slots, who is queued, your position, and whether standing helped you.
- **Empty state:** "No neighbours nearby yet. Explore the map."

## Feedback and consequences

- **Before commitment:** the standing band, the exact price effect ("Friendly: 3% better terms"), and what the trade or transfer does to inventory and cash.
- **Warnings:** "This complaint is open. Terms will stay worse until you respond." "Borrowed machine due back in 2 days."
- **After commitment:** standing changes with a signed delta and a reason, a history entry, a journal line, and a settlement for trades.
- Complaints escalate visibly; repeated complaints must not be a log-only notice.
- **The deal, visible before commitment:** the trade and lend sheets restate good, quantity, standing-adjusted price or machine condition, cash after and the return date before the confirm button.
- **In-dialog receipt:** the settled trade or transfer stays in the sheet with its money and standing lines and "Do another" / "Done", instead of vanishing into the history timeline alone.

## Progression and unlocks

- **First week:** the neighbour directory and a simple trade.
- **After the first spray near a neighbour:** the notify-before-spraying prompt.
- **After the first complaint:** the respond and repair flow.
- **Later:** lend/borrow, donations, shared elevator contention and multi-neighbour comparisons.

## Failure and recovery

- **Hostile trade refusal:** "Hansen won't deal at hostile standing. Respond to their complaint or donate to rebuild trust." Buttons: Respond, Donate.
- **Unreturned machine:** "Borrowed tractor is 3 days late. Hansen is losing trust." Button: Return machine.
- **Standing collapse:** the band drops and the card lists the reasons and the repair options.
- **Lost elevator slot:** "Your slot was taken while you were queued." Button: Rebook.
- **Invalid trade:** "You don't have that much corn." The trade rolls back with no inventory or cash movement.

## Workers and automation

- The neighbour is a counterparty, not a worker, but the same standing system drives terms. The Crew panel and Neighbours directory share the same band vocabulary so students learn one concept.
- The NPC farm acts on its own: it books slots, delivers grain and competes. The cockpit can show its recent moves as a timeline.
- Automation: none by default. The player can pin a neighbour to the dashboard, but every trade is confirmed.

## Accessibility and comfort

- Standing is always shown as number, band word and a short reason list.
- The two Hansen entities are distinguished by name, icon and a text label, never color alone.
- Timelines are keyboard-scrollable and listed in reverse chronological order.
- Trade quantities accept typed values and show available stock.
- Reduced motion removes map pulse effects; the slot board remains a readable table.
- Complaint dialogs explain the complaint kind in plain words before the player responds.
- The trade dialog and the lend/borrow sheet are completable by keyboard alone, the neighbour cards reflow to one column at 360 px without horizontal overflow, and Trade, Lend and Return keep 44 px targets.
- Axe is clean of serious/critical violations on the neighbour detail with the trade dialog open, and the accessible name of each action includes the neighbour's name so two Hansen cards cannot be confused by a screen reader.

## Player mental model and learnability

- **Prerequisites:** the student has met a neighbour and knows standing changes terms.
- **Likely misconception:** the neighbour and the competing farm are the same entity. Hansen Family Farm is a relationship you trade with; the competing farm is a rival for elevator slots and contracts.
- **First success:** trade a small quantity and see the standing-adjusted price compared with spot.
- **Teaching order:** the directory and card, a trade, the standing reason list, then lend/borrow and slot contention.
- **Safe practice:** the first trade is small and a rejected trade leaves inventory unchanged.

## Usability risks

- **Confusing the neighbour and the competitor** - prevention: separate cards with distinct icons and the "Competing farm" label; recovery: each card names its role in a sentence.
- **Forgetting a borrowed machine** - prevention: the outstanding-obligation banner and the due date; recovery: `Return machine`.
- **Trading at low standing without knowing why** - prevention: the band, delta and reason list before confirm; recovery: `Respond` or `Donate` to rebuild.
- **Double-booking an elevator slot** - prevention: the slot board shows contention and your position; recovery: `Rebook`.
- **A missing stock value read as zero** - prevention: the trade dialog says "not published" when stock is unknown and disables the quantity field with the reason; recovery: open the inventory panel to resync before trading.
- **A lend return date left at its silent default** - prevention: the return date is shown with its default and the obligation banner previews the due date; recovery: the banner lets the player change it before the machine leaves.

## Emotional experience and pacing

- **Before:** goodwill toward a familiar neighbour.
- **During:** negotiation with a visible price effect.
- **After:** satisfaction at a fair trade; mild guilt at a late return.
- **Peak and ending:** the slot board resolving fairly is the ending. Remove the feeling that standing is a hidden number.

## Juice and feedback moments

- **Trade settled** (level 2): the price line and standing delta land in the history timeline; reduced motion: instant entry; sound: none.
- **Standing change** (level 1): the band badge updates with the reason; reduced motion: same; sound: none.
- **Machine lent** (level 2): the machine leaves the yard with a return obligation banner; reduced motion: instant transfer; sound: none.

## Open questions

- Do students separate the neighbour from the competitor after one season?
- Is lending equipment ever worth the risk, or is it only a trap?
- Should standing affect elevator slot priority visibly, or is that unfair to explain?

## Acceptance criteria

- [ ] A student can trade with a neighbour and see standing affect the price without reading JSON.
- [ ] The neighbour relationship and the competing NPC farm are never shown as the same entity.
- [ ] A complaint lowers standing visibly and offers an actionable repair path.
- [ ] Lend/borrow creates a return obligation that stays visible until the machine comes back.
- [ ] A shared elevator slot shows contention and fairness, and cannot be double-booked.
- [ ] A rejected trade leaves inventory and cash unchanged.
- [ ] No raw tool name, JSON or counterparty id appears on a neighbour surface; the Hansen neighbour and the competing farm each carry a plain role label.
- [ ] Trade quantity is bounded by available stock, unit-labelled, and the price preview is labelled as standing-adjusted before confirm.
- [ ] The trade and lend sheets end in an in-dialog receipt with money and standing lines and a "Do another" action.
- [ ] The standing delta and its reason appear together, and an unknown stock value reads "not published", never zero.
- [ ] At 360 px the neighbour cards and sheets do not overflow horizontally, axe is clean of serious/critical violations, and a test names the return-obligation banner behaviour.

## Core dependencies (out of scope)

- Standing deltas, complaint magnitudes, drift risk, NPC behavior and elevator slot allocation are engine rules. The UX presents them.
- The neighbour catalog entry (acres, crop, distance, standing) is catalog data; the UX reads it.
- No home-life or social relationship is simulated, and the UX should not suggest one.
