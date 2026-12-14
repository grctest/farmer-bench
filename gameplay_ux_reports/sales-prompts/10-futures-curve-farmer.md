# Futures curve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/10-futures-curve-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine quotes a real term structure per crop and the Market desk already renders a curve table, a plain-language contango/backwardation explanation, implied carry and a store-or-sell read, but there is no expiry identity on orders or positions, no net-of-storage carry calculator, no comparison or roll flow, and no expiry warnings.

## What the prompt asks for

- The curve as a first-class object: one row per expiry with near and deferred prices side by side.
- Contango and backwardation in plain language: "the later contract costs more" versus "the later contract pays more".
- The curve as a decision: hedge near, lock deferred, or roll a position.
- Honest cost of carry: storage, fees and time can eat the apparent gap.
- Expiry identity visible on every position and order, so two contracts are never confused.
- If no real curve exists, say so instead of inventing a term structure.
- Guided Farm: a Curve card in the Futures desk, a near-vs-deferred suggestion chip and a roll action on the position card.
- Manual: the expiry picker in the order form, the contract list in market observations and Records → Markets → Futures curve.
- AI cockpit: a decision card comparing expiries, choosing one, and the carry outcome over the following days.
- A curve board and chart, a carry calculator, expiry in the order ticket title and summary, a position card with expiry and days left, and an honest empty state.
- Warnings at 30, 14 and 7 days, a roll receipt with two legs, and thin-market warnings.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Curve board with one row per expiry | partial | partial | partial | `FuturesCurveBoard` renders crop, spot and fixed +30/+60/+90/+180 columns (`market-depth.tsx:812-891`) from the projected curves (`observation.ts:793-838`); no expiry date, change, fee or open interest, and rows are not selectable. |
| Contango/backwardation in words | partial | partial | partial | `curveShape` names the shape and explains it (`market-teach.ts:158-197`), rendered in the Store or sell card (`market-desk.tsx:346-365`). |
| Cost of carry net of storage and fees | partial | partial | partial | `impliedCarry` computes gross carry, percent of spot and annualized percent (`market-teach.ts:204-225`); the disclaimer lists storage, basis, elevator fees, shrink and interest as not included (`market-teach.ts:75-76`). |
| Compare two expiries in a calculator | no | no | no | No compare UI; `get_futures_curve` accepts a `deliveryDays` list (`quotes.ts:175-196`) but there is no side-by-side carry form. |
| Choose an expiry in the order | no | partial | partial | `buy_futures` accepts `deliveryDay` (`markets.ts:1129-1143`) and stores `expiryDay`/`expiryYearIndex` (`:1203-1214`) through the generic form; the position card never shows it. |
| Roll a position | no | no | no | No futures roll tool exists; the player must close and reopen separately. `roll_forward_contract` is a marketing-contract tool (`decision-trace.ts:78`). |
| Expiry warnings at 30, 14 and 7 days | no | no | no | Futures positions are not in `state.scheduled`, so `scheduledDeadline` (`observe-alerts.ts:471-490`) never emits one. |
| Honest no-curve state | partial | partial | partial | Empty text "No futures quotes published" (`market-depth.tsx:831-832`); a flat curve is explained as "waiting earns no carry" (`market-teach.ts:171-177`). |
| Thin-market or non-tradeable expiry warning | no | no | no | No liquidity field is projected and `buy_futures` has no thin-market branch. |
| Same seed, same curve and convergence | yes | yes | yes | Quotes come from `futuresQuoteCents` over state and season (`observation.ts:816-825`). |

## Gaps

- The board's horizons are hard-coded to 30/60/90/180 (`observation.ts:794`) while the tool defaults to 30-270 (`quotes.ts:184`); the player sees four columns and cannot ask for another.
- Only eight crops are projected (`MAX_FUTURES_CURVE_CROPS`, `observation.ts:795`), with no indication that others exist.
- `deliveryDay` is projected per point (`protocol.ts:976-984`) but never printed; the board shows "+30d" with no date, so expiry identity is lost.
- No chart: the curve is a table and a sentence, with no shape to read at a glance.
- Carry is gross; the biggest real cost (storage) is a disclaimer rather than a number, so a positive carry can be read as profit.
- No compare or carry calculator; no way to select a row and see "deferred net after storage: +$0.07/bu over 90 days".
- Expiry is invisible on positions and orders: `PositionBook` omits `expiryDay` (`market-depth.tsx:670-713`), and the order form uses a bare day number.
- No roll action, so the "roll before expiry" loop has no verb; the plan queue cannot show a two-leg roll.
- No expiry warnings, and no thin-market warning even though the prompt asks for one.

## Proposed UX

- **Curve card** in the Futures desk (already present) becomes the entry point: one line per crop with spot, the nearest deferred quote, the shape word and a `Compare` button.
- **Curve board** dialog: a table with expiry name, date as season day plus a calendar-like label, days out, price, change versus spot, fee band and a selectable row. A chart toggle sits above the table, labelled contango or backwardation in words. The table is the primary view and the chart is supplementary.
- **Carry calculator** under a selected row: "Deferred is $0.22 higher. Storage and fees over 90 days cost $0.15. Net carry: +$0.07/bu before price risk." Each line has a source: engine quote, catalog storage, catalog fee. A one-line assumption note.
- **Order ticket**: the expiry is in the title ("Corn DEC futures · day 330"), repeated in the summary, preview and confirmation.
- **Position card**: expiry and days left beside the mark, plus `Roll` (disabled with a reason until the engine supports it) and `Convergence` ("closes toward spot in an estimated 64 days").
- **Expiry warnings**: a chip on the position card and a Deadline item at 30, 14 and 7 days with `Roll` or `Close`.
- **Honest states**: all expiries at spot → "No term structure: all contracts quote at spot today" with no chart; no deferred quotes → the spot-only explainer.
- Primary flow: read the shape → open the board → compare two expiries → run the carry calculator → choose an expiry → confirm with the expiry in the title → see it on the position card → roll or close before expiry.

## Data and server needs

- Extend `FuturesCurveView` (`protocol.ts:976-984`) with an expiry label/date, fee band, change versus spot and whether the contract is tradeable or thin; the engine already has `deliveryDay` and `futuresQuoteCents`.
- Raise the board horizons from the fixed `[30, 60, 90, 180]` list (`observation.ts:794`) or make them selectable, matching `get_futures_curve`'s accepted `deliveryDays`.
- Project storage cost per crop and fee bands so the carry calculator can net them; `FUTURES_CARRY_BPS_PER_DAY` and `FUTURES_CONVERGENCE_DAYS` are engine constants (`markets.ts:137`, `:145`).
- Add position expiry to the card (already in `FuturesPositionView`, `protocol.ts:690-691`) and a convergence estimate with its assumption.
- A roll action is engine work: an atomic two-leg close-near/open-deferred with one receipt; until then the UI shows close and open separately and never calls it a roll.
- Expiry warnings need a derived deadline from `expiryDay`/`expiryYearIndex`, since futures are not scheduled items.

## Accessibility

- The curve table is the primary view with real column headers; the chart is supplementary with a text summary.
- Up/down and contango/backwardation are written words plus colour, never shape or colour alone.
- Dates appear as both season day and a calendar-like label, and every price carries its unit.
- Keyboard path: table row → detail → order → confirm, with focus returned after each dialog.
- Reduced motion disables chart morphing and row build-in; all rows appear at once.

## Player mental model and learnability

- **Prerequisites:** the student has opened a futures position and understands that an expiry month is a different contract, not a later copy of the same one.
- **Likely misconception:** the deferred contract is just the near price later. The board shows each expiry's own price and labels contango or backwardation in words.
- **First success:** read two expiries side by side, run the carry calculator, and see the net after storage before choosing one.
- **Teaching order:** read the curve → compare expiries → choose an expiry → read convergence → roll before expiry. Rolling is taught only when the engine can do it.
- **Safe practice:** the compare and carry tools are read-only, and no order is placed until the ticket is confirmed with the expiry repeated.

## Usability risks

- **Trading the wrong expiry** - prevention: the expiry is in the title, summary, preview and confirmation; recovery: the receipt names both contract and expiry.
- **Reading a term structure that does not exist** - prevention: when all expiries quote at spot the board says so and draws no chart; recovery: the spot state with an explainer replaces the table.
- **Reading gross carry as profit** - prevention: carry is always shown beside the costs it omits and a net line when storage is known; recovery: the assumption note names what is missing.
- **Trust risk - convergence presented as a promise** - prevention: convergence is labelled an estimate with its assumption; recovery: the position card keeps the estimate and the actual mark history side by side.

## Emotional experience and pacing

- **Before:** curiosity about the shape of the market - why is the later contract worth more?
- **During:** comparison - near versus deferred with carry net of storage, calm and numeric.
- **After:** clarity about whether waiting pays after costs.
- **Peak and ending:** the carry calculator's verdict is the peak; the roll receipt with two legs is the ending. Remove the feeling that the deferred price is free money.

## Juice and feedback moments

- **Curve board loads** (level 1): expiry rows build with prices and the contango or backwardation label; reduced motion: all rows at once; sound: none.
- **Carry calculator** (level 1): the net carry line appears with its assumptions; reduced motion: same; sound: none.
- **Roll executed** (level 2): two legs post on the receipt with the net cost or credit; reduced motion: static receipt; sound: none.
- **AI cockpit expiry choice** (level 0-1): the model's compared expiries, chosen contract and subsequent carry appear as static rows tagged `AI`; no chart morph; sound: none.

## Open questions

- Do students grasp contango faster from the words, the chart, or the carry example?
- If every contract prices at spot, does the empty-curve explainer still teach anything?
- Should rolling be automated by default once the carry is positive, or always be a deliberate two-leg confirmation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every futures order and position shows its expiry.
- [ ] The curve board either shows a real term structure or states clearly that none exists.
- [ ] Carry is shown net of storage and fees with its assumptions, or labelled gross with the missing costs named.
- [ ] Rolling previews both legs and the net cost or credit, and is never called a roll before it is one.
- [ ] The same seed produces the same curve and the same convergence.

## Core dependencies (out of scope)

- Expiry-specific pricing and the term-structure/carry model; if every contract priced at spot, no UI could create a curve (`markets.ts:137-145`).
- Convergence and carry constants from the catalog.
- Expiry-aware fee bands that post to cash.
- Whether positions store an expiry that settlement can distinguish (they do, `markets.ts:1203-1214`).
- An atomic roll action and thin-market modelling, neither of which exists in the engine yet.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The board's horizons are hard-coded to 30/60/90/180 (`observation.ts:794`) while the tool defaults to 30-270 (`quotes.ts:184`); the player sees four columns and cannot ask for another.
  - Only eight crops are projected (`MAX_FUTURES_CURVE_CROPS`, `observation.ts:795`), with no indication that others exist.
  - `deliveryDay` is projected per point (`protocol.ts:976-984`) but never printed; the board shows "+30d" with no date, so expiry identity is lost.
  - No chart: the curve is a table and a sentence, with no shape to read at a glance.
  - Carry is gross; the biggest real cost (storage) is a disclaimer rather than a number, so a positive carry can be read as profit.
  - No compare or carry calculator; no way to select a row and see "deferred net after storage: +$0.07/bu over 90 days".
  - Expiry is invisible on positions and orders: `PositionBook` omits `expiryDay` (`market-depth.tsx:670-713`), and the order form uses a bare day number.
  - No roll action, so the "roll before expiry" loop has no verb; the plan queue cannot show a two-leg roll.
  - No expiry warnings, and no thin-market warning even though the prompt asks for one.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
