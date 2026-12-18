# Futures position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-05-futures-position.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported, and stronger than the sibling option screen.** The server publishes a complete `FuturesPositionView` with mark, unrealized P&L, margin, maintenance floor, equity, call amount and cure day (`protocol.ts:1198-1220`), and `PositionBook` renders a pinned `role="alert"` margin-call banner with the exact shortfall, floor, equity and "cure by Y… day N", plus per-position rows with entry/mark, unrealized (basis `estimate` when at risk), two margin gauges and an expiry day (`market-depth.tsx:1525-1637`). Curated actions cover opening, closing, depositing margin and reading the curve (`action-catalog.ts:855-906`). Missing: a deposit sheet with a `Cure fully` shortcut and wallet before → after, a liquidation receipt with an "owed to broker" payable, a hedge view comparing the cash crop, a convergence clock and nightly carry line, and a reminder control. Position ids are raw and the trace has no dedicated risk-monitor domain.

## What the prompt asks for

- Teach what a futures contract is: a promise to deliver or take delivery, with margin as a deposit, not a price.
- Make daily P&L visible with a plain explanation of why the number moved.
- Make a margin call impossible to miss and possible to cure: amount, deadline, next action.
- Show the convergence clock and nightly carry as delivery approaches.
- Show the real downside: losses beyond margin become money owed; a missed cure can liquidate.
- Keep the hedge connected to the grain it protects.
- Guided Farm: Money desk futures rows, margin gauge, pinned "Needs attention" banner, row and action-dialog actions.
- Manual: More tools → Markets, entity picker, deposit margin, read-only settlement history.
- AI cockpit: Risk monitor with exposure, floor, cure deadline, last decision and settlement replay.
- Whole-number contracts bounded by broker limit, deposit defaulting to the shortfall, in-dialog receipt and deal visible before commitment.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position row: crop, side, contracts, entry, current, unrealized | yes | yes | no | Futures rows in `PositionBook` (`market-depth.tsx:1564-1602`) |
| Margin gauge with floor and cushion | yes | yes | no | "Margin cover" and "Equity vs maintenance floor" gauges (`market-depth.tsx:1603-1633`) |
| Margin-call banner with shortfall, deadline, two choices | partial | partial | no | `role="alert"` call block with shortfall, floor, cure-by day and "add margin or reduce the position" (`market-depth.tsx:1529-1563`) |
| Deposit margin action | partial | partial | no | Curated "Deposit futures margin" with `positionId`, `amountCents` (`action-catalog.ts:892-899`) |
| Close / roll actions | partial | partial | no | "Close a futures position" curated (`action-catalog.ts:884-891`); no roll action |
| Open position with margin required and max-loss preview | partial | partial | no | "Open a futures position" curated (`action-catalog.ts:855-861`); generic form |
| Nightly mark / P&L history | partial | partial | no | Unrealized shown with `estimate` basis (`market-depth.tsx:1581-1587`); no per-day table |
| Convergence clock and nightly carry | no | no | no | No convergence label; carry appears only in the store/sell curve (`market-desk.tsx:522-618`) |
| Hedge view against the cash crop | no | no | no | No side-by-side cash/futures view on the position |
| Liquidation receipt and "owed to broker" payable | no | partial | no | No liquidation surface; obligations rail is generic (`finance-desk.tsx:1679-1747`) |
| Curves and store/sell advice | yes | yes | no | `StoreOrSellCard` with implied carry and "not a promise" (`market-desk.tsx:522-618`) |
| Reminder before cure deadline | no | no | no | No bell/reminder control for positions |
| No raw position id on player surfaces | no | no | no | `position.id` in `font-mono` (`market-depth.tsx:1538`, `:1569`) |
| AI replay of marks, calls and cures | no | no | partial | `buy_futures`/`place_limit_order` → `market`; close/deposit fall to `other` (`decision-trace.ts:80-92`, `:94-103`) |

## Gaps

- **The call banner states a risk, not a cure flow.** `market-depth.tsx:1529-1563` prints the shortfall, floor, equity and cure day and says "add margin or reduce the position before liquidation", but it offers no `Deposit margin` / `Sell position` buttons on the banner itself. The curated action exists elsewhere (`action-catalog.ts:892-899`).
- **No deposit sheet.** The deposit action opens the generic wizard (`action-dialog.tsx:471-505`); there is no `Cure fully` shortcut, wallet before → after, or the warning that margin is a deposit that can be lost.
- **No liquidation or payable.** Nothing in the tree names an "owed to broker" amount or links it to the obligations/NAV view; the obligations rail only lists published deadlines (`finance-desk.tsx:1679-1747`).
- **No hedge view.** The position panel and the market lot rows (`market-depth.tsx:192-229`) are separate; a student cannot see cash grain value rising while futures fall.
- **Convergence and carry are absent from the position.** "Expires day N" is shown (`market-depth.tsx:1598-1601`) but there is no `N days to delivery` or nightly carry line; carry is only in the `StoreOrSellCard` (`market-desk.tsx:551-609`).
- **The gauge basis is opaque.** "Margin cover" divides `marginAssetCents / marginCents` while "Equity vs maintenance floor" divides equity by the floor (`market-depth.tsx:1603-1633`); neither is labelled with what it means in words.
- **Raw ids and no AI domain.** Position ids are `font-mono` (`market-depth.tsx:1538`, `:1569`); `close_position` and `deposit_futures_margin` fall to `other` (`decision-trace.ts:94-103`).

## Proposed UX

- **Position row (reuse `PositionBook`):** crop, Long/Short word + icon, contracts, entry, current, signed unrealized P&L, margin gauge and status (`market-depth.tsx:1564-1637`). Replace the raw id with crop + month + direction; keep the gauge but add a one-line text label ("Cushion $X above the floor").
- **Call banner (same panel):** pinned, high contrast, with the exact shortfall, deadline and two primary buttons, `Deposit margin` and `Sell part of the position`, plus `Remind me later`. It cannot be dismissed without a choice. This is a decision surface, so keep motion at level 1.
- **Deposit sheet (reuse `ActionDialog`):** amount defaulting to the exact shortfall, a `Cure fully` shortcut, wallet before → after, "what remains at risk after the deposit", and a warning that margin is a good-faith deposit that can be lost. Confirm restates the amount and ends in a staying-open receipt with the new balance against the floor (`action-dialog.tsx:1043-1134`).
- **Detail tabs:** `Position`, `Margin`, `Settlement`, `Hedge view`. Position shows the convergence clock (`N days to delivery`) and one-line nightly carry; Settlement is a per-day table of mark, P&L, margin and floor; Hedge view places cash grain value beside futures value with a note on basis/timing.
- **Liquidation receipt:** what happened, price used, realized loss, any amount "Owed to broker" in the obligations view, and a `Review the settlement` next step. Preview it before the deadline where possible.
- **Modes:** Guided Farm gets the banner and a level-2 cure celebration; Manual gets a dense settlement table; AI cockpit gets a Risk monitor timeline with mark/call/cure and `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a typed margin figure (read-only from the engine), an unsigned loss, or a missing first mark shown as $0 ("awaiting first mark").

## Data and server needs

- `FuturesPositionView` already publishes mark, P&L, margin, floor, equity, call amount, cure day and expiry (`protocol.ts:1198-1220`) via `positionsView` (`observation.ts:544-558`). Add a "days to delivery" field and a nightly carry amount, and label the two gauge bases explicitly.
- Publish a dry-run deposit envelope with shortfall, wallet before/after and resulting status; the current preview only reports changed sections (`action-dialog.tsx:530-549`).
- Publish daily settlement rows and a structured liquidation outcome with an "owed to broker" payable that the obligations view can read (`finance-desk.tsx:1679-1747`).
- Publish margin-call reminders to the Inbox and Deadline wall; add a `risk` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed risk section to the run report.
- Privacy: counterparties are game entities; no personal data. Turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- Margin status is word + shape + colour; the gauge has a text label for screen readers (`market-depth.tsx:1603-1633` supplies values but not a text cushion).
- Deadline advances with game days, not a real-time countdown, so a student can plan.
- Keyboard path: banner → deposit sheet → confirm, focus returns to the banner. Numbers include signs, separators and units; losses are never ambiguous.
- Scenario tables are real tables, not colour heat maps; reduced motion removes gauge animation but keeps the state change.
- 360 px: gauge and banner stack with 44 px `Deposit margin` / `Sell position` buttons and no horizontal overflow; settlement table becomes labelled rows; axe serious/critical clean with the accessible name carrying balance, floor and cushion.

## Player mental model and learnability

- **Prerequisites:** a forward price locks a sale and a futures position is marked daily.
- **Likely misconception:** margin is a fee or a maximum loss. Margin is a deposit and losses can exceed it; the deposit sheet and a scenario table must say so before the first position.
- **First success:** open one short hedge, read the gauge and cure a small margin call before its deadline.
- **Teaching order:** position row → margin gauge → nightly mark → call and cure → hedge view → liquidation as the last lesson.
- **Safe practice:** one contract on a single crop with a cushion large enough that the first call is small; the dry-run confirms before cash moves.

## Usability risks

- **Treating the maintenance floor as a target** - prevention: mark the floor and label the cushion in dollars; recovery: the banner states the exact shortfall and deadline.
- **Ignoring a call until liquidation** - prevention: pinned high-contrast banner with two legal actions; recovery: liquidation preview before the deadline when possible.
- **Trust risk: unrealized P&L read as cash** - prevention: separate unrealized P&L from margin balance (`market-depth.tsx:1581-1591` does this) and mark it `estimate` when at risk (`:1585`); recovery: the settlement history shows daily marks.
- **Disabled option with an invisible reason** - prevention: `Deposit margin` prints the shortfall against the wallet beside it; recovery: `Sell part of the position` and the emergency microloan stay offered (`action-catalog.ts:1391` is a separate credit tool).
- **Expecting the hedge to cancel every loss** - prevention: hedge view shows cash crop and futures side by side; recovery: explain basis and timing differences.
- **A missing first mark read as $0** - prevention: "awaiting first mark" copy; recovery: the Settlement tab shows the mark with its day once it posts.

## Emotional experience and pacing

- **Before:** confident curiosity about hedging.
- **During:** nightly tension at the gauge, then focused relief while curing a call.
- **After:** a lesson that feels earned — the farm was protected even when the position lost.
- **Peak and ending:** the call-and-cure night is the peak; the hedge view comparison is the ending.

## Juice and feedback moments

- **Nightly mark** (level 1): one journal line with price move, P&L delta, margin and floor; reduced motion: same; sound: none.
- **Call banner** (level 2): gauge turns red and the banner pins with both buttons; reduced motion: static red with text; sound: none.
- **Cure** (level 2): gauge refills and the banner becomes "Cured — $350 deposited"; reduced motion: instant refill; sound: none.
- **Liquidation** (level 3): receipt lays out price, loss and payable; reduced motion: final receipt; sound: none.

## Open questions

- Which scenario teaches "losses can exceed margin" best: a near-miss, a real liquidation, or the table?
- Does the nightly mark feel like tension or noise after a few days?
- Should the first hedge be on a crop the player has already sold, to keep the lesson clean?

## Acceptance criteria

- [ ] A student can complete the hedge cycle without JSON or a tool name.
- [ ] A student can explain maintenance margin and why a position can lose more than margin.
- [ ] A margin call shows the shortfall, deadline and at least two legal next actions.
- [ ] Losses past margin appear in the payable wall and NAV, never silently vanish.
- [ ] A missed call produces a liquidation receipt with a recovery path, not a crash.
- [ ] The hedge view makes cash crop and futures understandable together.
- [ ] No raw tool name, JSON or position id appears on the row, banner or receipt.
- [ ] Contracts and deposit are bounded and unit-labelled; deposit defaults to the shortfall; margin figures are read-only.
- [ ] The call banner and every deposit/close end in a staying-open receipt.
- [ ] The AI cockpit can replay each mark, call and cure without changing the farm.
- [ ] At 360 px no overflow, 44 px targets, axe serious/critical clean, status is word + shape + colour.
- [ ] A test names the liquidation receipt recovery path and the "owed to broker" payable.

## Core dependencies (out of scope)

- Margin rates, maintenance floor and standing uplift are engine-owned; the frontend only displays and previews them.
- Nightly mark and settlement must expose per-position P&L, balance and floor as structured data (`protocol.ts:1198-1220` already does for the current mark).
- Margin-call and cure notices must reach the Inbox and Deadline wall; the payable treatment of losses beyond margin must be readable in the obligations view.
- Liquidation outcome and its recovery path must be exposed before the UI can promise a fair warning; a dry-run deposit is an engine dependency.
