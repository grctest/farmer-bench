# Futures curve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/10-futures-curve-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already quotes a real per-crop term structure (`get_futures_curve`, and a curve in the Market desk), and the dashboard names contango or backwardation in words with an implied-carry table and a store-or-sell verdict, but the board is a bare crop-by-horizon matrix with no expiry identity, no selection, no compare or roll flow, and the order form still asks for a raw delivery day.

## What the prompt asks for

- The futures curve as a first-class object: one row per expiry with near and deferred prices side by side.
- Contango and backwardation taught in plain words ("the later contract costs more" versus "pays more").
- The curve as a decision: hedge near, lock deferred, or roll an existing position.
- Carry shown honestly, net of storage, fees and time, with assumptions stated.
- Expiry identity visible on every position and order, so two contracts are never confused.
- If a real curve does not exist, say so instead of drawing a fake term structure.
- An expiry picker where each row reads `Corn DEC - Dec 15 - 46 days - $4.94 - fee $12`, never a typed contract id, with thin markets listed, disabled and explained.
- A compare tool: two expiries, a bounded quantity, carry and break-even days updating live.
- A roll flow with from-expiry fixed, to-expiry picked, quantity bounded with an `All` chip, and a two-leg cost preview.
- A curve board table (expiry, date, days out, price, change, open-interest proxy, fee band) with selectable rows, plus a supplementary chart with spot marked and shape labelled in words.
- Expiry warnings at 30, 14 and 7 days, with roll or close actions; convergence shown as an estimate with its assumption.
- A roll receipt with both legs, fees per leg and the net cost or credit, plus `Do another`.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read a curve board with spot and deferred prices | yes | partial | no | `FuturesCurveBoard` renders crop, spot and one column per horizon (`market-depth.tsx:1446-1525`), fed by `FuturesCurveView` (`protocol.ts:2790-2797`, `observation.ts:3494-3530`). |
| One row per expiry with a date and days out | no | no | no | The table's columns are `+30d`, `+60d`, `+90d`, `+180d` (`observation.ts:3487`); `deliveryDay` is projected but never rendered (`market-depth.tsx:1476-1513`). |
| Contango/backwardation in words | partial | partial | no | `curveShape` returns a word and a sentence (`market-teach.ts:255-294`), shown in the store-or-sell card (`market-desk.tsx:503-507`) but not on the curve board. |
| Carry table net of assumptions | partial | partial | no | `impliedCarry` computes cents, percent and annualized per horizon (`market-teach.ts:301-322`) and the card lists excluded costs (`:81-82`, `market-desk.tsx:547-566`); no storage, fee or break-even calculation exists. |
| Compare two expiries with quantity | no | no | no | Only the read-only horizon table exists; there is no expiry picker, quantity or break-even days (`market-desk.tsx:508-546`). |
| Expiry picker in the order form | no | no | no | `buy_futures` takes a numeric `deliveryDay` 1-365 (`markets.ts:1191-1200`); the generic form shows a bare number field with no quote or days out. |
| Expiry identity on positions and orders | partial | partial | no | The position card shows `Expires day N` (`market-depth.tsx:1290-1293`); the order form's title never names the contract and there is no expiry year in the label. |
| Roll a position | no | no | no | No futures roll tool exists in the markets registry; only `roll_forward_contract` for marketing contracts is mapped (`decision-trace.ts` domain table). |
| Two-leg roll receipt | no | no | no | No roll action, so no receipt. |
| No-curve honest state | partial | partial | no | The board says `No futures quotes published.` (`market-depth.tsx:1465-1466`), not the spot-only explainer the prompt asks for. |
| Expiry warnings at 30/14/7 days | no | no | no | No warning is generated in the desk or journal for a futures expiry. |
| Convergence countdown | no | no | no | No component computes days to convergence. |
| Same seed, same curve | yes | yes | yes | Quotes are pure functions of persisted market state (`observation.ts:3494-3530`, `quotes.ts:188-205`). |

## Gaps

- The curve board has no expiry identity: no delivery date, no days out, no fee band, no open-interest proxy, no change column and no selectable rows (`market-depth.tsx:1446-1525`).
- `FuturesCurveView.deliveryDay` is projected by the server (`protocol.ts:2790-2797`) and thrown away by the table, so the one field that would prevent contract confusion is invisible (`market-depth.tsx:1476-1513`).
- Contango/backwardation appear only inside the store-or-sell card; the curve board itself is shape-blind.
- No chart exists, so the shape of the curve must be inferred from four numbers.
- There is no expiry picker anywhere: `buy_futures` is a raw day number (`markets.ts:1191-1200`) and the UI offers no list of quoted expiries with price and days out.
- No roll tool exists, so the prompt's central decision (roll before expiry) cannot be performed at all; only close or hold is possible.
- No compare tool: carry per horizon is arithmetic on spot, not a net of storage, fees and break-even days (`market-teach.ts:301-322`).
- No position card shows the contract's expiry date as a name (`Corn DEC`), only `day N` (`market-depth.tsx:1290-1293`).
- The empty state is a dead end, not the spot-only explainer.
- No convergence estimate or assumption line.
- Expiry warnings and the 7-day "roll or close instead" dialog do not exist.
- The AI trace names the tool and error only, never the expiry compared or chosen (`decision-trace.ts:173-250`).

## Proposed UX

- **Curve card** in the Futures desk: a compact header (`Corn · spot $4.82 · contango`) and one row per quoted expiry: `DEC · Dec 15 · 46 days · $4.94 · +$0.12 · fee $12`. Rows are buttons; the selected row expands in place rather than opening a new panel.
- **Shape line:** always a word plus a sentence - `Contango: the later contract costs more, so the market pays you to wait` - under the header, matching `curveShape` (`market-teach.ts:255-294`).
- **Carry calculator** in the expanded row: `Deferred is $0.22 higher. Storage and fees over 90 days cost $0.15. Net carry +$0.07/bu before price risk.` A quantity stepper and a break-even-days line update live.
- **Compare mode:** two expiry pickers defaulted to the nearest and the next quoted one, with the delta, annualized carry and a plain verdict (`Waiting pays after costs` / `Waiting does not pay`).
- **Order entry:** `Hedge with this expiry` on the row prefills `buy_futures` with that `deliveryDay`; the dialog title reads `Corn DEC futures` and the review repeats it.
- **Roll action** on a position: from-expiry fixed, to-expiry picker of quoted deferred days, quantity with `All`, and a preview of close leg, open leg, fees per leg and net cost or credit.
- **Position card:** `Corn DEC · expires Dec 15 (46 days)` with a `Roll` button beside `Close`.
- **Expiry warning strip** at 30/14/7 days: `Expires in 7 days - roll to MAR or close`.
- **No-curve state:** `No deferred contracts are quoted yet. All futures price at today's spot.` and no chart.
- **Primary flow:** open the curve → read shape and carry → compare two expiries → pick one → order with the expiry in the title → see the position card with the same expiry → roll before expiry → read the two-leg receipt.

## Data and server needs

- Expiry names and dates per curve point in `FuturesCurveView` (`protocol.ts:2790-2797`); `deliveryDay` exists but there is no contract month label or expiry-year index.
- Fee bands per expiry from the exchange-fee path (`markets.ts:1189-1190`, `postExchangeFee`).
- An open-interest proxy or an explicit `not published` field.
- A roll tool (close near plus open deferred in one atomic action) and its two-leg result, or two linked confirmations with a combined receipt.
- A convergence estimate with its assumption from the engine, not a client guess.
- Expiry warning rows in the deadlines projection, with the enabling roll or close tool.
- The quoted price for the chosen `deliveryDay` inside the order form, so the picker row and the form show the same number.

## Accessibility

- The curve table is the primary view, with row headers, a caption and keyboard row selection (arrow keys, Enter to expand).
- Contango/backwardation is a word in every row and in the header, never only the chart's shape or a color.
- Dates pair the season day with a calendar-like label (`Dec 15 · day 349`).
- The chart, if added, has a text summary and a data-table toggle.
- Reduced motion disables chart morphing and row expansion tweens (`global.css:216-259`).
- At 360 px each expiry becomes one labelled card with no horizontal overflow; steppers keep 44 px targets; axe must be clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student has opened a futures position and understands an expiry month.
- **Likely misconception:** the deferred contract is simply the near price later. The board must show each expiry's own price and say contango or backwardation in words.
- **First success:** read two expiries side by side, run the carry calculator, and roll a tiny position with both legs on the receipt.
- **Teaching order:** read the curve, compare expiries, choose an expiry, roll before expiry, then read convergence.
- **Safe practice:** compare and carry are read-only; the roll previews both legs and the net before commitment.

## Usability risks

- **Trading the wrong expiry** - prevention: the expiry is in the title, the summary, the preview and the confirmation; recovery: the receipt names both contracts.
- **Reading a term structure that does not exist** - prevention: when all expiries quote at spot, the board says so; recovery: no chart, only the spot state with an explainer.
- **Rolling too late** - prevention: warnings at 30, 14 and 7 days; recovery: the roll dialog offers close instead when two days remain.
- **Trust risk - a missing deferred quote read as the same price** - prevention: an unquoted expiry says `not quoted yet` and the board states whether a term structure exists; recovery: the spot-only explainer with no chart drawn.

## Emotional experience and pacing

- **Before:** curiosity about the shape of the market.
- **During:** comparison - near versus deferred, with carry net of storage.
- **After:** clarity about whether waiting pays after costs.
- **Peak and ending:** the carry verdict is the peak; the two-leg roll receipt is the ending.

## Juice and feedback moments

- **Curve board loads** (level 1): expiry rows build in with prices and the contango/backwardation word; reduced motion: all rows at once; sound: none.
- **Carry calculator** (level 1): the net carry line appears with its assumptions and break-even days; reduced motion: same; sound: none.
- **Roll executed** (level 2): the two legs post on the receipt with fees per leg and the net cost or credit; reduced motion: static receipt; sound: none.

## Open questions

- Do students grasp contango faster from the words, the chart, or the carry example?
- If every contract prices at spot, does the spot-only explainer still teach anything?
- Should rolling be automated by default once carry is positive?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every futures order and position shows its expiry.
- [ ] The curve board either shows a real term structure or states clearly that none exists.
- [ ] Carry is shown net of storage and fees with its assumptions.
- [ ] Rolling previews both legs and the net cost or credit.
- [ ] The same seed produces the same curve and the same convergence.
- [ ] No raw tool name, JSON or contract id appears on the curve board or order dialog; each expiry reads by commodity, month and date.
- [ ] The expiry is repeated in the order title, summary and review, and margin, fees and days to convergence appear together before commitment.
- [ ] Contract quantity is bounded and whole-number, and a thin or unquoted expiry is disabled with its reason or labelled "not quoted yet".
- [ ] A roll ends in an in-dialog receipt with both legs and the net cost or credit.
- [ ] At 360 px the curve table has no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Expiry-specific pricing and any term-structure or carry model; if every contract prices at spot, no UI can create a curve (`observation.ts:3494-3530`).
- Convergence and carry constants from the catalog.
- Expiry-aware fee bands that post to cash.
- Whether positions store an expiry that settlement can distinguish (`markets.ts:1201-1212`).
