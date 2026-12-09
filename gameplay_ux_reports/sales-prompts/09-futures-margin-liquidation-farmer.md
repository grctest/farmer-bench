# Futures margin and liquidation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/09-futures-margin-liquidation-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - futures can be opened, closed and margined through generic tool forms and a margin call can surface as a deadline, but there is no position card, margin gauge, call dialog, liquidation receipt or futures statement, so the player cannot see the risk they are carrying.

## What the prompt asks for

- A futures position made understandable: hedged lot, contract size, entry, current mark and P&L.
- Margin as a living number: posted margin, maintenance line, equity, and how far the market can move before a call.
- A margin call as a timed decision: deposit, close part, close all, or let it liquidate.
- The lesson that a losing hedge is still a hedge: physical gain versus futures loss, net matters.
- Honest cash and margin: every debit and credit on a statement.
- Forced liquidation as a consequence the player saw coming.
- A Futures desk, position card, HUD margin gauge, Deadline item, order/deposit forms and a statement.
- An open-position preview with margin, fees, call price and worst case; a call dialog; a liquidation receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Open a futures position | no | partial | partial | `buy_futures` as a specialist form in `ToolIndexDialog`/`SchemaForm`/transcript (`tools/registry/markets.ts`). |
| Position card with mark and P&L | no | no | no | `HoldingsCard` shows machines, workers, buildings and inventory; no positions (`components/play/holdings-card.tsx`). |
| Margin gauge and call price | no | no | no | `Hud` shows cash/debt/NAV only (`components/game/farm-summary.tsx#Hud`). |
| Margin call as a deadline | partial | partial | no | `DeadlineList` renders engine deadlines (`components/play/evidence-lists.tsx#DeadlineList`); whether margin calls are emitted is engine-owned. |
| Deposit margin | no | partial | partial | `deposit_futures_margin` generic form. |
| Close part/all | no | partial | partial | `close_position` generic form. |
| Futures statement | no | no | no | No ledger view in the play screens; `RecordsDialog` shows entity ids. |
| Liquidation receipt | no | no | no | No receipt model; only tool envelope text. |
| Hedge link to a physical lot | no | no | no | No link between positions and inventory lots. |

## Gaps

- `MarketState.positions` (with `markCents`, `unrealizedCents`, `marginCents`, `marginCallDeadlineDay`) is in the observation but no component reads it; `TurnContext` does not project it separately either.
- The forms use engine field names (`quantityBu`, `expiryDay`, `priceCents`) with no contract summary, notional, margin requirement or call price.
- There is no gauge or colour-plus-word margin read; the deadline list only shows kind, days and amount.
- The nightly mark and P&L never reach the journal: the guided journal records only player-submitted calls.
- Liquidation is invisible as a cause: a receipt with closed quantity, exit price, realized P&L, margin returned and any amount owed does not exist.
- No statement means the player cannot reconcile a margin debit with cash.
- The hedge link (physical lot plus futures position, combined net) does not exist.

## Proposed UX

- **Futures desk** tab in `MarketDeskDialog`: open positions, working orders and `New position`, with a one-line risk summary at the top ("2 positions · margin 62% used · next call in 4 days").
- **Position card**: commodity, side, quantity, expiry, entry, mark, unrealized P&L as sign + word ("loss $1,240"), margin posted, maintenance line, a gauge with "62% used" text, estimated call price and actions `Add margin`, `Close`, `Roll`, `Linked lot`, `Alert`.
- **Open-position dialog**: contract summary, initial margin, maintenance line, fees, cash after, "how much can the market move against me before a call" in dollars and percent, and a worst-case warning.
- **Margin call dialog**: amount required, deadline with a countdown, current equity, choices `Deposit`, `Close part`, `Close all`, and the default if nothing is done.
- **Liquidation receipt**: closed quantity, exit price, realized P&L, margin returned, amount still owed, cash/NAV effect, plus a plain explanation.
- **Statement** tab: ledger table with date, description, debit, credit, balance and a link to the run time.
- **Hedge link** panel: physical lot, futures position and combined net.

Primary flow: notice the position chip → open position → read mark and margin → choose deposit/close/watch → preview cash after → confirm → nightly P&L line in journal → call card if crossed → receipt if liquidated.

## Data and server needs

- Project `state.market.positions` into `TurnContext` with entry, mark, unrealized, margin, maintenance rate, call price, deadline, expiry and linked lot if present.
- Add a HUD margin summary (`marginUsedPct`, `nextCallDay`, `equityCents`).
- Extend `PreviewResult` for futures actions with `notionalCents`, `initialMarginCents`, `feesCents`, `cashAfterCents`, `callPriceCents` and `worstCaseCents`.
- Emit nightly mark/P&L lines into the session Inbox or journal (`sessions/manager.ts` evening pass) so changes are attributable.
- Project the futures ledger slice into a statement route or `TurnContext`, with redaction intact.
- Add a liquidation receipt payload to the tool result contract.

## Accessibility

- Margin is shown in dollars and as a percent with words ("62% used"), never a bare gauge.
- Call alerts are text and a deadline date, not only a pulsing red banner.
- P&L direction pairs colour with a sign and the word "gain"/"loss".
- The statement is a real table: keyboard navigable, sortable, with row descriptions.
- Reduced motion stops gauge animation and number roll-ups.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Opening a position previews margin, fees, call price and worst case.
- [ ] A margin call shows the amount, the deadline and the consequence of inaction.
- [ ] The nightly mark and P&L appear in the journal and on the statement.
- [ ] Liquidation produces an inspectable receipt and a balanced cash/NAV story.
- [ ] The hedge link shows the physical lot and the combined net position.
- [ ] The same seed produces the same marks and call timing.

## Core dependencies (out of scope)

- The margin rates, mark-to-market posting and liquidation enforcement that keep cash balanced (`engine/markets.ts`, `engine/market-system.ts`).
- Whether a forced sale can leave cash or margin unbalanced; the UI must never paper over it.
- Contract specs, expiries and fees from the catalog.
- Delivery and physical-settlement rules, if futures ever go to delivery.
