# Futures margin, night call and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Market desk's position book already shows each futures position with entry, mark, unrealized P&L, posted margin, maintenance floor, a margin-call alert with the shortfall and cure day, and two gauges, and the nightly call and forced-liquidation lifecycle is real; but the call is buried in the desk rather than pinned, the top-up is a generic cents form with no cash/margin preview, the payable and credit consequence are invisible, there is no settlement history, and the margin asset is not named in the NAV breakdown.

## What the prompt asks for

- Make the nightly mark-to-market visible: position, mark, equity and maintenance floor, updated each night with a timestamp.
- Trigger a call only when equity is below the floor, and show the amount, deadline and cure window.
- Let the player top up as a real cash transfer that posts once; a duplicate deposit posts nothing and says so.
- Count the margin asset once in NAV and never mint cash through the call path.
- Show an unmet call flowing into payables and credit standing, with the consequence previewed before the deadline.
- Prevent double settlement: a position cannot settle twice through close and expiry.
- Guided Farm surfaces (Futures card, call banner with countdown, top-up suggestion, payables warning), Manual futures desk, and an AI trace that reads the call, checks cash, tops up and shows the resulting payable and credit effect.
- Deal-before-commit previews (cash before → after, equity versus floor after; realized P/L and margin release before close) and in-dialog receipts.
- Failure copy for a missed call, insufficient cash, a duplicate deposit, an already-cleared call, an expired position and a close/expiry race.
- Accessibility: a gauge with a text readout, tabular money and units, status as text plus icon plus colour, a captioned sortable history, focus-trapping dialogs, reduced motion, 360 px stacking and axe-clean desk.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Positions table with mark, equity and floor | partial | yes | partial | `PositionBook` (`market-depth.tsx:1200-1330`); protocol fields (`protocol.ts:1127-1158`) |
| Margin-level gauge with text readout | partial | partial | no | Two gauges per position (`market-depth.tsx:1300-1325`); the numeric "equity vs floor - call" sentence lives only in the alert (`:1227-1252`) |
| Call card with amount, reason, deadline, cure window and actions | no | partial | partial | Alert with call and cure date (`market-depth.tsx:1217-1255`); no buttons, cash or consequence there |
| Top-up with max and before/after preview | no | partial | partial | Catalog action with `positionId` and `amountCents` (`action-catalog.ts:888-895`); deposit engine (`market-system.ts:1266-1360`) |
| Consequence preview (payable, credit band, date) | no | no | no | Payable posting at settlement (`market-system.ts:1197-1230`); no payables surface in the dashboard |
| Settlement history | no | partial | no | `SettlementReceiptBoard` covers sales receipts (`market-depth.tsx:548-625`); no futures history |
| NAV names the margin asset once | no | partial | no | Scoring counts `futuresMarginAssetCents` once (`scoring.ts:851,939-1021`); the NAV breakdown is generic (`finance-desk.tsx:1436-1470`) |
| Duplicate top-up refused | no | no | no | No once-key on the deposit; each valid deposit posts a transfer (`market-system.ts:1281-1300`) |
| No double settlement at close and expiry | no | partial | no | Position removed after settlement (`market-system.ts:1436-1450`); no receipt or refusal copy |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The call is not pinned.** It appears as one alert inside the market desk (`market-depth.tsx:1217-1255`) and as a journal notice (`market-system.ts:1408-1414`); there is no plan-queue card, no banner on the farm board and no countdown outside the desk.
- **No consequence preview.** The engine posts the shortfall to `accounts_payable` (`market-system.ts:1197-1230`) and the liquidation notice names the loss (`:1419-1450`), but no screen shows the payable, the credit-band effect or the date before the deadline.
- **No payables list.** `accounts_payable` appears in scoring (`scoring.ts:1573-1600`) and the ledger, but the finance desk has no payables panel.
- **The top-up is a raw form.** It asks for `positionId` and `amountCents` (`action-catalog.ts:888-895`); the cents field prints a dollar hint (`action-inputs.tsx:537-540,594`) but there is no max link, no cash before/after and no margin level after.
- **A duplicate deposit is not refused.** `depositFuturesMargin` posts every valid transfer and only clears the call when equity reaches the floor (`market-system.ts:1281-1340`); a second deposit is a second cash movement, not a no-op.
- **The call reasoning is terse.** The alert shows the numbers but not "mark moved from X to Y"; the mark timestamp is absent from the position row.
- **No settlement history or receipt.** Close and expiry return realized P/L and released margin (`markets.ts:1330-1355`) but the desk keeps no history.
- **The margin asset is invisible in NAV.** Scoring counts it once (`scoring.ts:851`), yet the breakdown does not name it, so a student cannot tell it from cash.
- **The AI trace loses the top-up.** `buy_futures` maps to market by prefix but `deposit_futures_margin` and `close_position` fall to `other` (`decision-trace.ts:55-100`).

## Proposed UX

- **Futures card** in the plan queue whenever a position is open: contract, side, quantity, margin level, and a status chip (`ok`, `call`, `cured`, `missed`).
- **Call banner** with a persistent card: "Margin call $800 - equity $4,200 vs floor $5,000 - cure by day 92", a three-day countdown, available cash, and three buttons (`Top up`, `Close part`, `See what happens if unmet`).
- **Top-up dialog:** dollars bounded by available cash, defaulted to the call, a `Max` link, cash and margin before → after, the resulting margin level, and confirm; the receipt stays in place with the ledger line.
- **Consequence preview:** shortfall as a payable, its due date, the credit-band effect, and the liquidation possibility, all labelled as the engine's current rules.
- **Positions table:** add the mark timestamp, "no mark yet" when absent, a text line "Equity $4,200 vs floor $5,000", and row actions for close and top-up.
- **Settlement history tab:** each closed or expired position with realized P/L, margin released, and its ledger lines.
- **NAV breakdown row:** "Futures margin $X - counted once, separate from cash".

## Data and server needs

- Surface the margin-call notice as a first-class view (position, call amount, floor, equity, deadline, year) instead of only a `NoticeState`.
- Add a payables view to the finance desk, sourced from the `accounts_payable` balance and the futures posting.
- Return a top-up receipt (amount, margin after, margin level after, ledger line) and a close/expiry receipt (realized P/L, margin released, ledger lines) from the tools.
- Add a once-key per call or per day to `depositFuturesMargin` so a duplicate posts nothing and returns the existing line (`market-system.ts:1281-1340`).
- Include the mark timestamp and mark source on `FuturesPositionView` (`protocol.ts:1127-1158`).
- Name the margin asset in the NAV breakdown the client receives, so it is not lost among generic asset buckets.
- Map `deposit_futures_margin` and `close_position` explicitly in `decision-trace.ts`.

## Accessibility

- The gauge pairs the visual with text ("margin level 84% - below floor").
- Prices, quantities and money use tabular figures with units.
- Status is text plus icon plus colour.
- The history table has a caption and sortable headers.
- Dialogs trap focus and return it; the call card is announced when it appears.
- Reduced motion stops gauge animations; the values remain.
- Keyboard: the positions table, call actions and top-up field are reachable in order; Escape closes the top-up dialog with a discard guard and returns focus to the call card; at 360 px the gauge and history stack with 44 px targets and no horizontal overflow; the desk is axe-clean and the top-up button's name matches its visible text ("Top up $800").

## Player mental model and learnability

- **Prerequisites:** the student knows a hedge can lose money when the market moves against the position.
- **Likely misconception:** a margin call is optional or can be ignored. The call card must show the deadline and the consequence preview together.
- **First success:** respond to one call by topping up and watch the gauge return above the maintenance floor.
- **Teaching order:** open a position, read the nightly mark, understand the call, cure or accept the consequence, then settle.
- **Safe practice:** before opening, the position preview shows the mark that would trigger a call.

## Usability risks

- **Missing the three-day cure window** - prevention: the call card countdown plus the consequence preview; recovery: top up, close part of the position, or accept the payable and its credit hit.
- **Topping up twice** - prevention: one transfer per call, with the posted ledger line shown; recovery: the duplicate message points at the existing deposit.
- **Believing equity is cash** - prevention: the mark-to-market explanation with its timestamp; recovery: the NAV breakdown separates the margin asset from cash.
- **Double settlement at close and expiry** - prevention: the position is removed after the first settlement; recovery: the second attempt is refused with the history shown.
- **A stale or missing mark read as today's price** - prevention: every mark carries its timestamp and "no mark yet" is stated; recovery: the next nightly mark and the history table.
- **A call amount shown without its basis** - prevention: the card shows equity, floor and the difference, not just the call; recovery: the gauge and mark history explain any change.

## Emotional experience and pacing

- **Before:** confidence in a hedge.
- **During:** overnight tension at the mark, then agency from three clear options.
- **After:** relief when cured; an honest consequence when missed.
- **Peak and ending:** the gauge returning above the floor is the peak; settlement and NAV reconciliation are the ending. Remove panic from an unexplained call.

## Juice and feedback moments

- **Margin call** (level 2): the call card appears with the amount and a marker on the gauge; reduced motion: instant card; sound: alert, opt-in.
- **Top-up posts** (level 1): the gauge rises and the call clears; reduced motion: instant; sound: none.
- **Settlement** (level 3): realized P/L and margin release appear on the receipt; reduced motion: final values; sound: cash, opt-in.
- **Missed call** (level 1): the payable line posts in amber; reduced motion: same; sound: none.

## Open questions

- Is a nightly mark too fast for a student to learn from before the first call?
- Should the tutorial offer closing part of the position before topping up?
- After one call, do students understand the difference between the margin asset and cash?

## Acceptance criteria

- [ ] A student can see a margin call, understand the amount and deadline, and top up or close without reading JSON or a tool name.
- [ ] The call is derived from the nightly mark and the maintenance floor, never typed by the player.
- [ ] Topping up posts one cash transfer and a duplicate posts nothing.
- [ ] An unmet call becomes a payable with a visible credit consequence and no minted cash.
- [ ] The margin asset is counted once in NAV.
- [ ] A position cannot settle twice through close and expiry.
- [ ] The call history and settlement history remain inspectable after the season.
- [ ] No raw tool name, JSON or contract id appears on the futures desk; the position is named by contract, side and quantity.
- [ ] The top-up amount is bounded by cash, defaulted to the call, and the dialog shows cash and margin after before posting.
- [ ] Equity, the maintenance floor and the call are shown together with the mark's timestamp; a missing mark is stated, not zero.
- [ ] The margin asset is one NAV line with a "counted once" note, separate from cash.
- [ ] A test names the no-double-settlement behaviour: close and expiry on the same night settle once and the second attempt is refused.

## Core dependencies (out of scope)

- Mark prices, maintenance floors, standing adjustments, settlement entries, liquidation and NAV are engine-owned; the UI displays them.
- Cash and payables postings flow through the finance system; the UI shows the ledger lines.
- Emergency micro-credit terms belong to the credit system; the UI quotes them.
- The per-call duplicate guard and a payable view must be provided by the engine before the UI can promise "posts nothing" and a consequence preview.
