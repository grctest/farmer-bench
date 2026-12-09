# Futures curve - gameplay UX prompt

> Adapted from `prompts/sales-prompts/10-futures-curve-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a trader who can read the shape of the market across time: the near contract is one price, the deferred is another, and the gap is either a cost to carry or a reward for waiting.

## Goals

- Make the futures curve a first-class, readable object: one row per expiry, with the near and deferred prices side by side.
- Teach contango and backwardation in plain language: "the later contract costs more" versus "the later contract pays more".
- Turn the curve into a decision: hedge with the near, lock the deferred, or roll a position.
- Show the cost of carry honestly: storage, fees and time can eat the apparent gap.
- Keep expiry identity visible on every position and order, so a player can never confuse two contracts.
- If a real curve does not exist, say so instead of showing a fake term structure.

## Where it appears

- **Guided Farm:** a Curve card in the Futures desk, a "near vs deferred" suggestion chip, and the roll action in a position card.
- **Manual:** the futures order form's expiry picker, the market observation's contract list, and Records → Markets → Futures curve.
- **AI cockpit:** a decision card showing the model comparing expiries, choosing one, and the carry outcome over the following days.

## Core loop

1. **Notice.** "The DEC contract is $0.22 above the JUL contract" on the Curve card.
2. **Read.** The player opens the curve board: expiry dates, prices, the gap to spot, and a carry estimate per day.
3. **Compare.** A calculator shows the deferred net after storage, fees and expected convergence.
4. **Choose.** Enter near, enter deferred, or roll an existing position; the order dialog shows the selected expiry in the title and summary.
5. **Confirm.** The order previews entry price, margin, fees for that expiry and the days to convergence.
6. **See.** The position card shows the expiry and the days remaining; the curve board highlights the chosen contract.
7. **Do next.** The player rolls before expiry or closes when the basis converges.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the curve | Futures desk → Curve | commodity | Table and chart of expiries with prices |
| Compare expiries | Curve → Compare | two expiries, quantity | Carry, fees and break-even days |
| Open with an expiry | Futures desk → New | commodity, side, quantity, expiry | Position with a visible expiry |
| Roll a position | Position card → Roll | from expiry, to expiry, quantity | Close near and open deferred, with cost preview |
| Close a position | Position card → Close | quantity | Realized P&L at that expiry's mark |
| Read convergence | Position card → Detail | none | Days to convergence and expected price path |
| Read contract fees | Curve → Fees | expiry | Fee band and what it covers |

## Screens and panels

- **Curve board.** A table: expiry name, date, days out, price, change, open interest proxy (if available), and fee band. Rows are selectable.
- **Curve chart.** Price on the vertical axis, expiry on the horizontal, with spot marked; contango and backwardation labeled in words, not just shape.
- **Carry calculator.** "Deferred is $0.22 higher. Storage and fees over 90 days cost $0.15. Net carry: +$0.07/bu, before price risk."
- **Order ticket.** The expiry is part of the title ("Corn DEC futures") and repeated in the summary, preview and confirmation.
- **Position card.** Expiry, days left, entry, mark for that expiry, P&L, margin and a "roll" action.
- **Empty state.** "No deferred contracts are quoted yet. All futures price at today's spot."

## Feedback and consequences

- Before the trade: the exact expiry, its price, margin, fees and the days to convergence.
- If every expiry quotes the same price, a note says "No term structure: all contracts quote at spot today", so the player is not misled.
- After a roll: a receipt with two legs (close near, open deferred) and the net cost or credit.
- Expiry warnings appear at 30, 14 and 7 days with roll or close actions.
- Convergence is shown as an estimate with its assumption, not a promise.

## Progression and unlocks

- First futures: one expiry, the front month.
- After the first position: the curve board and the expiry picker.
- After the first roll: the carry calculator and convergence countdown.
- Later: multi-expiry positions and a "lock the deferred price" marketing plan.

## Failure and recovery

- **Illiquid expiry:** the order form marks it "thin market" and warns about the wider spread; the player can choose another.
- **Expiry not tradeable:** a plain reason and the list of valid expiries.
- **Roll too late:** the roll dialog says "expires in 2 days" and offers to close instead.
- **No curve available:** the board shows the spot-only state with an explainer, never invented prices.
- **Wrong contract selected:** the expiry is repeated in every step, and the confirmation names it explicitly.

## Workers and automation

- A broker duty can surface a "roll reminder" with the cost.
- An automation can "roll 7 days before expiry if the carry is positive", with a rule summary, one confirmation and a log.
- The plan queue shows a roll as two linked chores.

## Accessibility and comfort

- The curve table is the primary view; the chart is supplementary with a text summary.
- Up/down and contango/backwardation are written words plus color.
- Dates are shown as both season day and calendar-like label.
- Keyboard: table row → detail → order → confirm.
- Reduced motion disables chart morphing.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every futures order and position shows its expiry.
- [ ] The curve board either shows a real term structure or states clearly that none exists.
- [ ] Carry is shown net of storage and fees with its assumptions.
- [ ] Rolling previews both legs and the net cost or credit.
- [ ] The same seed produces the same curve and the same convergence.

## Core dependencies (out of scope)

- Expiry-specific pricing and any term-structure or carry model; if every contract prices at spot, no UI can create a curve.
- Convergence and carry constants from the catalog.
- Expiry-aware fee bands that post to cash.
- Whether positions store an expiry that settlement can distinguish.
