# Futures margin and liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/09-futures-margin-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - futures are real and fully settled in the engine (`buy_futures`, `close_position`, `deposit_futures_margin`, nightly marks, a maintenance floor and forced liquidation), and the Market desk's position book shows entry/mark, unrealized P&L, margin, floor, expiry, two gauges and a margin-call alert with amount and cure day (`market-depth.tsx:1508-1688`). But there is no call dialog with choices, no liquidation receipt, no hedge link, no HUD warning, no call row in the journal deadlines, and no preview of the call price or worst case before opening; worse, the "Margin cover" gauge divides the whole margin account by one position's margin, so it can overstate cover.

## What the prompt asks for

- A futures position readable at a glance: hedged crop, contract size, entry, current mark and P&L.
- Margin as a living number: posted margin, maintenance line, equity and how far the market can move before a call.
- A margin call as a timed decision: deposit more, close part, close all, or let it liquidate, with the default spelled out.
- The lesson that a losing hedge is still a hedge: physical grain may gain while futures lose, and the net is what matters.
- Honest cash and margin: every debit and credit on a statement, nothing invented.
- Forced liquidation as a consequence the player saw coming, not a surprise.
- Guided Farm: a Futures desk, a Holdings position card, a HUD margin gauge when a call is active, and a journal deadline.
- Manual: the order forms, the margin deposit form and Records → Markets → Futures statement.
- AI cockpit: a decision card per futures action with the position snapshot, the margin math and the model's choice, with nightly marks in replay.
- Previews that show notional, margin, fees, call price, worst case, cash before → after and margin ratio before → after.
- In-dialog receipts that update the gauge before the dialog closes.
- Partial closes, a hedge-link view, expiry warnings with roll/close choices, and a statement with debit, credit, balance and a run-time link.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position card with entry, mark, P&L, margin, floor, expiry | yes | partial | no | `PositionBook` renders all six with `MoneyValue`, two `MetricGauge`s and `day N` expiry (`market-depth.tsx:1564-1636`); the view carries them (`protocol.ts:1198-1220`). |
| Margin gauge and call visibility | partial | partial | no | Gauges show margin cover and equity versus floor (`market-depth.tsx:1603-1633`); the call alert prints amount and cure day (`:1529-1563`); the cover gauge uses the shared margin-account total (`observe-views.ts:1377`, `:1409`). |
| Open-position preview of margin, fees, call price, worst case | partial | partial | no | The shared dry-run preview shows engine fields (`action-dialog.tsx:506-560`), but `buy_futures` returns only the position, notional, fee and spot (`markets.ts:1279-1290`) - no call price or worst case. |
| Deposit margin bounded by need and cash | partial | partial | no | The engine rejects a non-positive amount or one above cash (`market-system.ts:1270-1276`), but the form is a bare cents field with no minimum-to-clear, no "all required" chip and no default (`markets.ts:1384-1413`); the result returns only the new margin total (`market-system.ts:1332-1336`). |
| Close a position with P&L preview | partial | partial | no | `close_position` settles the whole position and returns exit, P&L, fee and margin released (`markets.ts:1297-1378`); the dry run lists those, but there is no before → after cash block. |
| Partial close | no | no | no | The tool has no quantity argument and removes the whole position (`markets.ts:1297-1378`). |
| Margin call as a dialog with choices and a default | no | no | no | The only call surface is the alert inside the Market desk (`market-depth.tsx:1529-1563`); no dialog, countdown or explicit default action. |
| Liquidation receipt | no | no | no | The engine posts a ledger entry and a `MARGIN_LIQUIDATION` notice (`market-system.ts:1401-1433`); no component renders a liquidation receipt. |
| HUD margin gauge when a call is active | no | no | no | No shell component reads margin state; `Clock` supports a `margin-call` kind (`game-ui.tsx:723-814`) but no surface instantiates it (only PHI, REI, plant-back and withdrawal clocks are used). |
| Hedge link: physical lot and combined net | no | no | no | `FuturesPositionView` has no lot reference (`protocol.ts:1198-1220`), and no component computes a combined physical-plus-futures net. |
| Nightly P&L and statement | partial | partial | no | The Integrity desk lists position, mark, floor, margin and a risk badge (`integrity-desk.tsx:1640-1733`); there is no dated debit/credit/balance statement or run-time link. |
| Expiry warning with roll/close | partial | partial | no | A `futures_expiry` deadline row exists with `close_position` (`observe-alerts.ts:684-693`) and expiry auto-settles with a notice (`market-system.ts:1993-2089`); no staged 30/14/7 warning, no roll tool and no dialog. |
| In-dialog receipt that updates the gauge | partial | partial | no | The shared receipt prints settlement-shaped money lines (`action-dialog.tsx:1043-1133`); the card re-renders from the next context, but nothing updates inside the dialog. |
| Same seed, same marks and call timing | yes | yes | yes | Marks and the floor are engine functions of persisted market state (`market-system.ts:1231-1240`, `:1963-1985`). |

## Gaps

- The position card and the call alert lead with raw engine ids in mono and print the crop slug raw (`market-depth.tsx:1569-1570`, `:1538`), and the journal notices repeat the ids (`journal-panel.tsx:948-974`).
- The call alert is a paragraph, not a decision: it lists amount, equity, floor and cure day but offers no deposit, partial-close or close-all controls and does not say the broker will close the position, at what price, or what may still be owed (`market-depth.tsx:1529-1563`).
- The cure clock is three nights (`market-system.ts:1242-1244`), but nothing shows a day countdown or a "cure by" stamp outside that paragraph; the Deadline tab has no margin-call row (`observe-alerts.ts:590-709` covers futures expiry but not calls).
- `buy_futures` previews no maintenance floor, call price or worst-case loss; it computes margin and fees only (`markets.ts:1174-1207`), so "liquidation was foreseeable" fails at the open.
- `deliveryDay` is optional (`action-fields.ts:401-404`) and the engine defaults it to today (`markets.ts:1157-1161`, `:1218`), so leaving it blank opens a contract that expires at the next Night; the form shows a bare 1-365 number with no quote for the chosen day, and quantity is a whole number with no `bu` unit (`action-fields.ts:784-794`).
- The deposit form does not default to the amount required, offers no "all required" chip, and is not bounded in the UI by available cash (`markets.ts:1384-1413`); an over- or under-deposit is discovered only after submission, and the receipt has no cash or ratio before → after.
- Close is all-or-nothing: no quantity, no "all" chip and no partial-close path (`markets.ts:1297-1378`), so a player cannot de-risk while keeping the hedge.
- There is no hedge-link view, even though the sale lot and the futures position are both in context; the combined net that justifies the hedge is never computed.
- Liquidation is invisible beyond its notice: the engine posts `Futures liquidated` and a `MARGIN_LIQUIDATION` notice (`market-system.ts:1401-1433`); a plain-language explanation exists in the code map (`language.ts:139-145`) but the notice prints the engine message and raw position id, and no receipt, cash/NAV effect or next action is surfaced.
- The Integrity desk table is a snapshot, not a ledger: raw position id, mark, floor, margin and a risk badge, with no date, description, debit, credit, running balance or run-time link (`integrity-desk.tsx:1640-1733`).
- The "Margin cover" gauge divides the whole margin-account balance by one position's margin (`observe-views.ts:1377`, `:1409`; `market-depth.tsx:1603-1617`), so with two positions both gauges show the same numerator and each overstates its own cover; the value is also clamped to 100%, hiding over-collateralisation, and reads as a bare percent with no "used" wording.
- Unrealized P&L renders as a settled value whenever no call is open (`market-depth.tsx:1581-1587`; `MoneyValue` only marks `estimate`, `game-ui.tsx:272-294`), although it is a live mark.
- Both position lists are silently capped at four (`observe-views.ts:1368-1375`, `SALES_SLICE_LIMIT` in `observe-views-slices.ts:41`) with no total or "more" indicator.
- Expiry renders as `day N` without the year index that the view carries (`protocol.ts:1218-1219`, `market-depth.tsx:1598-1601`), and no roll action exists in the markets registry.
- The short-option margin call is an automatic cash debit with a notice, not a player decision with a deadline (`financial-lifecycle.ts:159-212`), and the option card shows no margin at all (`market-depth.tsx:1638-1685`).

## Proposed UX

- **Futures desk** at the top of the Market tab: a one-line risk summary (`2 positions · margin 62% used · no call`), then position cards, then `New position`.
- **Position card:** `Corn DEC · short 5,000 bu · expires day 344`, entry and mark side by side, unrealized P&L with a sign and the word gain/loss, then a margin strip: `Posted $4,000 · Floor $3,100 · Equity $3,420` and `62% used` in words, using this position's own margin rather than the account total.
- **Call strip:** when equity is below the floor, a calm amber band replaces the gauge: `Margin call $180 · cure by day 176 (3 nights) · if nothing is done the broker closes the position`. Three buttons: `Deposit`, `Close part`, `Close all`.
- **Open-position sheet:** contract summary (`Corn DEC - Dec 15 - 46 days - $4.94/bu`), quantity stepper, side as two choice cards, then a preview block: notional, initial margin, fee, cash after, `A 1.5% move against you triggers a call` in dollars and percent, and a worst-case line. Expiry is a picker of quoted days with a default, not a typed day number.
- **Deposit sheet:** amount defaulted to the required cure, `All required` chip, maximum equal to available cash, and a preview of the new ratio and cash after; the receipt repeats both and the gauge updates while the dialog is still open.
- **Close sheet:** quantity with an `All` chip, estimated realized P&L beside it, cash and margin release preview, and a confirmation that names the quantity and the estimate.
- **Hedge link panel** on the position: the linked physical lot (picker of stored lots of the same crop), its unrealized gain, the futures P&L and the combined net, with `Not linked - this is a naked position` when empty.
- **Liquidation receipt:** closed quantity, exit price, realized P&L, margin returned, amount still owed, the cash/NAV effect and a plain sentence (`The market moved below your maintenance line and the broker closed the position`).
- **Statement** in Records → Markets → Futures: date, description, debit, credit, balance, linked run time; sortable and filterable by position.
- **Expiry warning** at 30, 14 and 7 days with `Roll` (when a deferred quote exists), `Close`, and no "take delivery" because futures are cash-settled (`lat.md/events-markets.md:27`).
- **Primary flow:** notice the card and gauge → open the position → read the call price before any call → deposit or close with a preview → read the receipt and the updated gauge → find the nightly line in the journal → close the hedge when the grain sells → see the combined net.

## Data and server needs

- A call-price projection per position (the price that triggers a call) from the engine's floor model (`market-system.ts:1231-1240`), plus worst-case loss at the floor for the open preview.
- Per-position margin assets rather than the account-wide `futuresMarginAssetCents` (`observe-views.ts:1377`), or a clearly labelled account-level gauge.
- `cashBeforeCents` / `cashAfterCents` and `marginRatioBefore` / `marginRatioAfter` in deposit and close results so the preview and receipt can show them without recomputation (`market-system.ts:1332-1336`).
- Partial-close support in `close_position` (`markets.ts:1297-1378`): a quantity argument bounded by the position's bushels.
- A hedge link from a futures position to an inventory lot and the lot's mark, or a desk projection that joins them.
- A liquidation record (closed quantity, exit, realized, margin returned, owed) persisted for the receipt, beyond the ledger entry and notice (`market-system.ts:1401-1433`).
- A margin-call row in the deadlines projection with amount, cure day and enabling tool, so the journal and HUD can show a countdown.
- A statement route over the margin and settlement ledger entries with a run-time reference.
- `lastMarkYearIndex` / `lastMarkDay` on the position view so a stale mark can be labelled instead of silently held.

## Accessibility

- Margin is always dollars, a percent and words (`62% used`), never a bare gauge; the gauge's accessible name states posted, floor and equity (`MetricGauge`, `game-ui.tsx:138-207`).
- P&L direction pairs colour with a sign and the word gain/loss.
- Call alerts are text plus a deadline date; no pulsing red-only banner.
- The statement is a real table with row headers, keyboard sorting and row descriptions.
- Reduced motion stops gauge tweens and number roll-ups; final values appear together.
- Keyboard path: Futures desk → position card → deposit or close sheet → Review → receipt; Escape closes the sheet without dismissing the call, and focus returns to the card through the focus trap (`use-focus-trap.ts:53-57`). At 360 px the card and statement must stack as labelled rows with no horizontal overflow, and steppers are currently 40 px, below the 44 px target (`action-inputs.tsx:733-780`); axe has not been run.

## Player mental model and learnability

- **Prerequisites:** the student has sold grain and knows a hedge locks a price for a physical lot.
- **Likely misconception:** a losing futures position is a failed hedge. The hedge-link panel must show the physical gain beside the futures loss and the combined net.
- **First success:** open one small hedge, post margin, read the nightly P&L line, and see the call price on the card before any call happens.
- **Teaching order:** forward contract, one futures hedge, margin and the mark, the call, then partial closes and the hedge link.
- **Safe practice:** the open sheet previews margin, fee, call price and worst case, and the first hedge is one contract with a guided task.

## Usability risks

- **Not understanding the call deadline** - prevention: the call strip shows amount, deadline in nights, equity now and the default in words; recovery: deposit, close part or close all from the same strip.
- **Reading the gauge as a score** - prevention: dollars, percent and words together, with the gauge using this position's margin; recovery: the statement shows each margin and mark entry.
- **Closing the wrong quantity or position** - prevention: the sheet names the contract and quantity and shows the estimated P&L before commit; recovery: the receipt is inspectable, and there is no instant undo.
- **Trust risk - an over-collateralised or multi-position gauge read as per-position safety** - prevention: label the numerator and compute per position; recovery: the statement reconciles each position's margin.
- **Trust risk - an unrealized value read as settled** - prevention: mark marks as estimates with their mark day; recovery: the nightly line and the statement show what changed.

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

- The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced (`market-system.ts:1231-1240`, `:1341-1436`).
- Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it.
- Contract specs, expiries and fees from the catalog.
- Delivery and physical-settlement rules: futures are cash-settled here (`lat.md/events-markets.md:27`).
