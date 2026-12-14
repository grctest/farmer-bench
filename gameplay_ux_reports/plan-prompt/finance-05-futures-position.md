# Futures position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-05-futures-position.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - futures can be opened, closed and margin-funded, and the Market desk shows a margin gauge with a call-risk warning, but the cure deadline, maintenance floor in dollars, hedge comparison and a pinned call banner are missing.

## What the prompt asks for

- Teach that a futures contract is a delivery promise and margin is a deposit, not a price.
- Daily profit and loss with a plain explanation of why the number moved.
- A margin call that is impossible to miss and possible to cure: amount, deadline, next action.
- The convergence clock: delivery approaching, futures pulling toward cash, nightly carry.
- The real downside: losses beyond margin become money owed, and a missed cure liquidates.
- The hedge connected to the grain it protects, so the offset is visible.
- Position row with margin mini-gauge, pinned call banner, position detail tabs, deposit sheet with `Cure fully`, liquidation receipt, records history and an empty state.
- Nightly journal line, one notice per call, cure feedback, standing explanation, and covenant coexistence.
- Scenario table before opening, showing the position can lose more than the margin deposited.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position row with entry, mark, unrealized, margin | partial | partial | no | `PositionBook` futures list (`market-depth.tsx:668-715`); record detail also shows generic fields |
| Margin gauge | partial | partial | no | "Margin cover" gauge is `marginAssetCents / marginCents` (`market-depth.tsx:697-711`); the maintenance floor and cushion are not shown |
| Margin call impossible to miss | partial | partial | no | A red text strip lists ids at risk (`market-depth.tsx:657-667`) and the gauge turns danger; no pinned banner, no deadline, no buttons |
| Cure the call | partial | partial | no | `deposit_futures_margin` exists (`markets.ts:1356`) but has no curated action entry (`action-catalog.ts:604-615` lists only open and curve) |
| Cure deadline and shortfall | no | no | no | `FuturesPositionView` has no deadline or floor (`protocol.ts:679-692`); the cure window is engine-side (`market-system.ts:1258-1259`, `1394`) |
| Expiry visible | no | no | no | `expiryDay`/`expiryYearIndex` are projected (`protocol.ts:690-691`) but not rendered; `futures:expiry` is only a deadline line (`observe-alerts.ts:606-614`) |
| Nightly mark line | partial | partial | no | Inbox notices for calls and liquidation (`market-system.ts:1400-1413`, `1445-1456`); no daily P&L line with floor and status |
| Hedge view (cash crop vs futures) | no | no | no | Market desk shows lots and curves separately (`market-desk.tsx:686-735`); no side-by-side |
| Settlement history | no | partial | no | No futures history table; records show raw position fields |
| Loss beyond margin as payable | partial | partial | no | The engine books the unpaid loss to `accounts_payable` (`market-system.ts:1217-1230`); the UI shows it only through generic debt/NAV |
| AI-cockpit risk monitor / replay | no | no | no | No margin timeline beside the farm; decision trace is on the run page only (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- `FuturesPositionView` (`protocol.ts:679-692`) stops at `marginCallRisk: boolean`; the maintenance floor, cure deadline, shortfall and liquidation status are not projected even though the engine computes them (`market-system.ts:1246-1259`, `1380-1400`).
- The call-risk strip is an unpinned sentence with position ids and no controls (`market-depth.tsx:661-667`); it can be scrolled past, and it never states the shortfall or the deadline.
- The margin gauge compares margin assets to posted margin, not equity to the maintenance floor (`market-depth.tsx:697-711`), so a fully funded position can look safe while the call is active.
- `deposit_futures_margin` and `close_position` have no curated entries; they appear only as humanized specialist tools in All farm tools (`action-catalog.ts:1252-1268`), while `buy-futures` and `futures-curve` do.
- `buy_futures` accepts dry-run (`markets` is in `DRY_RUN_DOMAINS`, `registry.ts:218-230`), so the ActionDialog Review can preview the quote, but there is no scenario table or max-loss line built from it (`action-dialog.tsx:249-357`).
- The expiry day is projected but invisible; the player cannot see the convergence clock or the delivery date on the row.
- No hedge view: `SaleableLots` and `FuturesCurveBoard` are separate cards (`market-desk.tsx:686-735`, `market-depth.tsx:52-215`, `823-891`).
- No futures settlement history table with daily mark, P&L and floor.
- The liquidation receipt is a notice string (`market-system.ts:1445-1456`); there is no `What to do next` list and no payable wall entry.

## Proposed UX

- **Money desk > Futures section:** rows sorted by urgency with crop glyph, `Long`/`Short`, contracts, entry, mark, signed `Unrealized +$X` (green/red with a word), a margin gauge that marks the maintenance floor and the balance, and a status pill (`Healthy`, `Watch`, `Call`, `Cured`, `Liquidated`).
- **Pinned call banner:** above the chore groups, high contrast, with the exact shortfall, `Cure by day N`, and two primary buttons `Deposit margin` and `Sell position`; it cannot be dismissed without `Remind me later`.
- **Position detail:** tabs `Position`, `Margin`, `Settlement`, `Hedge view`. `Position` carries `N days to delivery` and the one-line nightly carry. Every number has a `Why?` tooltip naming its source (`engine mark`, `posted margin`, `maintenance floor`).
- **Deposit sheet:** amount with a `Cure fully` shortcut, wallet after deposit, and the line "Margin is a deposit, not a fee - it can be lost."
- **Hedge view:** cash grain value (lot quote x bushels) against the futures position value, with a plain sentence about basis and timing differences.
- **Liquidation receipt:** what happened, the price used, the realized loss, any `Owed to broker` amount, and a `What to do next` list linking to the payable and the records.
- **Records > Futures:** filters and a per-day P&L table.
- **Empty state:** "No futures positions. A futures contract locks a price, but you must keep margin on deposit. See how margin works."

## Data and server needs

- Extend `FuturesPositionView` (`protocol.ts:679-692`) with `maintenanceFloorCents`, `equityCents`, `cushionCents`, `marginCallShortfallCents`, `cureDeadlineDay`, `cureDeadlineYearIndex` and `liquidationRisk` from `futuresMaintenanceFloorCents` and the nightly pass (`market-system.ts:1246-1259`, `1380-1413`).
- Push the margin-call cure deadline into `DeadlineObservation` beside `futures:expiry` (`observe-alerts.ts:606-614`) so the Deadline tab and calendar carry it.
- Add a daily mark record to the sales/market desk projection: mark, P&L delta, margin balance, floor and status, one per position per night.
- Curate `deposit-futures-margin` and `close-position` actions with entity pickers and dry-run previews (both are markets-domain tools).
- Project the payable from a loss beyond margin into the obligations view with its source position id.
- For the AI cockpit, project the model's margin calls, cures and liquidations as a timeline with the exact journal lines.

## Accessibility

- Margin status is words plus a shape icon plus colour; the gauge has a screen-reader text label with the floor and balance.
- The call deadline is game-day based, not a live countdown, so a student can plan.
- Keyboard path banner -> deposit sheet -> confirm; focus returns to the banner.
- Numbers keep signs, separators and units; scenario tables are real tables, not colour heat maps.
- Reduced motion removes gauge animation but keeps the state change and the numbers.

## Player mental model and learnability

- **Prerequisites:** the student knows a forward locks a sale and that a futures position is marked to market daily.
- **Likely misconception:** margin is a fee or a maximum loss. The deposit sheet and the scenario table must say "you can lose more than the margin you deposited" before the first position.
- **First success:** open one short hedge, read the gauge, and cure one small call before its deadline.
- **Teaching order:** the row, the gauge, the nightly mark, a call and its cure, the hedge view, and liquidation last.
- **Safe practice:** one contract on one crop with enough cushion that the first call is small and curable.

## Usability risks

- **Treating the maintenance floor as a target** - prevention: the gauge marks the floor and labels the cushion in dollars; recovery: the call banner states the exact shortfall and deadline.
- **Ignoring a call until liquidation** - prevention: pinned banner, one inbox notice, one deadline entry, a Money desk badge; recovery: a liquidation preview appears before the deadline when possible.
- **Reading unrealized P&L as cash** - prevention: the row separates unrealized P&L from the margin balance and labels both; recovery: the settlement history shows the daily marks.
- **Trust risk: expecting the hedge to cancel every loss** - prevention: the hedge view shows cash crop and futures side by side; recovery: the explanation names basis and timing differences.

## Emotional experience and pacing

- **Before:** confident curiosity about hedging.
- **During:** nightly tension at the gauge, then focused relief while curing a call.
- **After:** a lesson that feels earned - the farm was protected even when the position lost.
- **Peak and ending:** the call-and-cure night is the peak; the hedge view comparison is the ending.

## Juice and feedback moments

- **Nightly mark** (level 1): one journal line with price move, P&L delta, margin and floor; reduced motion: same; sound: none.
- **Call banner** (level 2): the gauge turns red and the banner pins with both buttons; reduced motion: static red with text; sound: none.
- **Cure** (level 2): the gauge refills to its new level and the banner becomes `Cured - $350 deposited`; reduced motion: instant refill; sound: none.
- **Liquidation** (level 3, milestone only): the receipt lays out price, loss and payable; reduced motion: final receipt; sound: none.

## Open questions

- Which scenario teaches "losses can exceed margin" best: a near miss, a real liquidation, or the scenario table?
- Does the nightly mark feel like tension or like noise after a few days?
- Should the first hedge be on a crop already sold, to keep the lesson clean?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain maintenance margin and why a loss can exceed the margin deposited.
- [ ] A margin call always shows the shortfall, the deadline and at least two legal next actions.
- [ ] Losses past margin appear as money owed in the obligations/NAV view, never silently vanish.
- [ ] A missed call produces a liquidation receipt with a recovery path, not a dead end.
- [ ] The hedge view makes the cash-crop and futures relationship understandable.
- [ ] The AI cockpit can replay each mark, call and cure without changing the farm.

## Core dependencies (out of scope)

- Margin rates, maintenance floor and standing uplift are engine-owned (`market-system.ts:1246-1259`).
- The nightly mark must expose per-position P&L, margin balance and floor as structured data.
- Margin-call and cure-deadline notices must reach the Inbox and the deadline list.
- The payable treatment of losses beyond margin must be readable in the obligations view.
- Liquidation outcome and its recovery path must be exposed before the UI can promise a fair warning.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - `FuturesPositionView` (`protocol.ts:679-692`) stops at `marginCallRisk: boolean`; the maintenance floor, cure deadline, shortfall and liquidation status are not projected even though the engine computes them (`market-system.ts:1246-1259`, `1380-1400`). - still open
  - The call-risk strip is an unpinned sentence with position ids and no controls (`market-depth.tsx:661-667`); it can be scrolled past, and it never states the shortfall or the deadline. - still open
  - The margin gauge compares margin assets to posted margin, not equity to the maintenance floor (`market-depth.tsx:697-711`), so a fully funded position can look safe while the call is active. - still open
  - `deposit_futures_margin` and `close_position` have no curated entries; they appear only as humanized specialist tools in All farm tools (`action-catalog.ts:1252-1268`), while `buy-futures` and `futures-curve` do. - still open
  - `buy_futures` accepts dry-run (`markets` is in `DRY_RUN_DOMAINS`, `registry.ts:218-230`), so the ActionDialog Review can preview the quote, but there is no scenario table or max-loss line built from it (`action-dialog.tsx:249-357`). - still open
  - The expiry day is projected but invisible; the player cannot see the convergence clock or the delivery date on the row. - still open
  - No hedge view: `SaleableLots` and `FuturesCurveBoard` are separate cards (`market-desk.tsx:686-735`, `market-depth.tsx:52-215`, `823-891`). - still open
  - No futures settlement history table with daily mark, P&L and floor. - still open
  - The liquidation receipt is a notice string (`market-system.ts:1445-1456`); there is no `What to do next` list and no payable wall entry. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
