# Futures position - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-05-futures-position.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Futures tools, position ids and some margin alerts exist in Manual mode, but there is no position row, margin gauge, call banner, deposit sheet or hedge view on any screen.

## What the prompt asks for

- A `Money desk` → `Futures` position row with crop, direction, contracts, entry, current price, unrealized P&L and a margin mini-gauge.
- A pinned `Needs attention` margin-call banner with the exact shortfall, the cure deadline and at least two legal next actions.
- A position detail with `Position`, `Margin`, `Settlement` and `Hedge view` tabs, a convergence clock and nightly carry line.
- Deposit margin (with `Cure fully`), sell/close, roll and settlement-history actions, each previewed.
- A hedge comparison that puts cash crop value beside the futures position so the offset is understandable.
- Losses beyond margin shown as `Owed to broker`, in the payable wall and NAV, never silently dropped.
- A liquidation receipt with price used, realized loss, remaining payable and a recovery path.
- Standing, covenant and lien warnings in the same panel with separate next actions.
- An AI cockpit `Risk monitor` that replays each mark, call and cure.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position row with mark, P&L, margin gauge | no | no | no | Raw observation `marketPositions.futures` is unrendered; no Money desk in `GameScreen` |
| Margin-call banner + shortfall/deadline | no | partial | no | `MARGIN_CALL` is a tool code shown via `explainCode`; margin-related alerts appear in `AlertList` with an enabling tool but no shortfall or deadline panel |
| Deposit / close / roll | no | partial | no | `buy_futures`, `deposit_futures_margin`, `roll_futures` are generic Manual tools; `ActionDialog` inputs are schema-derived only |
| Settlement history | no | partial | no | `get_futures_positions` inbox text; local `JournalPanel` has no per-day P&L table |
| Hedge view vs cash crop | no | no | no | No projection joining futures position and crop lot value |
| Payable beyond margin in obligations/NAV | no | no | no | `TurnContext.finance` has only cash/debt/operating line/NAV |
| Liquidation receipt/recovery | no | partial | no | Tool error text only; no receipt card or next-step list |
| AI risk monitor / replay | no | no | partial | `AIScreen` logs and `RunDetail` transcript list tool names |

## Gaps

- `GameScreen` has no futures section, no gauge and no pinned call banner; `buildFarmView` (`view-model.ts`) ignores positions entirely.
- `ActionDialog` cannot show margin balance versus maintenance floor, the cure deadline or a `+/- price` scenario table before the player confirms.
- `TurnContext` (`protocol.ts:647`) has no position, margin or payable projection; the margin data is present in the observation's `marketPositions.futures` but never typed through `buildTurnContext` (`observation.ts:63`).
- `JournalPanel` has no settlement or call timeline, and its alerts tab drops severity and enabling-tool fields.
- There is no hedge comparison surface; inventory and futures live on separate screens with no shared view.

## Proposed UX

- **Money desk → Futures card**: one row per position with `Short Corn 2 · entry $4.40 · now $4.52 · +$600`, a margin bar (balance, floor tick, cushion) and a status pill `healthy / watch / call / cured / liquidated`.
- **Call banner** pinned above the chore groups when a call is open: `Margin call: $350 by day 18`, buttons `Deposit margin`, `Sell position`, `View cash`. It collapses to `Remind me later` only after an explicit choice.
- **Position detail dialog** with tabs. `Margin` shows balance, floor, cushion and nightly mark; `Settlement` a per-day table (price, P&L delta, margin balance, floor, status); `Hedge view` a two-column comparison of the linked crop lot value versus the futures P&L with a net line.
- **Deposit sheet**: amount input with `Cure fully`, cash after deposit, warning that margin is not a fee but can be lost, and a confirm that states the new cushion.
- **Liquidation receipt** in the journal: price used, realized loss, `Owed to broker` amount, and a `What to do next` list.
- **Primary flow**: (1) gauge turns amber overnight; (2) open the row and read the plain sentence; (3) next night the banner appears; (4) preview a deposit or a partial close; (5) confirm; (6) the gauge refills and the banner becomes `Cured - $350 deposited`; (7) the hedge tab explains why the farm is still protected.

## Data and server needs

- Add a `futuresPositions` projection to `TurnContext`: id, crop, side, contracts/quantity, entry, mark, unrealized, margin balance, maintenance floor, call shortfall, cure deadline day/year, status, payable cents and `enablingTool`.
- Expose per-day settlement lines (mark, P&L delta, margin after, floor) through the session or a read-only route so the table is not client arithmetic.
- Surface margin-call and cure-deadline objects in `deadlines` with `enablingTool`, and include the call entry in `SessionDetail.inbox`.
- Include payable-beyond-margin in the `FinanceView` and the obligations projection so NAV and the payable wall agree.
- Keep seeds and liquidation draw inputs redacted (`redactSeeds` already strips seed-like keys).

## Accessibility

- Margin state uses a word (`Below floor`, `Cushion $X`), a shape and colour; the gauge has an `aria-label` with the exact numbers.
- The call deadline is game-day based, never a live countdown; students can pause and plan.
- Keyboard path banner → deposit sheet → confirm; focus returns to the banner. Tables use real headers.
- Losses always carry a sign and separator (`-$600`), and all amounts use `money()`.
- `prefers-reduced-motion` removes the gauge fill animation while the new value is announced.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain maintenance margin and why a position can lose more than the margin deposited.
- [ ] A margin call always shows the shortfall, the deadline and at least two legal next actions.
- [ ] Losses past margin appear in the payable wall and NAV.
- [ ] A missed call produces a liquidation receipt with a recovery path.
- [ ] The hedge view makes the cash-crop/futures offset understandable.
- [ ] The AI cockpit can replay each mark, call and cure without changing the farm.

## Core dependencies (out of scope)

- Margin rates, maintenance floor and standing uplift are engine-owned; the UI only displays and previews them.
- The nightly mark must expose per-position P&L, margin balance and floor as structured data.
- Margin-call and cure-deadline notices must reach the Inbox and Deadline wall.
- The payable treatment of losses beyond margin must be readable in the obligations view.
- Liquidation outcome and recovery path must be exposed before the UI can promise a fair warning.
