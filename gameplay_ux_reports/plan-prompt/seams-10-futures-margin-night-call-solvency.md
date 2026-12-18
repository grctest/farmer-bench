# Futures margin, night call and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current market desk already projects the nightly mark and the call: `FuturesPositionView` carries `markCents`, `unrealizedCents`, `maintenanceFloorCents`, `equityCents`, `marginCallAmountCents`, `marginCallRisk`, `marginCallDeadlineDay` and `marginCallYearIndex` (`src/_elysia/app/src/protocol.ts:1198-1220`), and `market-depth.tsx` renders a "Margin call risk" alert plus two gauges (margin cover, equity vs maintenance floor) for each open position (`src/_astro/src/components/game/market-depth.tsx:1510-1637`). The action catalog offers open, close and `deposit_futures_margin` (`action-catalog.ts:856-897`). What is missing is the *decision*: no cure window expressed as a three-day countdown, no top-up dialog that previews cash before → after and the resulting margin level, no consequence preview that shows the payable and credit-band hit before the deadline, no "counted once" NAV line, and no duplicate-call guard the player can see. A call can also arrive with a raw code and a raw position id on the surface.

## What the prompt asks for

- Make the nightly mark-to-market visible: position, mark price, equity and maintenance floor, updated each night with a timestamp.
- Trigger a call only when equity is below the floor, and show amount, deadline and cure window.
- Let the player top up as a real cash transfer that posts once; a duplicate deposit posts nothing and says so.
- Count the margin asset once in NAV and never mint cash through the call path.
- Show an unmet call flowing into accounts payable and credit standing, with the consequence previewed before the deadline.
- Prevent double settlement: a position cannot settle twice through close and expiry.
- Guided Farm Futures card / Margin call banner / top-up suggestion; Manual futures desk, call detail, top-up dialog, settlement history, NAV and payables; AI trace reading the call, checking cash, topping up and showing the payable/credit effect.
- Deal-before-commit previews (cash and margin before/after; realized P/L and margin released before close) and in-dialog receipts.
- Failure copy for missed call, insufficient cash, duplicate deposit, cleared call, expiry and close/expiry race.
- Accessibility: gauge pairs visual with text, tabular units, status as text + icon + colour, captioned history table, focus-trapping dialogs, reduced motion, 360 px, axe-clean.

## Current UX support

Legend: **yes** = the mode exposes the task end to end; **partial** = a projection or generic form exists but the decision-critical piece is missing; **no** = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nightly mark with equity vs floor | partial | yes | partial | Position rows show entry/mark, unrealized, margin, floor, two gauges (`market-depth.tsx:1564-1633`); `futuresMarks` reads marks (`integrity-plan.ts:269-294`) |
| Margin call shown with amount, floor, reason | partial | yes | partial | `role="alert"` call list with margin, equity, floor, call, deadline (`market-depth.tsx:1529-1563`) |
| Cure window as a three-day countdown with timestamp | no | partial | no | Deadline day published (`protocol.ts:1216-1217`) but no mark timestamp, no days-left countdown |
| Top-up dialog previewing cash and margin before/after | no | partial | no | Generic `deposit_futures_margin` form (no field override in `action-fields.ts:784-794` is for `buy_futures`) |
| One transfer posts; duplicate refused visibly | no | partial | no | No duplicate guard or "already posted today" copy in the desk |
| Unmet call → payable + credit effect, previewed first | no | partial | no | No payable/consequence preview in `market-depth.tsx:1529-1563`; no credit-band projection |
| Margin asset counted once in NAV | no | partial | no | `navBreakdown` dedupes labels generally (`finance-plan.ts:443-479`); no futures-specific "counted once" line |
| Close/expiry settle once | no | partial | no | `FUTURES_EXPIRY_SETTLED` copy exists (`language.ts:145`); no visible race guard |
| Settlement history with realized P/L and released margin | no | partial | no | Tool receipts render generically (`action-dialog.tsx:1043-1136`); no futures settlement table |
| Call/history inspectable after season | no | partial | no | No dedicated call-history view on the desk |
| Position named by contract, side, quantity | no | partial | partial | Rows render `position.id` in mono (`market-depth.tsx:1569`) with crop/side/bu nearby (`:1570-1573`) |
| In-dialog receipt at the desk, not a toast | no | partial | no | Shared receipt stage exists (`game-flows.tsx:216,295`) but no desk-local futures receipt |

## Gaps

- **No mark timestamp.** `FuturesPositionView.markCents` and the call fields are published (`protocol.ts:1204-1217`) but no "as of last night" stamp is rendered in `market-depth.tsx:1575-1602`, so a stale or missing mark can read as today's price. `integrity-plan.ts:281-284` also drops any timestamp it might read.
- **The call has no cure window on screen.** The alert lists a cure-by day (`market-depth.tsx:1551-1557`) but no "3 days left" countdown and no consequence preview beside it; the prompt's "three days" is not visible anywhere.
- **No top-up deal.** `buy_futures` has bounded crop/side/quantity/delivery day (`action-fields.ts:784-794`), but there is no field override or preview for `deposit_futures_margin`, so the player cannot see cash before → after or the margin level the deposit will produce before committing.
- **No duplicate-call notice.** Nothing in the desk states "a top-up for this call already posted today"; the shared receipt (`action-dialog.tsx:1065-1084`) shows a call result but does not dedupe by call.
- **No payable/credit consequence preview.** The debt and standing effects live in the engine; the only credit rating text in the dashboard is the emergency-loan default receipt (`finance-desk.tsx:679-689`), not a futures call consequence.
- **NAV "counted once" is generic.** `assetLiabilityBuckets` dedupes by label (`finance-plan.ts:447-463`) but nothing marks margin as a counted-once asset separate from cash.
- **Raw ids on the surface.** `market-depth.tsx:1569` renders `position.id` in `font-mono`; `entity-options.ts:141-156` also appends ids to option labels. The prompt wants contract + side + quantity, not an internal id.
- **No double-settlement guard visible.** No row-level state distinguishes "settled at close" from "expired and removed"; the second attempt has no visible refusal.

## Proposed UX

- **Futures card in the plan queue** (Guided Farm): one line per open position — "Corn short, 8,000 bu — equity $4,200 vs floor $5,000 — call $800, cure by day 240" — with a suggestion to top up or close part. Reuse `SuggestionsPanel` (`suggestions-panel.tsx:16-79`) and `MetricGauge` for the floor line.
- **Positions table** on the Manual Futures desk: contract (crop + delivery), side, quantity, entry, mark with timestamp, unrealized, margin, maintenance floor, equity, margin level and a status chip (`ok / call / cured / missed`). Keep the two existing gauges (`market-depth.tsx:1603-1633`) but add a text readout ("Margin level 84% — below floor").
- **Margin call card** (persistent, not a toast): amount, reason ("mark moved from X to Y"), a three-day countdown, available cash, and buttons `Top up`, `Close part`, `View consequence`. Reuse the shared `PreviewPanel`/`SettlementTicket` (`game-flows.tsx:39,104`) and the `ChoreWizard` step/preview/receipt stages (`:216-295`).
- **Top-up dialog:** amount input defaulted to the call amount, bounded by available cash, with cash before → after, margin before → after and the resulting equity vs floor on the confirm button ("Top up $800 — cash $2,400 after — equity above floor"). End on a desk-local receipt with ledger line and call-cleared state.
- **Consequence preview:** the shortfall as a payable, the credit-band effect and the date it hits, shown before the deadline; label it `estimate` with the same `state` mechanism `MoneyValue` already uses (`market-depth.tsx:1583-1586`).
- **Duplicate and race states:** a call card that says "A top-up for this call already posted on day X" with the ledger line; a position row that says "Settled at close on day X — expiry ignored" after the first settlement.
- **NAV breakdown:** one futures-margin line titled "Futures margin (counted once)" separate from cash, using the deduped bucket logic already in `finance-plan.ts:443-479`.
- **Per mode:** Guided Farm gets the card and one guided first call; Manual keeps the full desk, history and payables; the AI cockpit shows the mark, the cash check, the top-up call and any payable it created, with `humanizeTool` labels (`decision-trace-panel.tsx:48-50`) and no celebration.

## Data and server needs

- Add `markDay`/`markTimestamp` to `FuturesPositionView` (`protocol.ts:1198-1220`) and carry it into the call alert so "no mark yet" can be stated instead of zero.
- Publish `cureDaysLeft`, `callReason`, `insufficientCashGap`, `duplicateCall` and `settlementStage` on the same view; expose an enabling action for `deposit_futures_margin` and `close_futures` on the call card.
- Project the unmet-call payable and credit-band effect from the engine's settlement preview into a consequence panel; this is farm-financial data — keep it in the operator's session, out of shared compare/report surfaces.
- Return one top-up receipt per call with amount, margin after, ledger line and realized P/L; expose settlement history (close and expiry) with a single settlement id so the UI can refuse a second one.
- Add a field override for `deposit_futures_margin` with a bounded, cash-defaulted amount (`action-fields.ts` pattern at `:978-980`).

## Accessibility

- The gauge pairs its visual with text ("Margin level 84% — below floor"); prices, quantities and money use tabular figures with units; status is text + icon + colour.
- The call card is announced when it appears (`role="alert"` already at `market-depth.tsx:1531`); dialogs trap focus (`action-dialog.tsx:166`) and Escape closes with a discard guard (`:264`) returning focus to the call card.
- Reduced motion stops gauge animation while values remain (`global.css:216-218,263-264`); history is a caption-and-header table (reuse `ui/table.tsx`).
- Keyboard: positions rows → call actions → top-up field in order; the top-up button's accessible name matches visible text ("Top up $800"); at 360 px the gauge and history stack with 44 px targets, no horizontal overflow, axe-clean.

## Player mental model and learnability

- **Prerequisites:** the student knows a hedge can lose money when the market moves against it.
- **Likely misconception:** a margin call is optional or ignorable. The card must show deadline and consequence together.
- **First success:** respond to one call by topping up and watch the gauge return above the maintenance floor.
- **Teaching order:** open a position → read the nightly mark → understand the call → cure or accept the consequence → settle.
- **Safe practice:** before opening, the preview shows the mark that would trigger a call (the teaching beat "a hedge is a cash commitment, not one-click insurance"); the first call is small.

## Usability risks

- **Missing the three-day window** - prevention: countdown plus consequence preview on the card; recovery: top up, close part, or accept the payable and credit hit knowingly.
- **Topping up twice** - prevention: one transfer per call with the posted ledger line shown; recovery: duplicate message points at the existing deposit.
- **Equity read as cash** - prevention: mark-to-market explanation with timestamp; recovery: NAV separates the margin asset from cash.
- **Double settlement at close and expiry** - prevention: row removed after first settlement; recovery: second attempt refused with history shown.
- **Stale or missing mark read as today's price** - prevention: every mark carries its timestamp and "no mark yet" is stated; recovery: next nightly mark and history table.
- **Call amount shown without its basis** - prevention: card shows equity, floor and difference, not just the call; recovery: gauge and mark history explain any change.
- **Disabled top-up with invisible reason** - prevention: button shows "Insufficient cash — gap $X, emergency credit available" on its face, not only as a `title`; recovery: a `Certify`/`Change buyer`-style enabling action opens the cash source.

## Emotional experience and pacing

- **Before:** confidence in a hedge.
- **During:** overnight tension at the mark, then agency from three clear options.
- **After:** relief when cured; an honest consequence when missed.
- **Peak and ending:** the gauge returning above the floor is the peak; settlement and NAV reconciliation are the ending. Remove panic from an unexplained call.

## Juice and feedback moments

- **Margin call** (level 2): call card appears with amount and gauge marker, `fb-pulse-dot` once (`juice.ts:18-33`, `global.css:166-171`); reduced motion: instant card; sound: alert, opt-in.
- **Top-up posts** (level 1): gauge rises, call clears; reduced motion: instant; sound: none.
- **Settlement** (level 3): realized P/L and margin release on the receipt; reduced motion: final values; sound: cash, opt-in, earned and rare.
- **Missed call** (level 1): payable line posts in amber with plain copy; reduced motion: same; sound: none.

## Open questions

- Is a nightly mark too fast for a student to learn from before the first call?
- Should the tutorial offer closing part of the position before topping up?
- After one call, do students distinguish the margin asset from cash?
- Does a raw `marginCallRisk` boolean need a plain-language band before it reaches the alert?

## Acceptance criteria

- [ ] A student can see a call, understand amount and deadline, and top up or close without reading JSON or a tool name.
- [ ] The call is derived from the nightly mark and maintenance floor, never typed by the player.
- [ ] Topping up posts one cash transfer and a duplicate posts nothing.
- [ ] An unmet call becomes a payable with a visible credit consequence and no minted cash.
- [ ] The margin asset is one NAV line, counted once, separate from cash.
- [ ] A position cannot settle twice through close and expiry.
- [ ] Call history and settlement history remain inspectable after the season.
- [ ] No raw tool name, JSON, contract id or `position.id` appears on the futures desk; the position is named by crop, side and quantity.
- [ ] Top-up amount is bounded by cash, defaulted to the call, and the preview shows cash and margin after before posting.
- [ ] Equity, floor and call are shown together with the mark's timestamp; a missing mark is stated, not zero.
- [ ] Each blocked or disabled top-up states its reason on the button face with an enabling action.
- [ ] At 360 px the gauge and history table have no horizontal overflow, 44 px targets and are axe-clean.
- [ ] A test names the no-double-settlement behaviour: close and expiry on the same night settle once and the second attempt is refused.

## Core dependencies (out of scope)

- Mark prices, maintenance floors, standing adjustments, settlement entries, liquidation and NAV are engine-owned (`src/farmbench/engine/finance.ts`, `src/farmbench/tools/registry/finance-credit.ts`); the UI displays them.
- Cash and payables postings flow through the finance system; the UI shows the ledger lines it is given.
- Emergency micro-credit terms belong to the credit system; the UI quotes them rather than recomputing an annual rate.
- A mark timestamp, duplicate-call flag and single settlement id must be published by the engine before the UI can promise the timestamped, deduped, once-only behaviour described here.
