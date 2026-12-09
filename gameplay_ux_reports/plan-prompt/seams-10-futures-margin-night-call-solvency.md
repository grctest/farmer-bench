# Futures margin, night call and solvency chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/seams-10-futures-margin-night-call-solvency.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Futures tools and margin-call alerts exist, but there is no positions table, margin gauge, call card with amount/deadline, top-up dialog or consequence preview, so a margin call cannot be understood or answered from the UI.

## What the prompt asks for

- The nightly mark-to-market visible: position, mark, equity, maintenance floor, timestamp.
- A call only when equity is below the floor, with amount, deadline and cure window.
- Top-up as a real cash transfer posted once; duplicates refused.
- Margin counted once in NAV, with no minted cash through the call path.
- An unmet call flowing into payables and credit standing, previewed before the deadline.
- No double settlement through close and expiry.
- A positions table, gauge, call card, top-up dialog, consequence preview, settlement history and NAV breakdown.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Positions table with mark, P&L, equity, floor | no | partial | no | `get_futures_positions` prose in `InboxCard`; no table |
| Margin gauge and call card | no | partial | no | Margin alerts can appear in `AlertList` / `JournalPanel` with `MARGIN_CALL` code; no amount/deadline card |
| Top up / close / roll | no | partial | no | `deposit_futures_margin`, `buy_futures`, `roll_futures` forms in `PlayScreen`; More tools in `GameScreen` |
| Duplicate top-up refused and explained | no | partial | no | Engine result code; no call reference in UI |
| Consequence preview (payable, standing) | no | no | no | No payable or standing projection |
| Settlement history | no | partial | no | History card lists turns, not settlements |
| NAV breakdown with margin counted once | no | no | no | Single NAV number in HUD |
| AI trace of mark → call → cure | no | no | partial | `AIScreen` logs / `RunDetail` transcript |

## Gaps

- `GameScreen` has no Futures card or pinned call banner; `action-catalog.ts` has no futures actions.
- The margin call is only a generic alert string; shortfall, cure deadline and legal next actions are not rendered.
- `deposit_futures_margin` has no context: no call amount, no cash-after preview, no max.
- There is no settlement timeline or per-day P&L.
- NAV is one line; the margin asset cannot be inspected or checked for double counting.
- Payables beyond margin are not projected into the obligations view.

## Proposed UX

- **Futures card** in Guided Farm when a position is open: one row per position (`Short Corn 2 · entry $4.40 · now $4.52 · +$600`), a margin bar with floor tick and cushion, and a status pill `healthy / watch / call / cured / missed`.
- **Pinned call banner** above the chores: `Margin call: $350 by day 18`, buttons `Deposit margin`, `Sell position`, `View cash`; it collapses only after an explicit choice.
- **Position detail dialog** with tabs: `Margin` (balance, floor, cushion, nightly mark), `Settlement` (per-day price, P&L delta, margin after, floor, status), `Hedge view` (cash crop value vs futures P&L with a net line).
- **Top-up dialog:** amount with `Cure fully`, cash after, margin after, a note that margin is not a fee but can be lost, and a confirm stating the new cushion.
- **Consequence preview:** the shortfall as a payable, the credit band effect and the date it hits.
- **Liquidation receipt** in the journal: price used, realized loss, `Owed to broker`, and a `What to do next` list.
- **Primary flow:** gauge turns amber overnight → open the row → call banner → preview deposit or partial close → confirm → gauge refills and the banner reads `Cured - $350 deposited` → hedge tab explains the offset.

## Data and server needs

- Add a `futures` projection to `TurnContext`: positions (id, crop, side, contracts/quantity, entry, mark, unrealizedCents, marginBalanceCents, maintenanceFloorCents, marginLevelPct, status, call `{shortfallCents, deadlineDay, cureWindowDays}`, expiryDay), per-day settlement lines, payable beyond margin and NAV contribution.
- Project the call into `alerts`/`deadlines` with an `enablingTool` and the call id so the banner links to the tool.
- Return structured `details` for deposit, close, roll and settlement inbox entries.
- Include the margin asset in a `navBreakdown` with a `countedOnce` note.
- Keep mark prices, floors, standing adjustments and liquidation engine-side.

## Accessibility

- The gauge pairs the visual with text ("margin level 84% - below floor").
- Prices, quantities and money use tabular figures with units; status is text + icon + colour.
- History tables have captions and headers.
- Dialogs trap focus and return it; the call card is announced when it appears.
- Reduced motion stops gauge animations; the values remain.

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
