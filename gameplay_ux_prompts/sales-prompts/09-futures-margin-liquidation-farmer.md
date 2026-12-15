# Futures margin and liquidation - gameplay UX prompt

> Adapted from `prompts/sales-prompts/09-futures-margin-liquidation-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels the tension of a hedged position: a deposit is on the table, the market moves every night, and the broker's margin call is a deadline with real money behind it.

## Goals

- Make a futures position understandable: what is hedged, the contract size, the entry price, the current mark and the P&L.
- Show margin as a living number: posted margin, maintenance line, equity and how far the market can move before a call.
- Turn a margin call into a clear, timed decision: deposit more, close part, close all, or let it liquidate.
- Teach that a losing hedge is still a hedge: the physical grain may gain while the futures lose, and the net is what matters.
- Keep cash and margin honest: every debit and credit appears on the statement, and nothing is invented.
- Make forced liquidation a consequence the player saw coming, not a surprise.

## Where it appears

- **Guided Farm:** a Futures desk in the Market area, a Position card in Holdings, a Margin gauge on the HUD when a call is active, and the journal Deadline tab.
- **Manual:** the futures order form (`buy_futures`, `close_position`), the margin deposit form, and Records → Markets → Futures statement.
- **AI cockpit:** a decision card per futures action showing the position snapshot, the margin math and the model's choice, with the nightly marks in replay.

## Core loop

1. **Notice.** A position card shows "Corn DEC · −5,000 bu · P&L −$1,240 · margin 62% used".
2. **Open.** The player reads the position detail: entry, mark, P&L, margin posted, maintenance line and the price that triggers a call.
3. **Decide.** Hedge more, close part, deposit margin, or watch. The dialog previews the cash after each choice.
4. **Confirm.** The order or deposit dialog shows fees, cash after and the new margin ratio.
5. **See.** A nightly P&L line in the journal; a call card if the line is crossed; a liquidation receipt if it is.
6. **Do next.** The player closes the hedge when the grain is sold, or adjusts the position.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a futures position | Futures desk → New | commodity, side, quantity, expiry | Preview, then a position and a margin debit |
| Deposit margin | Position card → Add margin | amount | Cash moves to margin; ratio updates |
| Close a position | Position card → Close | quantity (all or part) | Realized P&L and margin release |
| Read the statement | Records → Markets → Futures | date range | Every margin, P&L and liquidation entry |
| Set a call alert | Position card → Alert | price or margin % | Inbox/Deadline warning |
| View the hedge link | Position card → Linked lot | none | Physical lot and the combined net |
| Read the margin guide | Futures desk → Learn | none | Plain-language margin, mark and call |

- **Open-position dialog:** quantity is a bounded whole number of contracts (1 to the cash-backed maximum), side is a two-option choice, and expiry is a picker of tradeable months; the initial margin, fees and "price that triggers a call" update with each change.
- **Margin deposit:** a bounded amount (minimum to clear the call, maximum to available cash), defaulted to the amount required, with a chip for "all required" and the new ratio previewed.
- **Close position:** quantity is bounded by the open contracts with "all" as a chip, and the estimated realized P&L is shown beside it before commit.

## Screens and panels

- **Futures desk.** Open positions, working orders and a "new position" button, with a one-line risk summary at the top.
- **Position card.** Commodity, side, quantity, expiry, entry, mark, unrealized P&L, margin posted, maintenance line, a margin gauge (posted/required/line) and the estimated call price.
- **Open-position dialog.** Contract summary, initial margin required, maintenance line, fees, cash after, "how much can the market move against me before a call" in both dollars and percent, and a worst-case warning.
- **Margin call dialog.** Amount required, deadline, current equity, the choices (deposit, close part, close all), and a default if nothing is done.
- **Liquidation receipt.** Closed quantity, exit price, realized P&L, margin returned, any amount still owed, and the cash/NAV effect.
- **Statement.** A ledger table with date, description, debit, credit, balance and a link to the run time it came from.

## Feedback and consequences

- Before opening: the notional value, margin, fees, call price and the maximum loss if the market goes to the maintenance line.
- Nightly: a journal line with the mark and the P&L delta; the gauge animates only if motion is allowed.
- On a call: an Inbox alert, a Deadline with a countdown, and a persistent banner until it is resolved.
- After liquidation: the receipt plus a plain explanation ("the market moved below your maintenance line and the broker closed the position").
- If a loss exceeds the posted margin, the amount owed is shown as a payable and on the statement, never hidden.
- In-dialog receipt after a deposit or close: the cash or margin lines, the new margin ratio and the remaining contracts or the amount released, with `Do another`; the position card and gauge update before the dialog closes.
- Deal before commitment: the open-position dialog and the close dialog each show the cash before → after, the margin ratio before → after and the worst-case loss together, so a liquidation is the settled version of a number the player has already seen.

## Progression and unlocks

- First hedge: a guided forward-contract lesson before futures.
- First futures: one contract, one commodity, a guided "hedge your grain" task.
- After the first P&L night: the margin gauge and call alert.
- After the first call: partial closes and the hedge-link view.
- Later: multiple expiries, options on top, and automation rules.

## Failure and recovery

- **Insufficient cash for margin:** the dialog shows required versus available, with "reduce quantity", "deposit later" or "cancel".
- **Call missed:** the liquidation receipt explains what happened and what remains, with the next action ("deposit to reopen" or "review the hedge").
- **Position closed in error:** the confirmation step names the quantity and the estimated P&L before commit; there is no instant undo, but the receipt is inspectable.
- **Market closed:** the order is queued for the next close with a visible status.
- **Expiry approaching:** a warning with "roll", "close" or "take delivery" (if supported), never a silent expiry.

## Workers and automation

- A broker duty can lower fees or add advice, shown as a named service.
- Automation rules can "close if margin used exceeds 85%" or "alert at the call price", each with a rule summary, one confirmation and a trigger log.
- The plan queue shows a margin deposit as a chore with its cash reservation.

## Accessibility and comfort

- Margin is shown in dollars and as a percent with words ("62% used"), never a bare gauge.
- Call alerts are text and a deadline date, not just a pulsing red banner.
- P&L direction pairs color with a sign and the word "gain"/"loss".
- The statement is a real table: keyboard navigable, sortable, with row descriptions.
- Reduced motion stops gauge animation and number roll-ups.
- Keyboard path: Futures desk → position card → deposit or close dialog → Review → receipt, with the statement sortable by keyboard and Escape closing the call dialog without dismissing the call itself; focus returns to the position card.
- At 360 px the position card, gauge and statement stack as labelled rows with no horizontal overflow, dialog steppers keep 44 px targets, and axe is clean for serious/critical; the gauge's name includes "62% used, $X of $Y", not just its fill.

## Player mental model and learnability

- **Prerequisites:** the student has sold grain and knows a hedge locks a price for the physical lot.
- **Likely misconception:** a losing futures position is a failed hedge. The hedge-link view must show the physical gain beside the futures loss and the combined net.
- **First success:** open one small hedge, post margin, read the nightly P&L line, and see the call price on the gauge before any call happens.
- **Teaching order:** forward contract, one futures hedge, margin and the mark, the call, then partial closes and the hedge link.
- **Safe practice:** the open-position dialog previews margin, fees, call price and worst case, and a guided first hedge uses one contract.

## Usability risks

- **Not understanding a margin call deadline** - prevention: the call dialog shows amount, deadline, equity and the default if nothing is done; recovery: deposit, close part or close all from the same dialog.
- **Reading the gauge as a score** - prevention: margin is dollars plus percent plus words ("62% used"); recovery: the statement shows each margin and mark entry.
- **Closing the wrong quantity** - prevention: the confirmation names quantity and estimated P&L before commit; recovery: the liquidation receipt is inspectable, and there is no instant undo.
- **A call with a past deadline and no default shown** - prevention: the call dialog states the deadline in day numbers, the equity now, the amount required and exactly what happens if nothing is done, with the default spelled out in words; recovery: deposit, close part or close all are all available from the same dialog.
- **An empty margin gauge read as "safe"** - prevention: the gauge shows posted/required/line with numbers and words, and a position with no mark says "no mark today - not valued as zero"; recovery: the statement lists the last mark and the next posting.

## Emotional experience and pacing

- **Before:** tension - real money is on deposit.
- **During:** focus each night as the mark posts, with the call price visible.
- **After:** relief when the hedge is closed against the sale, or a sober accounting after a liquidation.
- **Peak and ending:** the margin-call decision is the peak; closing the hedge when the grain sells is the ending. Remove shock - a liquidation must have been foreseeable.

## Juice and feedback moments

- **Nightly mark** (level 1): the P&L line posts with the gauge moving; reduced motion: number only; sound: none.
- **Margin call** (level 2): the banner and deadline appear with the amount and choices; reduced motion: static banner; sound: one urgent but soft tone, opt-in.
- **Hedge closed** (level 3): the futures P&L and the physical lot settle into a combined net; reduced motion: final net; sound: none.

## Open questions

- Does the hedge link make a losing futures position feel fair, or is it read too late?
- How much margin education is needed before the first position - a guide or a forced small trade?
- Should a liquidation be reversible at a cost, or is finality the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Opening a position previews margin, fees, call price and worst case.
- [ ] A margin call shows the amount, the deadline and the consequence of inaction.
- [ ] The nightly mark and P&L appear in the journal and on the statement.
- [ ] Liquidation produces an inspectable receipt and a balanced cash/NAV story.
- [ ] The hedge link shows the physical lot and the combined net position.
- [ ] The same seed produces the same marks and the same call timing.
- [ ] No raw tool name, JSON or contract id appears on the position card or dialogs; each contract reads by commodity and expiry.
- [ ] The open-position and close dialogs show cash before → after, margin ratio before → after and worst case together before commitment.
- [ ] Contract quantity and deposit amount are bounded, whole-number where required and defaulted, and a call's deadline, amount and default are all visible.
- [ ] A deposit or close ends in an in-dialog receipt that updates the gauge, and a missing mark says "no mark today", never zero.
- [ ] At 360 px the position card and statement have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced.
- Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it.
- Contract specs, expiries and fees from the catalog.
- Delivery and physical-settlement rules, if futures ever go to delivery.
