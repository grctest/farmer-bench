# Futures margin, night call and solvency chain - gameplay UX prompt

> Adapted from `prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I hedged my crop, and then the market moved against me." Overnight, the position is marked, equity drops below the maintenance floor, and a margin call appears with an amount and a deadline. The player has three days to top up, and the game makes the consequence of ignoring it concrete: the shortfall becomes a payable, credit gets tighter, and there is no free cash to paper over it.

## Goals

- Make the nightly mark-to-market visible: position, mark price, equity and maintenance floor, updated each night with a timestamp.
- Trigger a margin call only when equity is actually below the floor, and show the amount, the deadline and the cure window.
- Let the player top up margin as a real cash transfer that posts once; a duplicate deposit posts nothing and says so.
- Count the margin asset once in NAV and never mint cash through the call path.
- Show an unmet call flowing into accounts payable and credit standing, with the downstream consequence previewed before the deadline.
- Prevent double settlement: a position cannot settle twice through close and expiry.

## Where it appears

- **Guided Farm:** a Futures card in the plan queue when a position is open; a Margin call banner with countdown; a top-up suggestion; a payables warning if the call is unmet.
- **Manual:** Markets → Futures desk; positions table; margin call detail; top-up dialog; settlement history; NAV breakdown; the payables list.
- **AI cockpit:** the trace shows the model reading the call, checking cash, topping up (or not), and the resulting payable and credit effect.

## Core loop

1. **Open** - the player takes a futures position (hedge or speculative) with contracts, quantity and entry price from the market.
2. **Watch** - each night the position is marked; the card shows equity versus the maintenance floor on a gauge.
3. **Call** - when equity falls below the floor, a call card appears: amount needed, cure deadline, and what happens if unmet.
4. **Decide** - top up from cash, close part of the position, or accept the consequence; each option previews its effect.
5. **Cure** - the deposit posts once, margin rises, the call clears, and the gauge returns above the floor.
6. **Settle** - on close or expiry the position settles once; the margin asset is released or applied and NAV reconciles.
7. **Learn** - the history shows marks, calls and outcomes so the next hedge is better sized.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open position | Futures desk | Contract, quantity, side | Position recorded; initial margin posted |
| View positions | Futures desk | None | Contract, qty, entry, mark, equity, floor, margin level |
| Top up margin | Call card | Amount | One cash transfer; margin raised once |
| Close position | Position row | Quantity | Realized settlement; margin released |
| Let it expire | Position row / night | None | Settled once at expiry; position removed |
| View call history | Futures desk tab | None | Calls, cures, misses with dates |
| View payables | Finance | None | Unmet-call payable and due date |

## Screens and panels

- **Positions table:** contract, side, quantity, entry, mark, unrealized P/L, equity, maintenance floor, margin level, and a status chip (ok / call / cured / missed).
- **Margin level gauge:** equity / maintenance requirement, with the floor line, the call threshold and a text readout ("Equity $4,200 vs floor $5,000 - call $800").
- **Margin call card:** amount, reason ("mark moved from X to Y"), deadline, cure window (three days), available cash, and buttons: Top up, Close part, View consequence.
- **Top-up dialog:** amount input with max, cash before/after, margin before/after, and the confirmation.
- **Consequence preview:** the shortfall as a payable, the credit band effect, and the date it hits.
- **Settlement history:** each closed/expired position with realized P/L, margin released, and the ledger lines.
- **NAV breakdown:** futures margin asset with a "counted once" note and its current value.

## Feedback and consequences

- **Before opening:** initial margin, maintenance floor at current standing, and the mark that would trigger a call.
- **Each night:** the mark and equity update with a date stamp; a call appears as a persistent card, not a toast.
- **Before topping up:** the transfer preview and the resulting margin level.
- **After top-up:** the call clears, the gauge updates, and the ledger line posts.
- **If unmet:** the shortfall posts to payables, the credit card reflects the standing hit, and the position may be liquidated - all previewed before the deadline.
- **Warnings:** call due today, insufficient cash, duplicate top-up, position near expiry, close and expiry collision.
- **Never:** a call that silently creates cash or a margin asset that is counted twice.

## Progression and unlocks

- Appears when the player opens a first futures position.
- First task: respond to one margin call correctly.
- Later layers: sizing hedges so calls are rare, choosing between top-up and closing, understanding standing effects, and reading NAV.
- Teaching beat: "a hedge is a cash commitment, not a one-click insurance".

## Failure and recovery

- **Missed call:** "The margin call was not met by day X. $Y is due as a payable." with the payables entry and credit effect.
- **Insufficient cash:** show the gap and the emergency micro-credit option with its cost.
- **Duplicate deposit:** "A top-up for this call already posted today." with the ledger line.
- **Call already cleared:** the card shows the cure and its date.
- **Position expired:** "This position settled at expiry on day X." with the realized P/L.
- **Close/expiry race:** the position is removed after the first settlement and the second attempt is refused.
- Every refusal leaves cash, margin and NAV untouched.

## Workers and automation

- No crew is involved; the futures desk says so.
- The plan queue can chain "read call → top up → verify cleared" with a preview.
- In the AI cockpit, the model's top-up call and its cash check are visible; a missed call shows the payable it created.

## Accessibility and comfort

- The gauge pairs the visual with text ("margin level 84% - below floor").
- Prices, quantities and money use tabular figures with units.
- Status is text plus icon plus colour.
- The history table has a caption and sortable headers.
- Dialogs trap focus and return it; the call card is announced when it appears.
- Reduced motion stops gauge animations; the values remain.

## Acceptance criteria

- [ ] A student can see a margin call, understand the amount and deadline, and top up or close without reading JSON or a tool name.
- [ ] The call is derived from the nightly mark and the maintenance floor, never typed by the player.
- [ ] Topping up posts one cash transfer and a duplicate posts nothing.
- [ ] An unmet call becomes a payable with a visible credit consequence and no minted cash.
- [ ] The margin asset is counted once in NAV.
- [ ] A position cannot settle twice through close and expiry.
- [ ] The call history and settlement history remain inspectable after the season.

## Core dependencies (out of scope)

- Mark prices, maintenance floors, standing adjustments, settlement entries, liquidation and NAV are engine-owned. The UI displays them.
- Cash and payables postings flow through the finance system; the UI shows the ledger lines.
- Emergency micro-credit terms belong to the credit system; the UI quotes them.
