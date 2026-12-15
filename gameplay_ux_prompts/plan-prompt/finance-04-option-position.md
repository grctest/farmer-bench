# Option position - gameplay UX prompt

> Adapted from `prompts/plan-prompt/finance-04-option-position.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You buy the right - not the obligation - to sell or buy a crop at a locked price, pay a small premium now, and then make one satisfying decision before the deadline: exercise if it pays, or walk away if it doesn't. You should feel like a sharp marketer, not someone decoding a spreadsheet.

## Goals

- Make the option legible: what it is, what you paid, what it protects and the one date that matters.
- Let a student compare `Exercise` against `Let it expire` with honest numbers before choosing.
- Show that waiting has a cost and that a missed decision has a consequence, without ambushing the player.
- Connect the option to the rest of the farm: cash needed to exercise, collateral that may be pledged, standing with the buyer and the final NAV line.
- Teach that premium is spent whether or not the option pays off, and that exercise is a market decision, never a free price.

## Where it appears

- **Guided Farm:** a `Money desk` card with a `Market positions` section. An option is a row with a crop icon, direction, size, strike, expiry countdown and a status pill. Selecting it opens an `Option` detail sheet and a `Decide` action. Expiry, margin and settlement events land in the `Inbox` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Markets` / `Finance` -> option actions. The schema form uses an entity picker for open positions, a quantity field with a contract-size helper, and read-only term fields. History rows show premium, mark and settlement.
- **AI cockpit:** a read-only `Option book` panel under recent decisions, plus a per-position timeline (opened -> marked -> decision -> settled) so a model's reasoning and calls can be watched without letting it change terms.

## Core loop

1. The player notices an option row with `Expires in 3 days` and a small value bar.
2. They open it and read a plain summary: "You paid $420 for the right to sell 1,000 bu of corn at $4.80. Today's market is $4.55."
3. They open `Decide` and see two side-by-side previews: `Exercise now` (cash in, grain out, net after premium) and `Let it expire` (premium lost, no further cost).
4. They confirm one choice after a short, specific confirmation.
5. The card closes with a receipt, the journal records the outcome, and the next deadline or opportunity is shown.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open an option | Money desk > Market positions > `Protect a price` | Crop, direction, contract size, expiry window | Shows premium quote and cash needed; confirms and records the position |
| View terms | Option row | None | Read-only sheet: strike, expiry, premium paid, break-even, current value |
| Decide | Option detail > `Decide` | `Exercise` or `Let expire` | Preview, confirm, then exactly one settlement |
| Exercise | Decide sheet | Quantity (default full), confirm | Delivers or receives the underlying at strike and posts cash |
| Let expire | Decide sheet | Confirm | Position closes; premium is shown as spent |
| Set a reminder | Bell icon on the row | Days before expiry | Adds an Inbox reminder and a Deadline wall item |
| Filter or sort | Market positions header | Status, crop, expiry | Narrows the list without changing state |

- The exercise quantity is a whole-contract multiple bounded by the open position and defaults to the full position; the position is picked by crop, direction and expiry from the open list, never by id, and the premium is read-only.

## Screens and panels

- **Option row:** crop icon, `Put` or `Call` pill, size, strike, `expires in N days` countdown, premium paid, current value, status (`open`, `expiring`, `exercised`, `expired`, `settled`).
- **Option detail sheet:** a one-sentence explanation, `What you paid`, `What it protects`, `What happens next`, glossary tooltips for strike, premium and break-even, and the source of each market number ("market price, not your guess").
- **Decide sheet:** two large cards, `Exercise now` and `Let it expire`, each with a plain-language outcome and a net number. A scenario strip shows `If the market rises`, `stays flat`, `falls` so the choice is honest. `Exercise` is disabled with a reason when cash is short.
- **Deadline wall item:** `Option expires - 3 days`, amount at stake, and an `Open option` link.
- **Inbox receipt:** "Option expired. Premium $420 was not recovered." or "Option exercised. 1,000 bu sold at $4.80; $4,800 received; premium paid $420; net $4,380."
- **Records > Options:** a table of all positions with filters, totals and a `Why this number?` drawer per row.
- **Empty state:** "You have no options. An option is a way to lock a price without being forced to trade. See how it works."

## Feedback and consequences

- **Before commitment:** premium cost, cash required to exercise, current mark, break-even and a three-scenario preview. Never a bare `Confirm`.
- **On opening:** cash decreases once, the position appears, and the journal line names the premium and expiry.
- **Each phase or night:** a small time-decay chip on the row. Near expiry the row moves to an `Expiring` group and the Inbox gets one reminder, not a stream of duplicates.
- **On exercise:** one balanced settlement, the underlying moves, and the receipt shows gross, premium already paid and net.
- **On expiry:** the premium is shown as spent, not as a surprise, with a short lesson line about what would have happened at a better price.
- **Standing:** a low-reputation counterparty is shown as a wider premium with a `Standing` tooltip; the player never types a rate.
- **Covenant or lien:** if collateral is pledged or a covenant is near its test, the decide sheet shows a warning and a lender-status link before the player commits.
- **Receipt, in the dialog:** the Decide sheet stays open after settlement with the seal, gross, premium already paid, net, and "Open another option" - the journal line is linked from it, not the only trace.
- **Deal visible before commitment:** the final confirm restates the chosen card in one line ("Exercise 1,000 bu at $4.80; $4,800 in; $420 premium already spent; net $4,380"), so no decision is confirmed from a bare button.

## Progression and unlocks

- Appears after the first harvest sale or the `Finance 101` objective, as one simple put on a crop the player already grows.
- First tutorial: open, read, decide. Second: compare two expiries. Third: see standing and collateral effects.
- Later unlocks allow multiple contracts, a position ladder and a `Hedge planner` suggestion that proposes but never executes a position.
- Mastery badge: "Decided an option before expiry in three seasons" or "Exercised only when the net was positive".

## Failure and recovery

- `Cash needed to exercise is $X; you have $Y.` The next actions are `Let it expire`, `Sell grain` or `Deposit margin`, each a button.
- `This option already settled on day N.` The row is read-only and links to the receipt; no second settlement is possible.
- `You missed the expiry reminder.` The position shows its automatic outcome and the premium is not hidden. The Inbox explains what happened and how to set a reminder next time.
- `Your collateral is pledged.` The exercise or sale path is blocked with a reason and a link to `Lender desk > Release lien`.
- `Covenant review is on day 306.` A preview shows the test, the current value and the margin.
- A rejected attempt leaves the position and cash untouched, and the error is plain-language with one next step.

## Workers and automation

- The `market advisor` role can surface a suggestion card: "Corn is above your strike; exercising now beats letting it expire by $X." It is advisory and always requires the player's confirm.
- A `broker` or `record keeper` duty can add reminders and receipts to the Inbox; it cannot trade.
- The AI cockpit shows the model's option calls, the terms it read and the settlement it produced, with a `human approval` badge for anything the player must confirm.

## Accessibility and comfort

- Full keyboard path: row -> detail -> decide -> confirm; focus is trapped in the dialog and returns to the row.
- Status is never colour-only: text labels and icons accompany every pill.
- The value bar has an accessible text alternative ("current value $120 of $420 premium").
- Numbers use thousands separators, currency symbols and units; the glossary explains every term in one sentence.
- Motion is a gentle rise and fade and respects `prefers-reduced-motion`.
- The deadline is phase-based, not a real-time timer, so a student can pause and think.
- At 360 px the two Decide cards stack as 44 px tap targets and the scenario strip becomes labelled rows instead of sideways-clipped text.
- Axe serious/critical clean on the Decide sheet; each card's accessible name carries its net number, not only "Exercise now".

## Player mental model and learnability

- **Prerequisites:** the student knows a price can move and that a contract is a commitment; an option is a right, not an obligation.
- **Likely misconception:** the premium is refundable if the option is not exercised. The premium is spent on opening; the Decide sheet must show "Let it expire" as premium lost with no further cost.
- **First success:** open one put on a crop they grow, read the terms, and make a decide choice with both previews visible.
- **Teaching order:** what an option is, premium and break-even, the expiry countdown, exercise versus expire, cash and collateral effects.
- **Safe practice:** one small contract on a crop already harvested, with a reminder set before expiry.

## Usability risks

- **Exercising without enough cash** - prevention: the Exercise button is disabled with the shortfall and the reason; recovery: `Let it expire`, `Sell grain` or `Deposit margin` buttons.
- **Missing the expiry** - prevention: the row countdown, one Inbox reminder and the Deadline wall item; recovery: the automatic outcome appears with a receipt and a lesson line.
- **Reading the current value as guaranteed** - prevention: the detail labels the market number as the game's price, not the player's guess; recovery: the three-scenario strip shows rise, flat and fall.
- **Double-settling an option** - prevention: a settled row is read-only; recovery: it links to the receipt.
- **A disabled Exercise explained only by a tooltip** - prevention: the shortfall is printed under the button ("$1,200 needed, $800 on hand"); recovery: the three next-step buttons stay visible.
- **A missing mark shown as $0** - prevention: before a mark exists the row says "no mark yet", never $0; recovery: the detail shows the last mark with its day once it posts.

## Emotional experience and pacing

- **Before:** curiosity with a little market tension.
- **During:** weighing exercise against expiry with the two big preview cards.
- **After:** satisfaction at a good decision or a calm acceptance of a lost premium.
- **Peak and ending:** the Decide confirm is the peak; the receipt with net after premium is the ending.

## Juice and feedback moments

- **Option opened** (level 1): the row slides in with premium and expiry and the value bar starts; reduced motion: instant row; sound: none.
- **Decide sheet** (level 1): the two cards show net outcomes side by side; reduced motion: same; sound: none.
- **Exercise settled** (level 3): the underlying moves, the cash posts and the receipt lines count up; reduced motion: final receipt; sound: none.
- **Expiry** (level 1): the row closes with a quiet "premium spent" note; reduced motion: same; sound: none.

## Open questions

- Does a student understand "right, not obligation" after one option or after one expiry?
- Is the three-scenario strip enough to make exercise versus expiry feel honest?
- When should the game push a reminder versus let a student miss one on purpose?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain premium, strike, break-even and expiry after one option.
- [ ] The exercise decision shows cash needed, net after premium and what happens if the player does nothing.
- [ ] A missed deadline produces a clear receipt, never a silent loss or a crash.
- [ ] A pledged-asset or covenant block names the reason and the release path.
- [ ] The option's terms and market value are always the game's numbers; the player cannot type a price.
- [ ] The AI cockpit can replay the model's option decision without changing the farm.
- [ ] No raw tool name, JSON or position id appears on the row, detail or Decide sheet; the option is named by crop, direction and expiry.
- [ ] Every number is bounded and unit-labelled (bu, $, days), the exercise quantity defaults to the full position, and the premium is read-only.
- [ ] Both previews - exercise net and expiry loss - are visible with the scenario strip before the one confirmation, and the receipt shows gross, premium and net.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and status is text plus icon.
- [ ] A test names the read-only settled row and the cash-shortfall disable reason.

## Core dependencies (out of scope)

- The premium curve, exercise rule and settlement amounts are engine-owned; the frontend can only present and preview them.
- A read-only quote or mark view with intrinsic value and break-even is needed so the decide sheet is not client-side arithmetic.
- Nightly expiry and settlement notices must reach the Inbox and Deadline wall.
- Margin, standing and lien gates must be exposed as structured reasons with an enabling tool.
- If the engine cannot preview exercise without mutating state, a dry-run preview endpoint is a dependency.
