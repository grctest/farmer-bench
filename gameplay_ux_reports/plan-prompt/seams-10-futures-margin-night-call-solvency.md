# Futures margin, night call and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** Positions, marks, margin and a call-risk flag are shown, and the engine has a real three-night cure window with forced liquidation, but the UI has no call card with amount and deadline, no top-up flow, no consequence preview and no settlement history. A red badge without a cure is anxiety, not tension.

## What the prompt asks for

- The nightly mark-to-market visible: position, mark, equity, maintenance floor, with a timestamp.
- A call only when equity is below the floor, with amount, deadline and cure window.
- Top-up as a real cash transfer posted once; a duplicate posts nothing and says so.
- The margin asset counted once in NAV and no cash minted through the call path.
- An unmet call flowing into accounts payable and credit standing, previewed before the deadline.
- No double settlement through close and expiry.
- Positions table, margin gauge, call card, top-up dialog, consequence preview, settlement history and NAV breakdown.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Positions table with contract, qty, entry, mark, P&L, margin | partial | partial | no | `PositionBook` on the market desk (`market-depth.tsx:640-749`, `market-desk.tsx:704`); rows show crop, side, bushels, entry/mark, unrealized and margin |
| Margin gauge against the maintenance floor | no | partial | no | `Margin cover` gauge divides `marginAssetCents / marginCents` (`market-depth.tsx:697-711`), not equity against the floor |
| Call card with amount, reason, deadline, cure window | no | partial | no | A boolean `marginCallRisk` banner (`market-depth.tsx:657-667`); the engine sets a 3-day deadline and a `MARGIN_CALL` notice (`market-system.ts:1355-1410`, `FUTURES_MARGIN_CURE_DAYS` at 1259) |
| Top-up dialog with cash before/after and max | no | partial | no | `deposit_futures_margin` tool (`markets.ts:1356-1385`); absent from `action-catalog.ts` |
| Duplicate top-up refused and explained | no | partial | no | Engine refusal only; no call reference in the UI |
| Consequence preview: payable and credit effect | no | no | no | Loss beyond margin becomes an accounts-payable obligation (`market-system.ts:1193-1234`); no UI projection |
| Settlement history with realized P/L and margin released | no | partial | no | `close_position` tool (`markets.ts:1268-1352`); turn history is generic, no per-position settlement list |
| NAV breakdown with margin counted once | no | no | no | Generic NAV buckets (`finance-plan.ts:441-478`); no margin-asset line or `counted once` note |
| AI trace of mark -> call -> cure | no | no | partial | Decision trace groups `buy_futures` under `market` (`decision-trace.ts:71`); no call or cure detail |

Legend: yes = the mode has a dedicated, legible surface; partial = reachable but generic, incomplete or raw; no = absent.

## Gaps

- `FuturesPositionView` carries no maintenance floor, equity, call amount, deadline or status (`protocol.ts:679-692`); the UI cannot render a call even if it wanted to.
- The call banner is a one-line `margin call risk` warning (`market-depth.tsx:657-667`) with no amount, no `by day X`, no available cash and no buttons.
- `deposit_futures_margin` and `close_position` are not in the Guided catalog; only `open-futures` is (`action-catalog.ts:604-609`), so the call cannot be answered from Guided Farm.
- No top-up dialog exists: no amount with max, no cash after, no margin after, no confirmation of the new cushion.
- The downstream consequence is invisible: no payable row, no credit-band effect and no date preview, even though the engine posts the shortfall as an obligation.
- There is no settlement history per position; a closed or expired position disappears into generic turn history.
- NAV is one number in the HUD plus generic buckets; the margin asset cannot be inspected or checked for double counting.
- Equity and available cash are not distinguished, so a student can believe a call is already covered by cash.

## Proposed UX

- **Futures card** in the plan queue whenever a position is open: one row per position (`Short Corn 2 · entry $4.40 · mark $4.52 · +$600`), a margin bar with the floor tick and cushion, and a status pill `healthy / watch / call / cured / missed`.
- **Pinned call banner** above the chores when equity is below the floor: `Margin call $350 by day 18 (3 days)`, buttons `Deposit margin`, `Close part`, `View consequence`; it collapses only after an explicit choice.
- **Position detail dialog** with three tabs: `Margin` (margin balance, floor, cushion, last mark with timestamp), `Settlement` (per-night mark, P&L delta, equity, floor, status), `Hedge` (cash-crop value against futures P&L with a net line).
- **Top-up dialog:** amount with `Cure fully`, cash before -> after, margin before -> after, a note that margin is not a fee but can be lost, and a confirm restating the new cushion. The posted ledger line is shown after.
- **Consequence preview:** the shortfall as a payable with due date, the credit-band effect and the date it hits, all before the deadline.
- **Liquidation receipt** in the journal: price used, realized loss, `Owed to broker`, and a `What to do next` list.
- **Settlement history** per position: closed/expired entries with realized P/L, margin released and the ledger lines.
- **NAV breakdown:** futures margin asset with `counted once` and its current value, separated from cash.
- **Primary flow:** gauge turns amber overnight -> open the row -> call banner -> preview deposit or partial close -> confirm -> gauge refills and the banner reads `Cured - $350 deposited` -> hedge tab explains the offset.

## Data and server needs

- Extend `FuturesPositionView` (`protocol.ts:679-692`) with `maintenanceFloorCents`, `equityCents`, `marginLevelPct`, `status`, `call {shortfallCents, deadlineDay, cureWindowDays, calledDay}` and `lastMarkDay`.
- Project the `MARGIN_CALL` notice (`market-system.ts:1394-1410`) into `alerts`/`deadlines` with the call id and `enablingTool` so the banner links to the tool.
- Add catalog entries for `deposit_futures_margin` and `close_position` with position prefills and the call reference.
- Return structured details for deposit, close and liquidation inbox entries (amount, cash after, margin after, duplicate refusal with the existing ledger line).
- Project the payable created beyond posted margin (`market-system.ts:1193-1234`) into the finance view with its due date and credit effect.
- Add the margin asset to the NAV breakdown with a `countedOnce` note and a reconciliation residual.
- Keep mark prices, floors, standing adjustments and liquidation engine-side.

## Accessibility

- The gauge pairs the visual with text (`margin level 84% - below floor`); the threshold is written, not only drawn.
- Prices, quantities and money use tabular figures with units (`bu`, `$`, `%`); status is text plus icon plus colour.
- The history table has a caption and sortable headers; the call card is announced when it appears.
- Dialogs trap focus and return it; the liquidation receipt is announced politely.
- Reduced motion stops gauge animations; the values remain.

## Player mental model and learnability

- **Prerequisites:** the student knows a hedge can lose money when the market moves against the position.
- **Likely misconception:** a margin call is optional or can be ignored, and the margin balance is the same as cash. The call card must show the deadline and the consequence preview together, and the top-up dialog must separate cash from margin.
- **First success:** respond to one call by topping up and watch the gauge return above the maintenance floor.
- **Teaching order:** open a position, read the nightly mark, understand the call, cure or accept the consequence, then settle.
- **Safe practice:** before opening, the position preview shows the mark that would trigger a call.

## Usability risks

- **Missing the three-day cure window** - prevention: the call card countdown plus the consequence preview; recovery: top up, close part of the position, or accept the payable and its credit hit.
- **Topping up twice** - prevention: one transfer per call, with the posted ledger line shown; recovery: the duplicate message points at the existing deposit.
- **Believing equity is cash** - prevention: the mark-to-market explanation with its timestamp; recovery: the NAV breakdown separates the margin asset from cash.
- **Double settlement at close and expiry** - prevention: the position is removed after the first settlement; recovery: the second attempt is refused with the history shown.
- **Reading the mark as the price you will get** - prevention: the mark is labelled `mark (estimate at last close)` and the settlement price is labelled on the receipt; recovery: the settlement line shows the price used.

## Emotional experience and pacing

- **Before:** confidence in a hedge.
- **During:** overnight tension at the mark, then agency from three clear options.
- **After:** relief when cured; an honest consequence when missed.
- **Peak and ending:** the gauge returning above the floor is the peak; settlement and NAV reconciliation are the ending. Remove panic from an unexplained call.

## Juice and feedback moments

- **Margin call** (level 2): the call card appears with the amount and a marker on the gauge; reduced motion: instant card; sound: an alert knock, opt-in, never a klaxon.
- **Top-up posts** (level 1): the gauge rises and the call clears, ending on the settled margin; reduced motion: instant; sound: none.
- **Settlement** (level 3): realized P/L and margin release appear on the receipt; reduced motion: final values; sound: cash, opt-in.
- **Missed call** (level 1): the payable line posts in amber with the credit effect; reduced motion: same; sound: none.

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

## Core dependencies (out of scope)

- Mark prices, maintenance floors, standing adjustments, settlement entries, liquidation and NAV are engine-owned; the UI displays them.
- Cash and payables postings flow through the finance system; the UI shows the ledger lines.
- Emergency micro-credit terms belong to the credit system; the UI quotes them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - `FuturesPositionView` carries no maintenance floor, equity, call amount, deadline or status (`protocol.ts:679-692`); the UI cannot render a call even if it wanted to. - still open
  - The call banner is a one-line `margin call risk` warning (`market-depth.tsx:657-667`) with no amount, no `by day X`, no available cash and no buttons. - still open
  - `deposit_futures_margin` and `close_position` are not in the Guided catalog; only `open-futures` is (`action-catalog.ts:604-609`), so the call cannot be answered from Guided Farm. - still open
  - No top-up dialog exists: no amount with max, no cash after, no margin after, no confirmation of the new cushion. - still open
  - The downstream consequence is invisible: no payable row, no credit-band effect and no date preview, even though the engine posts the shortfall as an obligation. - still open
  - There is no settlement history per position; a closed or expired position disappears into generic turn history. - still open
  - NAV is one number in the HUD plus generic buckets; the margin asset cannot be inspected or checked for double counting. - still open
  - Equity and available cash are not distinguished, so a student can believe a call is already covered by cash. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
