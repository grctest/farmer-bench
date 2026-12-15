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

- **Expiry picker:** each row is a selectable option showing expiry name, date, days out, price and fee band ("Corn DEC - Dec 15 - 46 days - $4.94 - fee $12"), never a typed contract id; thin markets stay listed and disabled with their reason.
- **Compare expiries:** two expiry pickers defaulted to the nearest and the next liquid one, quantity a bounded whole number of contracts with the carry and break-even days updating live.
- **Roll:** from-expiry is fixed to the position's expiry, to-expiry is a picker of valid deferred contracts, quantity is bounded by open contracts with "all" as a chip, and the two-leg cost preview updates as either changes.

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
- In-dialog receipt after a roll: both legs (close near at its mark, open deferred at its price), fees per leg and the net cost or credit, with the expiry named on each line, plus `Do another`.
- Deal before commitment: the order dialog repeats the chosen expiry in the title, the summary and the review, and shows margin, fees and days to convergence together - the position card afterwards must match that review line for line.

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
- Keyboard path: Curve card → contract row → compare → order or roll dialog → Review → receipt, with rows selectable by arrow keys, Escape closing the dialog and focus returning to the row.
- At 360 px the curve table renders as one labelled card per expiry with no horizontal overflow, steppers keep 44 px targets, and axe is clean for serious/critical; contango and backwardation are read as words in the row, not only from the chart's shape.

## Player mental model and learnability

- **Prerequisites:** the student has opened a futures position and understands an expiry month.
- **Likely misconception:** the deferred contract is just the near price later. The curve board must show each expiry's own price and label contango or backwardation in words.
- **First success:** read two expiries side by side, run the carry calculator, and roll a tiny position with both legs on the receipt.
- **Teaching order:** read the curve, compare expiries, choose an expiry, roll before expiry, then read convergence.
- **Safe practice:** the compare and carry tools are read-only, and the roll previews both legs and the net before commitment.

## Usability risks

- **Trading the wrong expiry** - prevention: the expiry is in the title, the summary, the preview and the confirmation; recovery: the receipt names both contracts.
- **Reading a term structure that does not exist** - prevention: if all expiries quote at spot, the board says so; recovery: no chart is drawn, only the spot state with an explainer.
- **Rolling too late** - prevention: expiry warnings at 30, 14 and 7 days; recovery: the roll dialog offers to close instead when two days remain.
- **An illiquid expiry disabled with no reason** - prevention: thin-market rows stay in the picker, greyed with "thin market - wider spread" and the spread shown; recovery: the next liquid expiry is suggested one row down.
- **A missing deferred quote read as the same price** - prevention: an expiry with no quote says "not quoted yet" and the board states whether a term structure exists; recovery: the spot-only explainer with no chart drawn.

## Emotional experience and pacing

- **Before:** curiosity about the shape of the market.
- **During:** comparison - near versus deferred with carry net of storage.
- **After:** clarity about whether waiting pays after costs.
- **Peak and ending:** the carry calculator's verdict is the peak; the roll receipt with two legs is the ending.

## Juice and feedback moments

- **Curve board loads** (level 1): expiry rows build with prices and the contango or backwardation label; reduced motion: all rows at once; sound: none.
- **Carry calculator** (level 1): the net carry line appears with its assumptions; reduced motion: same; sound: none.
- **Roll executed** (level 2): two legs post on the receipt with the net cost or credit; reduced motion: static receipt; sound: none.

## Open questions

- Do students grasp contango faster from the words, the chart, or the carry example?
- If every contract prices at spot, does the empty-curve explainer still teach anything?
- Should rolling be automated by default once the carry is positive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every futures order and position shows its expiry.
- [ ] The curve board either shows a real term structure or states clearly that none exists.
- [ ] Carry is shown net of storage and fees with its assumptions.
- [ ] Rolling previews both legs and the net cost or credit.
- [ ] The same seed produces the same curve and the same convergence.
- [ ] No raw tool name, JSON or contract id appears on the curve board or order dialog; each expiry reads by commodity, month and date.
- [ ] The expiry is repeated in the order title, summary and review, and margin, fees and days to convergence appear together before commitment.
- [ ] Contract quantity is bounded and whole-number, and a thin or unquoted expiry is disabled with its reason or labelled "not quoted yet".
- [ ] A roll ends in an in-dialog receipt with both legs and the net cost or credit.
- [ ] At 360 px the curve table has no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Expiry-specific pricing and any term-structure or carry model; if every contract prices at spot, no UI can create a curve.
- Convergence and carry constants from the catalog.
- Expiry-aware fee bands that post to cash.
- Whether positions store an expiry that settlement can distinguish.
