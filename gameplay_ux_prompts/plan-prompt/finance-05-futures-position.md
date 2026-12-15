# Futures position - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-05-futures-position.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You hedge a crop like a professional marketer and learn to live with the thing that makes futures exciting and scary: the position is marked to market every night, and a losing day can trigger a margin call. You want to feel the tension of a margin gauge, the relief of curing a call in time, and the sting of realizing a loss can exceed the margin you put up.

## Goals

- Teach what a futures contract is: a promise to deliver or take delivery, with margin as a good-faith deposit, not a price.
- Make profit and loss visible every day, with a plain explanation of why the number moved.
- Make a margin call impossible to miss and possible to cure: clear amount, clear deadline, clear next action.
- Show the convergence clock: as delivery approaches, the futures price pulls toward the cash price, and nightly carry quietly changes the position.
- Show the real downside: losses beyond margin become money owed, and a missed cure can liquidate the position.
- Keep the hedge connected to the grain it protects, so the player sees the offset between cash crop and futures position.

## Where it appears

- **Guided Farm:** a `Money desk` card with a `Futures` section. Each position is a row with crop, direction, contracts, entry price, current price, unrealized P&L and a `Margin` mini-gauge. A margin call is a pinned `Needs attention` banner above the chore groups. Actions live in the row and in the action dialog.
- **Manual:** `More tools` -> `Markets` -> futures actions. The schema form offers an entity picker for open positions, a `Deposit margin` action and a read-only settlement history.
- **AI cockpit:** a `Risk monitor` panel with position exposure, margin floor, cure deadline and the model's last decision, plus a replay of the settlement line it caused.

## Core loop

1. The player sees a futures row and a margin gauge that has slipped from green to amber overnight.
2. They open it and read: "Corn fell $0.12. Your position is down $600. Margin balance $1,400 against a $1,100 maintenance floor. No call yet."
3. The next night the gauge turns red: "Margin call: deposit $350 by day 18." Two buttons appear: `Deposit margin` and `Sell position`.
4. The player previews a deposit, confirms, and watches the gauge refill.
5. They check the hedge comparison: the cash grain value rose while the futures lost, so the farm is still protected. The lesson is the point.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a position | Money desk > Futures > `Hedge a crop` | Crop, contract month, contracts, direction | Quote, margin required and max loss preview; confirms and records the position |
| Deposit margin | Position row or call banner | Amount (with `Cure fully` shortcut) | Posts cash to margin and clears or reduces the call |
| Sell or close | Position detail | Contracts, confirm | Realizes P&L and returns remaining margin or books a payable |
| Roll the month | Position detail > `Roll` | Target month | Closes and reopens in one previewed plan |
| View settlement history | Position detail | None | Daily mark, P&L, margin balance and floor |
| Compare to cash crop | Position detail > `Hedge view` | Crop lot | Side-by-side cash and futures value so the hedge is understandable |
| Enable auto-cure reminder | Call banner | Threshold | Inbox and Deadline wall reminders; never trades on its own |

- Contracts is a whole-number field bounded by the open position and the broker's limit, the deposit amount defaults to the exact shortfall with a `Cure fully` shortcut, and the position picker lists open months by crop and direction, never by id.

## Screens and panels

- **Position row:** crop, `Long` or `Short`, contracts, entry, current, `Unrealized +$X` in green or red, margin gauge, status (`healthy`, `watch`, `call`, `cured`, `liquidated`).
- **Margin gauge:** a horizontal band with the maintenance floor marked and the current balance; labels `Below floor`, `Cure by day N`, `Cushion $X`.
- **Call banner:** pinned, high contrast, with the exact shortfall, deadline, and two primary choices. It cannot be dismissed without choosing `Remind me later`.
- **Position detail:** tabs `Position`, `Margin`, `Settlement`, `Hedge view`. Every number has a `Why?` tooltip. The `Position` tab shows a convergence clock (`N days to delivery`) and a one-line carry cost for the night.
- **Deposit sheet:** amount, `Cure fully` shortcut, wallet after deposit, and a warning that margin is not a fee but can be lost.
- **Liquidation receipt:** what happened, the price used, the loss, any remaining payable, and a `What to do next` list.
- **Records > Futures:** full history with filters and a per-day P&L table.
- **Empty state:** "No futures positions. A futures contract lets you lock a price, but you must keep margin on deposit. See how margin works."

## Feedback and consequences

- **Before commitment:** margin required, maintenance floor, a `what if price moves +/-` scenario table, and the maximum loss to the player's cash. The player must see that futures can lose more than the margin deposited.
- **Every night:** one line in the journal: price move, P&L delta, margin balance, floor and status. No unexplained changes.
- **On a call:** banner, Inbox entry, Deadline wall item and a badge on the Money desk. One notice per call, not per tick.
- **On cure:** the gauge refills with an animation that respects reduced motion; the banner turns into `Cured - $350 deposited`.
- **On missed cure:** the liquidation preview is shown before the deadline when possible, and the receipt after. Losses past margin are labelled `Owed to broker` and appear in the payable wall and NAV.
- **Standing:** a low standing score raises the maintenance floor; the tooltip says "Your standing with this counterparty raised the cushion required", never a raw multiplier.
- **Covenant or lien:** a call that coincides with a covenant review shows both risks in one panel with separate next actions.
- **Receipt, in the dialog:** a deposit or close keeps the position detail open with the seal, the amount, the new margin balance against the floor and the resulting status; a liquidation receipt stays until dismissed rather than becoming a toast.
- **Deal visible before commitment:** the deposit sheet restates shortfall, wallet before → after and what remains at risk after the deposit; the close preview shows realized P&L and the margin returned or owed.

## Progression and unlocks

- Unlocks with the first forward contract or the `Marketing tools` objective, starting with one short hedge on a single crop.
- Tutorial 1: read the gauge. Tutorial 2: cure a call. Tutorial 3: see how a loss past margin becomes payable.
- Later: multiple contract months, rolling, spread positions and a `Hedge ratio` suggestion that is advisory only.
- Mastery badge: "Cured a margin call before deadline" and "Finished a season with a hedge that matched the crop sold".

## Failure and recovery

- `Margin call: $350 short by day 18.` The next actions are `Deposit margin`, `Sell part of the position`, or `View cash`.
- `Not enough cash to cure.` Shows the shortfall, the effect of selling one contract, and links to `Sell grain` or the `Emergency microloan`.
- `Position liquidated.` A receipt names the price and the realized loss, shows any remaining payable, and offers `Review the settlement` rather than a dead end.
- `A second settlement was blocked.` The position is read-only and the existing settlement is linked.
- `A pledged asset blocks this sale.` The block names the lien and the release path.
- A rejected order changes nothing and keeps the position, margin and cash exactly as they were.

## Workers and automation

- A `market analyst` role can post a suggestion: "Your hedge covers 60% of expected corn; a margin call would need $X." Advisory only.
- A `bookkeeper` duty can reconcile the margin deposits and receipts and flag a mismatch in the Inbox.
- Automation may remind and pre-fill a deposit, but a deposit or trade always needs a human confirm; an auto-trade toggle, if ever offered, must be opt-in with a clear risk summary.
- The AI cockpit shows the model's margin calls, cures and liquidations as a timeline with the exact journal lines.

## Accessibility and comfort

- Margin status is expressed with words, a shape icon and colour; the gauge has a text label for screen readers.
- The call deadline is not a real-time countdown; it advances with game days, so a student can plan.
- Keyboard path from banner to deposit sheet to confirm; focus returns to the banner.
- Numbers include signs, separators and units; losses are never ambiguous.
- Scenario tables are real tables, not colour-coded heat maps alone.
- Reduced motion removes gauge animation but keeps the state change.
- At 360 px the margin gauge and call banner stack with 44 px `Deposit margin` and `Sell position` buttons and no horizontal overflow; the settlement table becomes labelled rows.
- Axe serious/critical clean on the call banner and deposit sheet; the gauge's accessible name carries the same balance, floor and cushion shown visually.

## Player mental model and learnability

- **Prerequisites:** the student knows a forward price locks a sale and that a futures position is marked daily.
- **Likely misconception:** margin is a fee or a maximum loss. Margin is a deposit, and losses can exceed it; the deposit sheet and scenario table must say so before the first position.
- **First success:** open one short hedge, read the gauge, and cure a small margin call before its deadline.
- **Teaching order:** the position row, the margin gauge, the nightly mark, a call and its cure, the hedge view, liquidation as the last lesson.
- **Safe practice:** one contract on a single crop with a margin cushion large enough for the first call to be small.

## Usability risks

- **Treating the maintenance floor as a target** - prevention: the gauge marks the floor and labels the cushion in dollars; recovery: the call banner states the exact shortfall and deadline.
- **Ignoring a call until liquidation** - prevention: the call is pinned, high contrast, and cannot be dismissed without "Remind me later"; recovery: the liquidation preview appears before the deadline when possible.
- **Reading unrealized P&L as cash** - prevention: the row separates unrealized P&L from the margin balance; recovery: the settlement history shows the daily marks.
- **Expecting the hedge to cancel every loss** - prevention: the hedge view shows cash crop and futures side by side; recovery: the explanation notes basis and timing differences.
- **A disabled `Deposit margin` with an invisible reason** - prevention: the shortfall against the wallet prints beside it; recovery: `Sell part of the position` and the emergency microloan stay offered.
- **A missing unrealized P&L read as $0** - prevention: before the first mark the row says "awaiting first mark"; recovery: the settlement tab shows the mark with its day once it posts.

## Emotional experience and pacing

- **Before:** confident curiosity about hedging.
- **During:** nightly tension at the gauge, then focused relief while curing a call.
- **After:** a lesson that feels earned: the farm was protected even when the position lost.
- **Peak and ending:** the call-and-cure night is the peak; the hedge view comparison is the ending.

## Juice and feedback moments

- **Nightly mark** (level 1): one journal line with price move, P&L delta, margin and floor; reduced motion: same; sound: none.
- **Call banner** (level 2): the gauge turns red and the banner pins with both buttons; reduced motion: static red with text; sound: none.
- **Cure** (level 2): the gauge refills to its new level and the banner becomes "Cured - $350 deposited"; reduced motion: instant refill; sound: none.
- **Liquidation** (level 3): the receipt lays out price, loss and payable; reduced motion: final receipt; sound: none.

## Open questions

- Which scenario teaches "losses can exceed margin" best - a near-miss, a real liquidation, or the table?
- Does the nightly mark feel like tension or like noise after a few days?
- Should the first hedge be on a crop the player has already sold, to keep the lesson clean?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain maintenance margin and why a position can lose more than the margin deposited.
- [ ] A margin call always shows the shortfall, the deadline and at least two legal next actions.
- [ ] Losses past margin appear in the payable wall and NAV, never silently vanish.
- [ ] A missed call produces a liquidation receipt with a recovery path, not a crash or a dead end.
- [ ] The hedge view makes the relationship between the cash crop and the futures position understandable.
- [ ] The AI cockpit can replay each mark, call and cure without changing the farm.
- [ ] No raw tool name, JSON or position id appears on the row, banner or receipt; the position is named by crop, month and direction.
- [ ] Every number is bounded and unit-labelled ($, contracts, days), the deposit defaults to the shortfall, and margin figures are read-only.
- [ ] The call banner shows shortfall, deadline and two legal actions, and every deposit or close ends in an in-dialog receipt.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and margin status is word + shape + colour.
- [ ] A test names the liquidation receipt recovery path and the "owed to broker" payable.

## Core dependencies (out of scope)

- Margin rates, maintenance floor and standing uplift are engine-owned; the frontend only displays and previews them.
- The nightly mark and settlement must expose per-position P&L, margin balance and floor as structured data.
- Margin-call and cure-deadline notices need to reach the Inbox and Deadline wall.
- The payable treatment of losses beyond margin must be readable in the obligations view.
- Liquidation outcome and its recovery path must be exposed before the UI can promise a fair warning.
