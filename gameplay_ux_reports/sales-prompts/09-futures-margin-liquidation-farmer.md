# Futures margin and liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/09-futures-margin-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - futures are real and fully settled in the engine (`buy_futures`, `close_position`, `deposit_futures_margin`, nightly marks, a maintenance floor and forced liquidation), and the Market desk's position book already shows entry/mark, unrealized P&L, margin, floor, expiry, two gauges and a margin-call alert with amount and deadline, but there is no call dialog, no liquidation receipt, no hedge link, no HUD warning and no preview of the call price or worst case before opening a position.

## What the prompt asks for

- A futures position readable at a glance: hedged crop, contract size, entry, current mark and P&L.
- Margin as a living number: posted margin, maintenance line, equity and how far the market can move before a call.
- A margin call as a timed decision: deposit more, close part, close all, or let it liquidate, with the default spelled out.
- The lesson that a losing hedge is still a hedge: the physical grain may gain while the futures lose, and the net is what matters.
- Honest cash and margin: every debit and credit on a statement, nothing invented.
- Forced liquidation as a consequence the player saw coming, not a surprise.
- Guided Farm: a Futures desk, a Holdings position card, a HUD margin gauge when a call is active, and a journal deadline.
- Manual: the order forms, the margin deposit form and Records → Markets → Futures statement.
- AI cockpit: a decision card per futures action with the position snapshot, the margin math and the model's choice, with nightly marks in replay.
- Previews that show notional, margin, fees, call price, worst case, cash before → after and margin ratio before → after.
- In-dialog receipts that update the gauge before the dialog closes.
- Partial closes, a hedge-link view, expiry warnings with roll/close choices, and a statement with debit, credit, balance and a link to the run time.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position card with entry, mark, P&L, margin, floor, expiry | yes | partial | no | `PositionBook` renders all six with `MoneyValue` and a settled/estimate state (`market-depth.tsx:1256-1329`); the typed view carries them (`protocol.ts:1094-1117`). |
| Margin gauge and call visibility | partial | partial | no | Two `MetricGauge`s show margin cover and equity versus floor (`market-depth.tsx:1295-1325`); the alert prints call amount and cure day (`:1221-1254`). |
| Open-position preview of margin, fees, call price, worst case | partial | partial | no | The generic dry-run preview shows engine fields (`action-dialog.tsx:467-505`), but `buy_futures` returns notional, fee and spot only (`markets.ts:1236-1247`) - no call price or worst case. |
| Deposit margin bounded by need and cash | partial | partial | no | Position is a select (`entity-options.ts:221-236`) but the amount is a bare number field with no minimum-to-clear, no "all required" chip and no cash maximum (`markets.ts:1357-1385`). |
| Close a position with P&L preview | partial | partial | no | `close_position` settles the whole position only (`markets.ts:1270-1345`); the form selects a position and the dry run lists exit, P&L, fee and margin released, without a before → after cash block. |
| Partial close | no | no | no | The tool has no quantity argument; it filters the whole position out (`markets.ts:1336-1341`). |
| Margin call as a dialog with choices and a default | no | no | no | The only call surface is the destructive alert inside the Market desk (`market-depth.tsx:1221-1254`); no dialog, no countdown, no "if nothing is done" line. |
| Liquidation receipt | no | no | no | The engine posts a ledger entry and a notice (`market-system.ts:1437-1455`), but no dashboard component renders a liquidation receipt. |
| HUD margin gauge when a call is active | no | no | no | No shell component reads margin state; only the Market and Integrity desks mention futures (`integrity-desk.tsx:1620-1700`). |
| Hedge link: physical lot and combined net | no | no | no | `FuturesPositionView` has no lot reference (`protocol.ts:1094-1117`), and no component computes a combined physical-plus-futures net. |
| Nightly P&L and statement | partial | partial | no | The integrity desk lists mark, floor, margin and a risk badge per record (`integrity-desk.tsx:1620-1700`); there is no dated debit/credit/balance statement or run-time link. |
| Expiry warning with roll/close | no | no | no | Expiry is a static `day N` label (`market-depth.tsx:1290-1293`); there is no roll tool for futures and no warning card. |
| In-dialog receipt that updates the gauge | partial | partial | no | The shared receipt prints money lines (`action-dialog.tsx:907-930`) and the card re-renders from the next context, but nothing updates inside the dialog. |
| Same seed, same marks and call timing | yes | yes | yes | Marks and the maintenance floor are engine functions (`market-system.ts:1358-1455`). |

## Gaps

- The position card leads with a raw engine id in mono (`market-depth.tsx:1261`) and the call alert repeats it (`:1230`), so the player's most urgent number is attached to a code, not a contract name.
- The call alert is a paragraph, not a decision: it lists the amount and cure day but offers no deposit, partial-close or close-all controls and never says what happens by default (`market-depth.tsx:1221-1254`).
- The engine's call clock is three nights (`market-system.ts:1262`), yet nothing shows a day countdown or a "cure by" stamp outside that paragraph.
- `buy_futures` previews no maintenance floor, call price or worst-case loss; the tool computes only margin and fees (`markets.ts:1176-1192`), so the "liquidation was foreseeable" promise fails at the open.
- The deposit form does not default to the amount required, offers no "all required" chip and is not bounded by available cash (`markets.ts:1365-1380`); an over-deposit or a short deposit is discovered only after submission.
- Close is all-or-nothing: no quantity, no "all" chip and no partial-close path (`markets.ts:1336-1341`), so a player cannot de-risk while keeping the hedge.
- There is no hedge-link view, even though the sale lot and the futures position are both in context; the combined net that justifies the hedge is never computed.
- Liquidation is invisible in the UI: the engine posts `Futures liquidated` to the ledger and a `MARGIN_LIQUIDATION` notice (`market-system.ts:1437-1455`), but no receipt, cash/NAV effect or next action is surfaced.
- The statement is a snapshot table (`integrity-desk.tsx:1620-1700`), not a ledger: no date, description, debit, credit, running balance or run-time link.
- No expiry warning, no roll action and no "take delivery" path (`market-depth.tsx:1290-1293`).
- The HUD never warns about an active call, so the deadline is missed by anyone who is not standing in the Market desk.
- The option margin call is mentioned only by an engine alert code (`financial-lifecycle.ts:182-207`), with no player-facing card.

## Proposed UX

- **Futures desk** at the top of the Market tab: a one-line risk summary (`2 positions · margin 62% used · no call`), then position cards, then `New position`.
- **Position card:** `Corn DEC · short 5,000 bu · expires day 344`, entry and mark side by side, unrealized P&L with a sign and the word gain/loss, then a margin strip: `Posted $4,000 · Floor $3,100 · Equity $3,420` and `62% used` in words.
- **Call strip:** when equity is below the floor, a calm amber band replaces the gauge: `Margin call $180 · cure by day 176 (3 nights) · if nothing is done the broker closes the position`. Three buttons: `Deposit`, `Close part`, `Close all`.
- **Open-position sheet:** contract summary (`Corn DEC - Dec 15 - 46 days - $4.94/bu`), quantity stepper, side as two choice cards, then a preview block: notional, initial margin, fee, cash after, `A 1.5% move against you triggers a call` in dollars and percent, and a worst-case line. The expiry is a picker of quoted days, not a typed day number.
- **Deposit sheet:** amount defaulted to the required cure, `All required` chip, maximum equal to available cash, and a preview of the new ratio and cash after; the receipt repeats both and the gauge updates while the dialog is still open.
- **Close sheet:** quantity with an `All` chip, estimated realized P&L beside it, cash and margin release preview, and a confirmation that names the quantity and the estimate.
- **Hedge link panel** on the position: the linked physical lot (picker of stored lots of the same crop), its unrealized gain, the futures P&L and the combined net, with `Not linked - this is a naked position` when empty.
- **Liquidation receipt:** closed quantity, exit price, realized P&L, margin returned, amount still owed, the cash/NAV effect and a plain sentence (`The market moved below your maintenance line and the broker closed the position`).
- **Statement** in Records → Markets → Futures: date, description, debit, credit, balance, linked run time; sortable and filterable by position.
- **Expiry warning** at 30, 14 and 7 days with `Roll` (when a deferred quote exists), `Close`, and `Take delivery` only if the engine supports it.
- **Primary flow:** notice the card and gauge → open the position → read the call price before any call → deposit or close with a preview → read the receipt and the updated gauge → find the nightly line in the journal → close the hedge when the grain sells → see the combined net.

## Data and server needs

- A call-price projection per position (`the price that triggers a call`) from the engine's maintenance model (`market-system.ts:1247-1258`), plus worst-case loss at the floor for the open preview.
- `cashBeforeCents` / `cashAfterCents` and `marginRatioBefore` / `marginRatioAfter` in the deposit and close results so the preview and receipt can show them without recomputation.
- Partial-close support in `close_position` (`markets.ts:1270-1345`): a quantity argument bounded by `quantityBu`.
- A hedge link field from a futures position to an inventory lot, and the physical lot's mark, or a desk projection that joins them.
- A liquidation record (closed quantity, exit, realized, margin returned, owed) persisted for the receipt, beyond the ledger entry and notice (`market-system.ts:1437-1455`).
- A call deadline row in the deadlines projection, not only a notice string, so the journal and HUD can show the countdown.
- A statement route over the margin and settlement ledger entries with a run-time reference.

## Accessibility

- Margin is always dollars, a percent and words (`62% used`), never a bare gauge; the gauge's accessible name states posted, floor and equity.
- P&L direction pairs colour with a sign and the word gain/loss.
- Call alerts are text plus a deadline date; no pulsing red-only banner.
- The statement is a real table with row headers, keyboard sorting and row descriptions.
- Reduced motion stops gauge tweens and number roll-ups; final values appear together (`global.css:216-259`).
- Keyboard path: Futures desk → position card → deposit or close sheet → Review → receipt; Escape closes the sheet without dismissing the call, and focus returns to the card. At 360 px the card and statement stack as labelled rows with no horizontal overflow, and steppers keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has sold grain and knows a hedge locks a price for a physical lot.
- **Likely misconception:** a losing futures position is a failed hedge. The hedge-link panel must show the physical gain beside the futures loss and the combined net.
- **First success:** open one small hedge, post margin, read the nightly P&L line, and see the call price on the card before any call happens.
- **Teaching order:** forward contract, one futures hedge, margin and the mark, the call, then partial closes and the hedge link.
- **Safe practice:** the open sheet previews margin, fee, call price and worst case, and the first hedge is one contract with a guided task.

## Usability risks

- **Not understanding the call deadline** - prevention: the call strip shows amount, deadline in nights, equity now and the default in words; recovery: deposit, close part or close all from the same strip.
- **Reading the gauge as a score** - prevention: dollars, percent and words together; recovery: the statement shows each margin and mark entry.
- **Closing the wrong quantity or position** - prevention: the sheet names the contract and quantity and shows the estimated P&L before commit; recovery: the receipt is inspectable, and there is no instant undo.
- **Trust risk - an empty gauge read as safe** - prevention: the gauge shows posted/required/floor with numbers and a position with no mark says `no mark today - not valued as zero`; recovery: the statement lists the last mark and the next posting.

## Emotional experience and pacing

- **Before:** tension - real money is on deposit.
- **During:** focus each night as the mark posts, with the call price always visible.
- **After:** relief when the hedge is closed against the sale, or a sober accounting after a liquidation.
- **Peak and ending:** the call decision is the peak; closing the hedge when the grain sells is the ending. Remove shock - a liquidation must complete a number the player already saw.

## Juice and feedback moments

- **Nightly mark** (level 1): the P&L line posts and the gauge eases to its new value; reduced motion: number only; sound: none.
- **Margin call** (level 2): the call strip enters with one firm scale and the deadline, with the three choices beside it; reduced motion: static strip; sound: one urgent but soft tone, opt-in.
- **Hedge closed** (level 3, milestone only): the futures P&L and the physical lot settle into one combined net line; reduced motion: final net; sound: none.

## Open questions

- Does the hedge link make a losing futures position feel fair, or is it read too late to help?
- How much margin education is needed before the first position - a guide, or a forced one-contract trade?
- Should a liquidation be reversible at a cost, or is finality the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Opening a position previews margin, fees, call price and worst case.
- [ ] A margin call shows the amount, the deadline and the consequence of inaction.
- [ ] The nightly mark and P&L appear in the journal and on the statement.
- [ ] Liquidation produces an inspectable receipt and a balanced cash/NAV story.
- [ ] The hedge link shows the physical lot and the combined net position.
- [ ] The same seed produces the same marks and the same call timing.
- [ ] No raw tool name, JSON or contract id appears on the position card or sheets; each contract reads by commodity and expiry.
- [ ] The open and close sheets show cash before → after, margin ratio before → after and worst case together before commitment.
- [ ] Contract quantity and deposit amount are bounded, whole-number where required and defaulted, and a call's deadline, amount and default are all visible.
- [ ] A deposit or close ends in an in-dialog receipt that updates the gauge, and a missing mark says "no mark today", never zero.
- [ ] At 360 px the position card and statement have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced (`markets.ts:128-135`, `market-system.ts:1358-1455`).
- Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it.
- Contract specs, expiries and fees from the catalog.
- Delivery and physical-settlement rules, if futures ever go to delivery.
