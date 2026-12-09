# Futures curve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/10-futures-curve-farmer.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - the engine prices a deferred contract off the expiry with carry and a seasonal adjustment, but the dashboard has no curve board, expiry comparison, carry calculator, roll action or convergence countdown; expiry exists only as a number typed into a generic form.

## What the prompt asks for

- The futures curve as a first-class object: one row per expiry with near and deferred prices side by side.
- Contango and backwardation taught in plain words: "the later contract costs more" versus "the later contract pays more".
- The curve turned into a decision: hedge near, lock deferred, or roll.
- Cost of carry shown honestly: storage, fees and time can eat the gap.
- Expiry identity visible on every position and order so contracts are never confused.
- If a real curve does not exist, say so instead of showing a fake term structure.
- A Curve card, a near-vs-deferred chip, a roll action, an expiry picker, a curve board and chart, a carry calculator, an order ticket with the expiry in its title, and a position card with days left.
- Expiry warnings at 30, 14 and 7 days with roll or close actions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Curve board by expiry | no | no | no | No component reads futures expiries; `MarketState.positions` is not projected to the UI. |
| Curve chart with contango/backwardation words | no | no | no | `components/ui/chart.tsx` exists but is unused in game screens. |
| Compare expiries and carry | no | no | no | No carry calculator; the engine constant `FUTURES_CARRY_BPS_PER_DAY` is never shown. |
| Open with an expiry | no | partial | partial | `buy_futures` generic form with an `expiryDay`-style field (`tools/registry/markets.ts`). |
| Roll a position | no | no | no | No roll tool or action; close plus open must be done manually. |
| Expiry identity on positions and orders | no | no | no | No position card exists. |
| Expiry warnings (30/14/7 days) | no | no | no | `DeadlineList` shows engine deadlines only; no expiry projection. |
| Empty state "no deferred contracts" | no | no | no | Nothing displays term structure at all. |

## Gaps

- No expiry-aware position view exists; the player cannot see which contract they hold or how many days remain.
- The order form does not put the expiry in the title, summary or confirmation, so a wrong contract is easy to submit.
- There is no term-structure readout per commodity (near, deferred, gap to spot, carry per day), even though the engine has the pricing model.
- The carry calculator (deferred premium minus storage and fees over the holding period) has no surface.
- Rolling is two separate opaque forms with no net cost preview and no two-leg receipt.
- Expiry warnings never appear in the Deadline tab.
- The "no term structure: all contracts quote at spot" honest state cannot be shown because the curve does not exist as a view.

## Proposed UX

- **Futures desk → Curve** tab in `MarketDeskDialog`: a table (expiry name, date, days out, price, change, fee band) as the primary view, with a supplementary chart and a text summary. Contango/backwardation labelled in words above the table.
- **Compare expiries**: select two rows and a quantity → carry calculator ("Deferred is $0.22 higher. Storage and fees over 90 days cost $0.15. Net carry: +$0.07/bu, before price risk.").
- **Order ticket**: the expiry is part of the title ("Corn DEC futures") and repeated in summary, preview and confirmation.
- **Position card**: expiry, days left, entry, mark for that expiry, P&L, margin and `Roll` / `Close` actions.
- **Roll dialog**: from expiry, to expiry, quantity; previews both legs (close near, open deferred) and the net cost or credit; a two-leg receipt after.
- **Expiry warnings** in the Deadline tab at 30, 14 and 7 days with `Roll` / `Close` actions, and a note "expires in 2 days" if rolling too late.
- **Empty state**: "No deferred contracts are quoted yet. All futures price at today's spot."

Primary flow: notice near-versus-deferred chip → open curve → read table and carry → select expiry → order ticket with expiry in the title → preview margin, fees and days to convergence → confirm → position card with days left → roll before expiry with a two-leg preview.

## Data and server needs

- Project a `FuturesCurveView` into `TurnContext`: per commodity, a list of expiries with price cents, days out, fee band and a carry estimate; plus the spot price and the contango/backwardation sign.
- Project open positions with `expiryDay`, `expiryYearIndex`, `daysLeft`, mark, P&L, margin and a linked lot.
- Add a `roll_position` tool or server-composed two-leg order if the engine supports it; otherwise the roll dialog composes `close_position` + `buy_futures` with one confirmation and reports the net.
- Extend `PreviewResult` with both legs and the net cost/credit.
- Add expiry deadlines to the deadline projection (engine or server-side derivation).
- Keep expiry pricing and convergence constants server-side; the client displays the curve, never invents prices.

## Accessibility

- The curve table is the primary view; the chart is supplementary with a text summary.
- Up/down and contango/backwardation are written words plus colour.
- Dates are shown as both season day and calendar-like label.
- Keyboard: table row → detail → order → confirm.
- Reduced motion disables chart morphing.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every futures order and position shows its expiry.
- [ ] The curve board either shows a real term structure or states clearly that none exists.
- [ ] Carry is shown net of storage and fees with its assumptions.
- [ ] Rolling previews both legs and the net cost or credit.
- [ ] The same seed produces the same curve and convergence.

## Core dependencies (out of scope)

- Expiry-specific pricing and any term-structure or carry model; if every contract prices at spot, no UI can create a curve.
- Convergence and carry constants from the catalog (`FUTURES_CARRY_BPS_PER_DAY`).
- Expiry-aware fee bands that post to cash.
- Whether positions store an expiry that settlement can distinguish.
