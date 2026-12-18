# Option position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-04-option-position.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The server publishes exactly the fields the prompt needs — `OptionPositionView` carries crop, call/put, side, size, strike, premium, mark, status, expiry and P&L (`protocol.ts:1222-1236`) — and the Market desk renders a compact "Positions & options" panel with option rows showing direction/kind, quantity @ strike, status, premium, premium total, a break-even and an unmarked state (`market-depth.tsx:1638-1686`). "Open an option" and "Settle an option" are curated actions (`action-catalog.ts:869-883`) and positions are offered as entity pickers (`entity-options.ts:221-230`). What is absent is the decision experience: no two-card Decide sheet comparing `Exercise now` against `Let it expire`, no three-scenario strip, no cash-shortfall disable reason, no in-dialog settlement receipt, and no reminder/Deadline-wall item. Position ids are printed raw and the AI trace has no dedicated option decision grouping.

## What the prompt asks for

- Make the option legible: what it is, what was paid, what it protects, and the one date that matters.
- Let a student compare `Exercise` against `Let it expire` with honest numbers before choosing.
- Show that waiting has a cost and a missed decision has a consequence without ambushing the player.
- Connect the option to cash needed to exercise, collateral, standing and the final NAV line.
- Teach that premium is spent whether or not the option pays off, and that exercise is a market decision, never a free price.
- Guided Farm: Money desk card, Market positions row, Option detail sheet, Decide action, Inbox/Deadline wall events.
- Manual: More tools → Markets/Finance, entity picker, contract-size helper, read-only terms, history with premium/mark/settlement.
- AI cockpit: read-only Option book panel and a per-position timeline (opened → marked → decision → settled).
- Whole-contract exercise quantity defaulting to full, premium read-only, in-dialog receipt, deal restated before the one confirmation.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Option row with crop, direction, size, strike, expiry, status | yes | yes | no | Option rows in `PositionBook` (`market-depth.tsx:1638-1652`) |
| Premium paid and premium total | yes | yes | no | "Premium" and "Premium total" lines (`market-depth.tsx:1653-1661`) |
| Break-even and current mark | partial | partial | no | Break-even computed from strike ± premium (`market-depth.tsx:1662-1669`); mark or "unmarked" (`:1670-1675`) |
| Expiry date / countdown | partial | partial | no | `expiresDay` or "not published" (`market-depth.tsx:1676-1681`); no days-left countdown |
| Open an option / settle an option actions | partial | partial | no | Curated actions (`action-catalog.ts:869-883`); generic form |
| Position picked by name, not id | partial | partial | no | Entity options built from `marketPositions` (`entity-options.ts:221-230`); `EntityPicker` shows labels (`game-ui.tsx:1071-1131`) |
| Decide sheet with two side-by-side previews | no | no | no | No Decide sheet symbol; `ActionDialog` is generic (`action-dialog.tsx:471-549`) |
| Scenario strip (rise / flat / fall) | no | no | no | No scenario strip in the frontend |
| Cash-shortfall disable reason | no | partial | no | Action chips show availability reason in `title` (`action-dock.tsx:57-92`), not a cash shortfall with next steps |
| Reminder + Deadline wall item | no | no | no | No reminder control for positions; generic obligations rail (`finance-desk.tsx:1679-1747`) |
| In-dialog receipt with gross, premium, net | partial | partial | no | Generic `ToolReceipt` stays open (`action-dialog.tsx:1043-1134`); settlement lines labelled (`settlement-preview.ts:37-49`) |
| No raw position id on player surfaces | no | no | no | `option.id` rendered in `font-mono` (`market-depth.tsx:1643`) |
| Records > Options with filters and "Why this number?" | no | partial | no | `RecordsDialog` lists raw kind/id (`records-dialog.tsx:34-36`) |
| AI replay of the option decision | no | no | partial | `open_option`/`settle_option` map to `market`, not a dedicated option domain (`decision-trace.ts:80-92`) |

## Gaps

- **No Decide sheet.** `settle_option` is a curated action with `extraInputs: ['positionId']` (`action-catalog.ts:876-883`), opened through the generic Details → Review wizard (`action-dialog.tsx:471-505`). A student confirms from a button labelled `Do it` (`:481`) with no side-by-side exercise/expire previews.
- **No scenario honesty.** The position panel shows one mark and a computed break-even (`market-depth.tsx:1662-1675`); there is no "if the market rises / stays flat / falls" strip, and no label that the mark is the game's published price rather than a player guess.
- **Premium-loss lesson is missing.** The panel shows premium as a value, not as "spent whether or not this pays". The expiry outcome would arrive through the generic journal, which also prints raw `entry.tool` (`journal-panel.tsx:533`).
- **Cash and collateral gates are invisible.** No sheet states "cash needed to exercise is $X; you have $Y" with `Let it expire`, `Sell grain` or `Deposit margin` buttons. `SaleGateBanner` is the house gate component (`sale-gate-banner.tsx:48-141`) but is not wired to option exercise.
- **No reminders.** There is no bell on the row, no one-time Inbox reminder and no Deadline-wall item tied to expiry; the obligations rail is generic (`finance-desk.tsx:1679-1747`).
- **Raw ids and client arithmetic.** `option.id` is `font-mono` (`market-depth.tsx:1643`) and break-even is recomputed in the browser as `strike ± premium` (`:1664-1668`) rather than read from a quoted value.
- **No empty-state teaching.** The panel says "No open futures or option positions" (`market-depth.tsx:1515-1523`) rather than explaining what an option is.
- **No dedicated AI option view.** The trace groups these tools under generic `market` (`decision-trace.ts:80-92`), so a model's option calls and settlements cannot be watched as an option book.

## Proposed UX

- **Option row (reuse `PositionBook`):** crop, `Put`/`Call` word + icon, size, strike, `expires in N days`, premium paid, current value and a status pill (`market-depth.tsx:1638-1652`). Replace `font-mono` id with a name built from crop + direction + expiry, with the id in a details disclosure.
- **Option detail sheet (same panel):** a one-sentence explanation, "What you paid", "What it protects", "What happens next", one-sentence glossary tooltips for strike/premium/break-even, and a source label ("market price, not your guess"). Read break-even from a projected quote where available.
- **Decide sheet (new dialog, not a new desk):** two large cards, `Exercise now` (cash in, grain out, net after premium) and `Let it expire` (premium lost, no further cost), each with a net number in its accessible name. A scenario strip shows `If the market rises / stays flat / falls`. `Exercise` is disabled with the shortfall printed under it and three next-step buttons.
- **Confirm and receipt:** the final confirm restates the chosen card in one line ("Exercise 1,000 bu at $4.80; $4,800 in; $420 premium already spent; net $4,380"). The sheet stays open after settlement with the seal, gross, premium, net and `Open another option` (`action-dialog.tsx:1043-1134`).
- **Reminder:** a bell on the row sets an Inbox reminder and a Deadline-wall item; near expiry the row moves into an `Expiring` group. One notice per option, not a stream.
- **Gate warnings:** if collateral is pledged or a covenant is near its test, the Decide sheet shows a reason and a lender-status link before commitment (reuse `SaleGateBanner`'s ordered blocks, `sale-gate-banner.tsx:69-133`).
- **Modes:** Guided Farm gets the two-card Decide sheet and a level-3 exercise settlement; Manual gets a dense option table with the same read-only terms; AI cockpit gets an option timeline with `AI`/`Human approval` badges (`PlayScreen.tsx:485`).
- **Never:** a typed price, a bare `Confirm`, or a missing mark shown as $0 ("unmarked" is already the honest copy, `market-depth.tsx:1672-1675`).

## Data and server needs

- The typed `OptionPositionView` already exists (`protocol.ts:1222-1236`) and `positionsView` projects it (`observation.ts:544-558`). Add `expiresInDays`, a quoted break-even and a value bar basis so the UI need not compute `strike ± premium` itself.
- Publish a dry-run exercise preview with cash required, gross, premium already spent, net and the quantity bound — the current preview only reports changed sections and a state digest (`action-dialog.tsx:530-549`).
- Publish a structured cash-shortfall reason with enabling tools (`Sell grain`, `Deposit margin`) and a structured collateral/covenant block.
- Publish one-time expiry reminders to the Inbox and Deadline wall; add an `option` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed option section to the run report.
- Privacy: counterparties are game entities; no personal data. Provider/seed fields are redacted separately (`redact.ts:25-45`, `observation.ts:255-278`).

## Accessibility

- Keyboard: row → detail → Decide → confirm; focus trapped in the sheet and returned to the row. Status is word + icon, never colour alone (`sale-gate-banner.tsx:23-38`).
- The value bar has a text alternative; numbers use separators, currency symbols and units; glossary explains each term in one sentence.
- Motion is a gentle rise/fade respecting `prefers-reduced-motion`; decision surfaces stay at level 0-1.
- The deadline is phase-based, not a real-time timer, so a student can pause and think.
- 360 px: the two Decide cards stack as 44 px tap targets and the scenario strip becomes labelled rows; axe serious/critical clean with accessible names carrying net numbers, not just "Exercise now".

## Player mental model and learnability

- **Prerequisites:** a price can move and a contract is a commitment; an option is a right, not an obligation.
- **Likely misconception:** the premium is refundable if the option is not exercised. The Decide sheet must show `Let it expire` as premium lost with no further cost.
- **First success:** open one put on a crop already grown, read the terms and make a Decide choice with both previews visible.
- **Teaching order:** what an option is → premium and break-even → expiry countdown → exercise vs expire → cash and collateral effects.
- **Safe practice:** one small contract on an already-harvested crop with a reminder set before expiry; the dry-run shows both outcomes before commitment.

## Usability risks

- **Exercising without enough cash** - prevention: `Exercise` disabled with the shortfall printed under it; recovery: `Let it expire`, `Sell grain` or `Deposit margin` buttons.
- **Missing the expiry** - prevention: row countdown, one Inbox reminder and a Deadline-wall item; recovery: the automatic outcome appears with a receipt and a lesson line.
- **Trust risk: current value read as guaranteed** - prevention: label the mark as the game's price, not the player's guess (`market-depth.tsx:1662-1675` computes break-even client-side); recovery: the scenario strip shows rise, flat and fall.
- **Disabled option explained only by a tooltip** - prevention: shortfall printed under the button ("$1,200 needed, $800 on hand"); recovery: three next-step buttons stay visible.
- **Double-settling** - prevention: a settled row is read-only; recovery: it links to the receipt.
- **A missing mark shown as $0** - prevention: "unmarked" copy is already used (`market-depth.tsx:1672-1675`); recovery: the detail shows the last mark with its day once it posts.

## Emotional experience and pacing

- **Before:** curiosity with a little market tension.
- **During:** weighing exercise against expiry with the two big preview cards.
- **After:** satisfaction at a good decision or calm acceptance of a lost premium.
- **Peak and ending:** the Decide confirm is the peak; the receipt with net after premium is the ending.

## Juice and feedback moments

- **Option opened** (level 1): row slides in with premium and expiry and the value bar starts; reduced motion: instant row; sound: none.
- **Decide sheet** (level 1): two cards show net outcomes side by side; reduced motion: same; sound: none.
- **Exercise settled** (level 3): underlying moves, cash posts and receipt lines count up; reduced motion: final receipt; sound: none.
- **Expiry** (level 1): row closes with a quiet "premium spent" note; reduced motion: same; sound: none.

## Open questions

- Does a student understand "right, not obligation" after one option or after one expiry?
- Is the three-scenario strip enough to make exercise versus expiry feel honest?
- When should the game push a reminder versus let a student miss one on purpose?

## Acceptance criteria

- [ ] A student can complete the option cycle without JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation; the result is visible in the journal/inbox.
- [ ] A student can explain premium, strike, break-even and expiry after one option.
- [ ] The exercise decision shows cash needed, net after premium and what happens if the player does nothing.
- [ ] A missed deadline produces a clear receipt, never a silent loss or a crash.
- [ ] A pledged-asset or covenant block names the reason and the release path.
- [ ] Terms and market value are the game's numbers; the player cannot type a price.
- [ ] No raw tool name, JSON or position id appears on the row, detail or Decide sheet.
- [ ] Exercise quantity is whole-contract, defaults to full, and premium is read-only.
- [ ] Both previews and the scenario strip are visible before the one confirmation; the receipt shows gross, premium and net.
- [ ] The AI cockpit can replay the model's option decision without changing the farm.
- [ ] At 360 px no horizontal overflow, 44 px targets, axe serious/critical clean, status is text + icon.
- [ ] A test names the read-only settled row and the cash-shortfall disable reason.

## Core dependencies (out of scope)

- The premium curve, exercise rule and settlement amounts are engine-owned; the frontend can only present and preview them.
- A read-only quote/mark view with intrinsic value and break-even is needed so the Decide sheet is not client-side arithmetic (`market-depth.tsx:1664-1668` currently computes it).
- Nightly expiry and settlement notices must reach the Inbox and Deadline wall.
- Margin, standing and lien gates must be exposed as structured reasons with enabling tools.
- If the engine cannot preview exercise without mutating state, a dry-run endpoint is a dependency (`action-dialog.tsx:530-549` only reports changed sections).
