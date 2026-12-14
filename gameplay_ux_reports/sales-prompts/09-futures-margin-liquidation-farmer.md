# Futures margin and liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/09-futures-margin-liquidation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - futures can be opened, closed whole and margined through generic forms, the Market desk shows a position book with a margin gauge and a call-risk banner, and the engine enforces a three-night cure window, but there is no call dialog with a deadline, no partial close, no liquidation receipt, no statement and no hedge link, so the player cannot see the risk they are carrying or reconcile it with cash.

## What the prompt asks for

- A futures position made understandable: hedged lot, contract size, entry, current mark and P&L.
- Margin as a living number: posted margin, maintenance line, equity, and how far the market can move before a call.
- A margin call as a timed decision: deposit more, close part, close all, or let it liquidate.
- The lesson that a losing hedge is still a hedge: physical gain versus futures loss, and the net is what matters.
- Honest cash and margin: every debit and credit appears on a statement.
- Forced liquidation as a consequence the player saw coming, not a surprise.
- Guided Farm: a Futures desk, a Position card in Holdings, a HUD margin gauge when a call is active, and a Deadline tab item.
- Manual: futures order form, margin deposit form and Records → Markets → Futures statement.
- AI cockpit: a decision card per futures action with the snapshot, the margin math and the model's choice, with nightly marks in replay.
- An open-position dialog previewing margin, fees, call price and worst case; a call dialog; a liquidation receipt.
- Nightly P&L feedback, failure recovery, accessibility and deterministic marks.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Open a position with preview of margin, fees, call and worst case | partial | partial | partial | `buy_futures` returns the position plus `notionalCents`, `feeCents`, `spotPriceCents` (`markets.ts:1113-1264`); `ActionDialog` renders preview details (`action-dialog.tsx:249-357`) but no call price or worst case. |
| Position card: entry, mark, P&L, margin, gauge, call price, expiry | partial | partial | partial | `PositionBook` shows entry/mark, unrealized, margin and a margin-cover gauge (`market-depth.tsx:640-749`); expiry is projected but not rendered, and no call price or maintenance line is shown. |
| Maintenance line and call price that match enforcement | no | no | no | The projected risk uses the entry price × 6% (`observe-views.ts:980-996`), while enforcement uses the live mark and a standing-aware floor (`market-system.ts:1247-1255`, `:1355-1451`). |
| Margin call as a deadline with choices | no | partial | partial | A call notice is written to state notices (`market-system.ts:1384-1411`) but notices are not in `TurnContext` (`records.ts:17-30` skips them, `protocol.ts` has no notices field); `deposit_futures_margin` (`markets.ts:1353-1385`) and `close_position` are separate forms. |
| Deposit margin | no | partial | partial | Generic `deposit_futures_margin` form only; no amount-required or equity context. |
| Close part or all | no | partial | partial | `close_position` closes the whole position (`markets.ts:1266-1351`); there is no quantity input for a partial close. |
| Nightly mark and P&L in the journal | no | partial | partial | The engine marks at Night (`market-system.ts:1838+`); the Integrity desk lists marks and margin from records (`integrity-desk.tsx:508-545`, `integrity-plan.ts:258-291`); no per-night journal line. |
| Futures statement | no | no | no | No ledger or statement screen; `RecordsDialog` is an id list (`records-dialog.tsx:76-105`) and `ledger` is skipped by the records projection (`records.ts:18`). |
| Liquidation receipt | no | partial | partial | Liquidation posts a ledger entry and a notice (`market-system.ts:1416-1448`); there is no receipt view, and the notice is not surfaced. |
| Hedge link to the physical lot | no | no | no | No link is stored on the position or projected to the UI. |
| HUD margin gauge when a call is active | no | no | no | The HUD shows cash/debt/NAV only; margin appears only inside the Market desk (`market-depth.tsx:697-711`). |
| Same seed, same marks and call timing | yes | yes | yes | Marks and term-structure quotes are state-derived (`market-system.ts:1846+`, `markets.ts:1146-1153`). |

## Gaps

- The risk flag in `PositionBook` can disagree with the engine's call decision: the projection uses entry × 6% while enforcement marks the position live and widens the floor for poor standing (`observe-views.ts:980-996` versus `market-system.ts:1247-1255`). A player can be liquidated while the desk says no risk, or see a false alarm.
- The gauge divides each position's margin by the total margin asset of every position (`market-depth.tsx:697-711`, `marginAssetCents` at `observe-views.ts:963-994`), so two positions make each gauge wrong.
- Expiry (`expiryDay`, `expiryYearIndex`) is in the projection (`protocol.ts:690-691`) but the card never prints it.
- There is no call price, no maintenance line in dollars, no equity, no deadline and no choices; the cure window is three nights (`market-system.ts:1258-1259`) and the player cannot see it.
- Call and liquidation notices are invisible in the dashboard because `notices` is not projected; the only hint is the red banner (`market-depth.tsx:661-667`).
- A partial close is impossible in the engine, so "close part" in the prompt's call dialog has no backend.
- The nightly mark and P&L never enter the journal as an attributable line, so the position's loss appears as a sudden total.
- There is no statement, so a margin debit cannot be reconciled with cash, and a liquidation's remaining payable cannot be traced.
- The hedge link is absent: the player cannot see the physical gain beside the futures loss.
- No call alert or expiry warning exists in the Deadline tab; futures expiry is not a scheduled item.

## Proposed UX

- **Futures desk** tab in the Market desk: a one-line risk summary ("2 positions · margin 62% used · next call in 4 days"), open positions, working orders and `New position`. The position book stays, but each card is rebuilt below.
- **Position card**: commodity, side, quantity, expiry with days left, entry, mark, unrealized P&L as sign plus the word gain/loss, margin posted, maintenance line at the live mark, equity, a gauge reading "cover 118% · call at $4.41", and actions `Add margin`, `Close`, `Linked lot`, `Alert`.
- **Open-position dialog**: contract summary, notional, initial margin (8%), maintenance line (6%, standing-aware), fees, cash after, "corn can fall $0.37/bu (7.4%) before a call", and a worst-case line at the maintenance floor.
- **Margin call card**: amount required, deadline with a countdown ("day 97, 2 nights left"), current equity and floor, choices `Deposit`, `Close all` (partial only when the engine supports it), and the default if nothing is done: liquidation.
- **Liquidation receipt**: closed quantity, exit price, realized P&L, margin returned, any amount still owed as a payable, cash/NAV effect, and a plain sentence ("the market moved below your maintenance line and the broker closed the position").
- **Statement** section: date, description, debit, credit, balance, with a link to the run time; grouped by position.
- **Hedge link** panel: physical lot, futures position and the combined net, with one sentence on why a losing futures leg can still be a good hedge.
- Primary flow: notice the risk summary → open a position card → read mark, equity and call price → choose deposit or close → preview cash after → confirm → read the nightly line → act on a call card before the deadline → inspect the receipt.

## Data and server needs

- Project per position: `marginCallDeadlineDay`, `maintenanceFloorCents` at the live mark, `equityCents`, `callPriceCents`, `marginUsedPct`, expiry and a per-position margin asset, replacing the entry-price floor and shared asset (`observe-views.ts:954-1001`).
- Add a HUD margin summary (`marginUsedPct`, `nextCallDay`, `equityCents`) to the farm summary projection.
- Surface `state.notices` (call, liquidation) in the Inbox or Deadline tab; add a futures deadline derived from `marginCallDeadlineDay` and an expiry warning.
- Extend the preview contract for futures actions with `notionalCents`, `initialMarginCents`, `maintenanceCents`, `feesCents`, `cashAfterCents`, `callPriceCents` and `worstCaseCents`.
- Add a liquidation receipt payload to the tool result, and a bounded futures statement slice from the ledger postings.
- A partial close and a hedge link need engine work: a quantity-based close and a lot reference on the position.

## Accessibility

- Margin is dollars plus percent plus words ("62% used"), never a bare gauge.
- Call alerts are text with a deadline date and a countdown, not only a pulsing red banner.
- P&L direction pairs colour with a sign and the word gain/loss.
- The statement is a real table: keyboard navigable, sortable, with a caption and row descriptions.
- Reduced motion stops gauge animation and number roll-ups; the settled numbers are always visible.

## Player mental model and learnability

- **Prerequisites:** the student has sold grain and knows a hedge locks a price for a physical lot; margin only makes sense once the hedge idea does.
- **Likely misconception:** a losing futures position is a failed hedge, or posted margin is a fee. The hedge link shows physical gain beside futures loss and the combined net, and the card separates margin from P&L.
- **First success:** open one small hedge, post margin, read the nightly P&L line, and see the call price on the gauge before any call happens.
- **Teaching order:** forward contract → one futures hedge → margin and the mark → the call → partial closes and the hedge link. The call card appears only after the gauge has been read for a few nights.
- **Safe practice:** the open dialog previews margin, fees, call price and worst case, and a guided first hedge uses one contract in a `Practice, unranked` run where a liquidation costs no ranked outcome.

## Usability risks

- **Not understanding the call deadline** - prevention: the call card shows amount, deadline, equity, floor and the default if nothing is done; recovery: deposit or close from the same card without navigating away.
- **Reading the gauge as a score** - prevention: cover is dollars plus percent plus words, with the call price beside it; recovery: the statement shows each margin, mark and liquidation entry.
- **Closing the wrong quantity or position** - prevention: the confirmation names the position id, quantity and estimated P&L, and `Close all` uses a deliberate second confirm; recovery: the receipt is inspectable, and there is no instant undo.
- **Trust risk - the risk flag disagrees with the engine** - prevention: the UI uses the same standing-aware floor and live mark as enforcement, or labels its number as an estimate; recovery: the call card reproduces the engine's equity and floor so a discrepancy is visible, never papered over.

## Emotional experience and pacing

- **Before:** tension - real money is on deposit, but the preview should make the risk legible, not frightening.
- **During:** focus each night as the mark posts with the call price visible; the gauge moves slowly and never pulses like an alarm.
- **After:** relief when the hedge is closed against the sale, or a sober accounting after a liquidation.
- **Peak and ending:** the margin-call decision is the peak; closing the hedge when the grain sells is the ending. Remove shock - a liquidation must have been foreseeable, with a quiet receipt rather than a punishing sting.

## Juice and feedback moments

- **Nightly mark** (level 1): the P&L line posts and the gauge moves one notch; reduced motion: number only; sound: none.
- **Margin call** (level 2): the call card and deadline appear with the amount and the choices; reduced motion: static card; sound: one urgent but soft tone, opt-in.
- **Hedge closed** (level 3 at the milestone, level 2 for routine closes): the futures P&L and the physical lot settle into a combined net; reduced motion: final net; sound: none.
- **Liquidation receipt** (level 1, deliberately somber): the receipt appears static with the realized loss and any amount owed; no celebration and no stinger; reduced motion: same; sound: none.
- **AI cockpit margin decision** (level 0-1): the position snapshot, margin math and the model's choice appear as static rows with the `AI` label and the nightly marks in replay; sound: none.

## Open questions

- Does the hedge link make a losing futures position feel fair, or is it read too late?
- How much margin education is needed before the first position - a guide or a forced small trade?
- Should a liquidation be reversible at a cost, or is finality the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Opening a position previews margin, fees, call price and worst case.
- [ ] A margin call shows the amount, the deadline and the consequence of inaction.
- [ ] The nightly mark and P&L appear in the journal and on the statement.
- [ ] Liquidation produces an inspectable receipt and a balanced cash/NAV story.
- [ ] The hedge link shows the physical lot and the combined net position.
- [ ] The displayed risk flag uses the same floor and mark as enforcement, or is labelled an estimate.
- [ ] The same seed produces the same marks and the same call timing.

## Core dependencies (out of scope)

- The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced (`markets.ts:127-134`, `market-system.ts:1355-1451`).
- Partial close support: `close_position` today closes the whole position (`markets.ts:1266-1351`).
- The hedge link: positions carry no lot reference, so the combined net needs an engine field.
- Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it.
- Contract specs, expiries and fees from the catalog, and delivery rules if futures ever go to delivery.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The risk flag in `PositionBook` can disagree with the engine's call decision: the projection uses entry × 6% while enforcement marks the position live and widens the floor for poor standing (`observe-views.ts:980-996` versus `market-system.ts:1247-1255`). A player can be liquidated while the desk says no risk, or see a false alarm.
  - The gauge divides each position's margin by the total margin asset of every position (`market-depth.tsx:697-711`, `marginAssetCents` at `observe-views.ts:963-994`), so two positions make each gauge wrong.
  - Expiry (`expiryDay`, `expiryYearIndex`) is in the projection (`protocol.ts:690-691`) but the card never prints it.
  - There is no call price, no maintenance line in dollars, no equity, no deadline and no choices; the cure window is three nights (`market-system.ts:1258-1259`) and the player cannot see it.
  - Call and liquidation notices are invisible in the dashboard because `notices` is not projected; the only hint is the red banner (`market-depth.tsx:661-667`).
  - A partial close is impossible in the engine, so "close part" in the prompt's call dialog has no backend.
  - The nightly mark and P&L never enter the journal as an attributable line, so the position's loss appears as a sudden total.
  - There is no statement, so a margin debit cannot be reconciled with cash, and a liquidation's remaining payable cannot be traced.
  - The hedge link is absent: the player cannot see the physical gain beside the futures loss.
  - No call alert or expiry warning exists in the Deadline tab; futures expiry is not a scheduled item.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the margin projection now carries maintenance floor, call amount and deadline (`observe-views.ts:1378-1403`); the per-position gauge divisor issue was not re-verified.
