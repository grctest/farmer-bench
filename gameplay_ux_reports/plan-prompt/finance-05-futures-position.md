# Futures position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-05-futures-position.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Market desk already shows each futures position with entry, mark, unrealized P&L, posted margin, maintenance floor, margin-call shortfall, cure deadline and two gauges, and the nightly call/liquidation lifecycle is real; but the call is buried inside the desk rather than pinned, there is no deposit preview or `Cure fully`, no hedge view, no per-day settlement history, and a loss past margin simply drives cash negative instead of becoming a named payable.

## What the prompt asks for

- Teach what a futures contract is: a delivery promise with margin as a good-faith deposit, not a price and not a fee.
- Show daily P&L with a plain reason for the move, and a convergence clock that explains delivery approaching and nightly carry.
- Make a margin call impossible to miss and possible to cure: exact shortfall, deadline, and at least two legal next actions.
- Show the real downside: a loss can exceed the margin deposited, and a missed cure can liquidate the position.
- Keep the hedge connected to the grain it protects with a side-by-side cash-crop and futures view.
- Guided Farm: a Money desk `Futures` section, a pinned `Needs attention` call banner, a margin mini-gauge and row/dialog actions.
- Manual: markets futures actions with an entity picker for open positions, a `Deposit margin` action and read-only settlement history.
- AI cockpit: a `Risk monitor` panel with exposure, floor, cure deadline, the model's last decision and a replay of the settlement line.
- Failure copy for not enough cash to cure, liquidation, a second settlement and a pledged asset, each keeping position, margin and cash untouched.
- Accessibility: margin status as words + shape + colour, a gauge text label, a game-day deadline, units and signs, a real scenario table, reduced motion, 360 px stacking and axe-clean call banner and deposit sheet.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position row with crop, direction, size, entry, mark, unrealized and margin gauge | partial | partial | no | `PositionBook` futures list (`market-depth.tsx:1256-1325`); the row leads with the raw id (`:1261`), and `RiskBadge level="high"` (`:1265`) is the only status word |
| Maintenance floor, equity, call amount and cure date | yes | yes | no | Margin-call alert box (`market-depth.tsx:1217-1255`); fields from `FuturesPositionView` (`protocol.ts:1127-1148`) |
| Pinned `Needs attention` banner | no | no | no | The call renders inside the PositionBook card (`market-depth.tsx:1221-1255`); the HUD pin only reads engine deadlines (`deadline-pin.ts:96-115`), and a margin-call deadline is not one of them (`observe-alerts.ts:670-677`) |
| Deposit margin with `Cure fully` and a preview | partial | partial | no | Catalog entry (`action-catalog.ts:888-894`) and tool (`markets.ts:1357-1395`); the dialog's amount field has no shortfall default and `depositFuturesMargin` accepts any positive amount (`market-system.ts:1265-1300`) |
| Close / sell part of the position | partial | partial | no | `close_position` (`markets.ts:1270-1355`); catalog `action-catalog.ts:880-887`; no row button |
| Scenario table and max loss before opening | no | no | no | `buy_futures` posts 8% initial margin (`markets.ts:1114-1120`) but the dialog shows the dry-run result, not a +/- price table |
| Hedge comparison with the cash crop | no | no | no | Saleable lots and futures sit in different cards (`market-desk.tsx:1040-1105`) with no shared view |
| Per-day settlement history | no | partial | no | Market records list raw position fields (`market-desk.tsx:1170-1230`); no daily mark table |
| Margin call / liquidation notices | partial | partial | no | `MARGIN_CALL` and `MARGIN_LIQUIDATION` notices (`market-system.ts:1403-1412,1441-1450`); explained copy (`language.ts:135-138`); Inbox (`history-desk.tsx:200-236`) |
| Loss past margin becomes a payable | no | no | no | Liquidation posts margin plus unrealized to the ledger (`market-system.ts:1419-1432`); a negative result drives cash down with no `Owed to broker` record |
| AI risk monitor and replay | no | no | partial | Trace groups `buy_futures` into market (`decision-trace.ts:78`) but has no position, floor or cure; `deposit_futures_margin` and `close_position` are unmapped |
| Empty state | partial | yes | yes | "No open futures or option positions" (`market-depth.tsx:1207-1215`); no explanation of margin |

Legend: yes = the mode exposes the task end to end; partial = data or a generic form exists but the decision-critical piece is missing; no = absent from that mode.

## Gaps

- **The call is not pinned.** It is a box inside the Market desk (`market-depth.tsx:1221-1255`); the Guided Farm HUD pin (`GameScreen.tsx:272-273`) cannot see it because the cure deadline is not pushed as a deadline item (`observe-alerts.ts:670-677` pushes only expiry).
- **No `Cure fully` and no deposit preview.** The generic amount field does not default to the shortfall, and the deposit tool has no dry-run breakdown of wallet before -> after or margin floor after (`markets.ts:1357-1395`).
- **No scenario table or max-loss statement.** Nothing tells the player before opening that futures can lose more than the margin posted; the initial 8% margin is described only in the tool description (`markets.ts:1119`).
- **No hedge view.** Cash grain value (saleable lots) and the futures P&L are never shown together, so the offset lesson is unteachable.
- **No daily settlement history.** The row shows only the current mark (`market-depth.tsx:1268-1294`); there is no per-day mark, P&L delta or margin balance table.
- **No convergence clock or carry line.** Expiry is a bare `day N` (`market-depth.tsx:1290-1293`), and the nightly carry cost is not explained anywhere.
- **No roll action.** `roll_forward_contract` is forward-contract-only (`advanced-systems.ts:1387`); a futures month cannot be rolled from the UI.
- **Liquidation has no receipt.** The notice is one sentence (`market-system.ts:1441-1450`) and the generic outcome banner is the only trace; there is no price used, realized loss or recovery path.
- **Losses past margin are not a payable.** The ledger goes negative rather than creating an `Owed to broker` obligation, so NAV and the payable wall cannot show it.
- **No tutorial or hint.** `tutorial.ts:120-173` has no marketing objective and `hints.ts:3-36` has no futures hint.
- **Unrealized is shown as an estimate only when at risk.** `MoneyValue state={marginCallRisk ? 'estimate' : 'settled'}` (`market-depth.tsx:1275-1278`) implies a healthy unrealized number is settled cash, which it is not.

## Proposed UX

- **Money desk > Futures:** a compact section with one row per position - crop, `Long`/`Short`, contracts, entry, mark, `Unrealized +$X` in green or red, a margin mini-gauge and a worded status (`Healthy`, `Watch`, `Call`, `Cured`). The id moves to a secondary line.
- **Pinned call banner:** a high-contrast strip above the chore groups that cannot be dismissed without `Remind me later`, printing `Margin call · $350 short · cure by day 18` and two buttons, `Deposit margin` and `Sell part of the position`.
- **Deposit sheet:** amount defaulted to the exact shortfall with a `Cure fully` shortcut, wallet before -> after, margin after, floor, and the sentence "Margin is a deposit, not a fee - and it can be lost." Confirm restates all four numbers.
- **Position detail:** tabs `Position`, `Margin`, `Settlement`, `Hedge view`. `Position` carries the convergence clock (`N days to delivery`) and one night's carry line; `Margin` carries the floor, equity and call history; `Settlement` is a per-day mark table; `Hedge view` puts cash crop value beside futures value with a plain basis-and-timing note.
- **Open sheet:** a +/- price scenario table, margin required, maintenance floor and the maximum loss to cash, with a one-line "a futures loss can exceed the margin you post".
- **Liquidation receipt:** what happened, the price used, the loss, any remaining amount owed, and a `What to do next` list rather than a dead end.
- **Records > Futures:** filters plus a per-day P&L table with the journal line for each mark.

## Data and server needs

- `FuturesPositionView` (`protocol.ts:1127-1148`) already carries most fields; add `marginAssetCents` context, `daysToExpiry`, `carryCentsToday`, `maxLossCents`, `hedgeValueCents` and `enablingTool` per row.
- Push the margin-call cure deadline (`marginCallDeadlineDay`) into the deadline feed with an amount and the enabling tool (`observe-alerts.ts:670-677` only adds expiry today).
- Expose a settlement history slice (day, mark, P&L delta, margin balance, floor, status) from the nightly mark, or a read-only route that returns it.
- Make a loss past margin a structured payable so the obligations view and NAV can read `Owed to broker` (`market-system.ts:1419-1432`).
- Return the liquidation outcome as structured data (price, realized loss, payable) so a receipt can be built without parsing a notice string.
- Expose the hedge comparison inputs (cash lot value and expected basis) so the UI does not invent the offset.

## Accessibility

- Margin status is word (`Call`, `Cured`, `Healthy`) plus a shape/icon plus colour; the gauge's accessible name carries balance, floor and cushion.
- The cure deadline is a game-day date, not a real-time countdown, so a student can plan a phase.
- Keyboard path banner -> deposit sheet -> confirm; focus returns to the banner; Escape leaves the sheet.
- Numbers keep signs, thousands separators and units (`$, bu, days`); losses are never ambiguous; the scenario table is a real table.
- Reduced motion removes gauge animation but keeps the state change and the new numbers.
- At 360 px the gauge and banner stack with 44 px buttons and no horizontal overflow; the settlement table becomes labelled rows.

## Player mental model and learnability

- **Prerequisites:** the student knows a forward price locks a sale and that a futures position is marked daily.
- **Likely misconception:** margin is a fee or the maximum loss; the deposit sheet and scenario table must say a loss can exceed it before the first position.
- **First success:** open one short hedge, read the gauge, and cure a small call before its deadline.
- **Teaching order:** the position row, the margin gauge, the nightly mark, a call and its cure, the hedge view, then liquidation.
- **Safe practice:** one contract on one crop with a cushion large enough that the first call is small.

## Usability risks

- **Treating the maintenance floor as a target** - prevention: the gauge marks the floor and prints the cushion in dollars; recovery: the banner states the exact shortfall and deadline.
- **Ignoring a call until liquidation** - prevention: the pin, the high-contrast banner and `Remind me later`; recovery: a liquidation preview before the deadline and a receipt after.
- **Reading unrealized P&L as cash** - prevention: the row separates unrealized from the margin balance and labels every mark; recovery: the settlement tab shows the daily marks.
- **Expecting the hedge to cancel every loss** - prevention: the hedge view shows cash and futures side by side; recovery: the note explains basis and timing differences.
- **A disabled `Deposit margin` with an invisible reason** - prevention: the shortfall versus the wallet prints beside it; recovery: `Sell part of the position` and the emergency micro-loan stay offered.

## Emotional experience and pacing

- **Before:** confident curiosity about hedging.
- **During:** nightly tension at the gauge, then focused relief while curing a call.
- **After:** a lesson that feels earned: the farm was protected even when the position lost.
- **Peak and ending:** the call-and-cure night is the peak; the hedge-view comparison is the ending.

## Juice and feedback moments

- **Nightly mark** (level 1): one journal line with price move, P&L delta, margin and floor; reduced motion: same; sound: none.
- **Call banner** (level 2): the gauge turns red and the banner pins with both buttons; reduced motion: static red with text; sound: none.
- **Cure** (level 2): the gauge refills to its new level and the banner becomes `Cured - $350 deposited`; reduced motion: instant refill; sound: none.
- **Liquidation** (level 3, rare): the receipt lays out price, loss and payable; reduced motion: final receipt; sound: none.

## Open questions

- Which scenario teaches "losses can exceed margin" best: a near-miss, a real liquidation, or the table?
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
- [ ] The hedge view makes the cash-crop and futures relationship understandable.
- [ ] The AI cockpit can replay each mark, call and cure without changing the farm.
- [ ] No raw tool name, JSON or position id leads the row, banner or receipt; the position is named by crop, month and direction.
- [ ] A test names the liquidation receipt recovery path and the `Owed to broker` payable.

## Core dependencies (out of scope)

- Margin rates, maintenance floor and standing uplift are engine-owned (`market-system.ts:1247-1262`); the frontend only displays and previews them.
- The nightly mark and settlement must expose per-position P&L, margin balance and floor as structured data.
- Margin-call and cure-deadline notices need to reach the Inbox and deadline list.
- The payable treatment of losses beyond margin must be an engine rule readable in the obligations view.
- Liquidation outcome and its recovery path must be exposed before the UI can promise a fair warning.
