# Futures curve - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/10-futures-curve-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine quotes a real per-crop term structure and the Market desk names contango or backwardation in words with an implied-carry table and a store-or-sell verdict. `roll_futures` now exists in the engine, but no guided surface exposes it: the curve board is still a bare crop-by-horizon matrix with no expiry identity, selection, compare or roll preview, and the order form still asks for a raw delivery day.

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
| Read a curve board with spot and deferred prices | yes | partial | no | `FuturesCurveBoard` renders crop, spot and one column per horizon (`market-depth.tsx:1763-1845`), fed by `FuturesCurveView` (`protocol.ts:3298-3307`, `observation.ts:4390-4434`). |
| One row per expiry with a date and days out | no | no | no | The columns are the fixed `+30d`, `+60d`, `+90d`, `+180d` horizons (`observation.ts:4383`, `:4405`); `deliveryDay` is projected but never rendered (`market-depth.tsx:1752-1760`, `:1800-1820`). |
| Contango/backwardation in words | partial | partial | no | `curveShape` returns a word and a sentence (`market-teach.ts:252-296`), shown in the store-or-sell card (`market-desk.tsx:532-545`) but not on the curve board. |
| Carry table net of storage and fees | partial | partial | no | `impliedCarry` computes cents, percent and annualized carry per horizon (`market-teach.ts:298-324`); the card lists excluded costs (`market-teach.ts:83-84`, `market-desk.tsx:568-597`). No storage, fee or break-even calculation exists. |
| Compare two expiries with a bounded quantity | no | no | no | Only the read-only horizon table and carry table exist; no expiry pickers, quantity or break-even days (`market-desk.tsx:522-601`). |
| Expiry picker in the order and roll forms | no | no | no | `buy_futures` takes a numeric `deliveryDay` 1-365 (`markets.ts:1141-1149`, `:1233-1245`); `roll_futures` takes a raw `positionId` and `deliveryDay` (`advanced-systems.ts:1607-1610`). |
| Expiry identity on positions and orders | partial | partial | no | The futures card prints the raw position id and `Expires day N` (`market-depth.tsx:1565-1601`); no contract month, year or days remaining, and the order form's summary calls the expiry "Delivery" (`action-summary.ts:163-172`). |
| Roll a position | partial | partial | partial | `roll_futures` now closes the near leg and opens the deferred leg atomically (`advanced-systems.ts:1600-1755`), but it is absent from the guided catalog (`action-catalog.ts:856-898`) and only reachable as a generic specialist tool. |
| Two-leg roll receipt with expiry names | no | no | no | The roll result carries both prices, margin, fee and spread (`advanced-systems.ts:1735-1754`), but the shared receipt labels them generically; `newPositionId` is filtered out (`settlement-preview.ts:41-53`). |
| No-curve honest state | partial | partial | no | The board says `No futures quotes published.` (`market-depth.tsx:1772`), not the spot-only explainer; the carry card can say `No deferred quotes to imply carry from.` (`market-desk.tsx:547-551`). |
| Expiry deadline with roll or close | partial | partial | no | A `futures_expiry` deadline with a `close_position` enabling tool is published (`observe-alerts.ts:683-691`) and the journal renders kind and days (`journal-panel.tsx:801-895`); no roll action, no staged warning. |
| Warnings at 30, 14 and 7 days | no | no | no | The single deadline lands on the expiry day itself; no 30/14/7-day ladder exists in the desk or journal. |
| Convergence countdown | no | no | no | `FUTURES_CONVERGENCE_DAYS` is retained only as a compatibility constant (`markets.ts:142-153`); no component computes days to convergence. |
| Same seed, same curve | yes | yes | yes | The quote is a pure function of persisted market state (`markets.ts:682-735`, `observation.ts:4390-4434`). |

## Gaps

- The curve board has no expiry identity: no delivery date, days out, fee band, open-interest proxy, change column or selectable rows (`market-depth.tsx:1763-1845`).
- `FuturesCurveView.deliveryDay` is projected by the server (`protocol.ts:3301-3305`) and discarded by the table, so the field that would prevent contract confusion is invisible.
- Contango/backwardation live only inside the store-or-sell card; the curve board itself is shape-blind and its caption admits carry and seasonality are not recomputed (`market-depth.tsx:1826-1829`).
- No chart exists for the curve; the only sparkline is the recent-close trend (`market-desk.tsx:306`, `:433`), so shape must be inferred from four numbers.
- No expiry picker anywhere: `buy_futures` is a raw day number (`markets.ts:1233-1245`) and `roll_futures` is a raw day number too (`advanced-systems.ts:1607-1610`); no list of quoted expiries with price and days out.
- The guided `get_futures_curve` form offers a single `deliveryDays` number (`action-fields.ts:1043-1046`) while the tool expects an array (`quotes.ts:174-187`), so a typed value is silently ignored and the default horizons return.
- `cropId` is listed as optional for that action (`action-fields.ts:474`) but the tool rejects an empty crop with `VALIDATION_ERROR` (`quotes.ts:156-159`).
- `roll_futures` is not in the guided action catalog or the decision-trace domain table (`action-catalog.ts:856-898`, `decision-trace.ts:7-90`), so it reads as a generic "Roll futures" form and lands in the `other` trace group.
- No compare tool: the carry table is arithmetic on spot, not a net of storage, fees and break-even days (`market-teach.ts:298-324`).
- No position card shows the contract's expiry as a name (`Corn DEC`) or its year, only `day N` (`market-depth.tsx:1598-1601`).
- No roll button beside `Close`, and the margin-call alert gives advice but no cure action even though `deposit_futures_margin` exists (`market-depth.tsx:1533-1558`, `action-catalog.ts:893-898`).
- The empty state is a dead end, not the spot-only explainer.
- Expiry warnings are a single deadline on the expiry day with no roll path; the 30/14/7 progression and the "roll or close instead" dialog do not exist.
- The AI trace names the tool and error only, never the expiry compared or chosen (`decision-trace.ts:92-108`).

## Proposed UX

- **Curve card** in the Futures desk: a compact header (`Corn · spot $4.82 · contango`) and one row per quoted expiry: `DEC · Dec 15 · 46 days · $4.94 · +$0.12 · fee $12`. Rows are buttons; the selected row expands in place rather than opening a new panel.
- **Shape line:** always a word plus a sentence - `Contango: the later contract costs more, so the market pays you to wait` - under the header, matching `curveShape` (`market-teach.ts:252-296`).
- **Carry calculator** in the expanded row: `Deferred is $0.22 higher. Storage and fees over 90 days cost $0.15. Net carry +$0.07/bu before price risk.` A quantity stepper and a break-even-days line update live.
- **Compare mode:** two expiry pickers defaulted to the nearest and the next quoted one, with the delta, annualized carry and a plain verdict (`Waiting pays after costs` / `Waiting does not pay`).
- **Order entry:** `Hedge with this expiry` on the row prefills `buy_futures` with that `deliveryDay`; the dialog title reads `Corn DEC futures` and the review repeats it with margin, fees and days to expiry.
- **Roll action** on a position card: from-expiry fixed, to-expiry picker of quoted deferred days, quantity with `All`, and a preview of close leg, open leg, fees per leg and net cost or credit - surfaced from the existing `roll_futures`.
- **Roll receipt:** both legs named by expiry, the exit and entry price, fee per leg, net cost or credit, and `Do another`.
- **Position card:** `Corn DEC · expires Dec 15 (46 days)` with a `Roll` button beside `Close`, and a margin-call row with `Add margin`.
- **Expiry warning strip** at 30/14/7 days: `Expires in 7 days - roll to MAR or close`.
- **No-curve state:** `No deferred contracts are quoted yet. All futures price at today's spot.` and no chart.
- **Primary flow:** open the curve → read shape and carry → compare two expiries → pick one → order with the expiry in the title → see the position card with the same expiry → roll before expiry → read the two-leg receipt.

## Data and server needs

- Expiry names and dates per curve point in `FuturesCurveView` (`protocol.ts:3298-3307`); `deliveryDay` exists but there is no contract month label or expiry-year index.
- Fee bands per expiry from the exchange-fee path (`markets.ts:165-181`, posted at `markets.ts:1259-1270`).
- An open-interest proxy or an explicit `not published` field.
- A roll preview/result projection that keeps `newPositionId` and both expiry names so the receipt can name each leg (`advanced-systems.ts:1735-1754`).
- A convergence estimate with its assumption from the engine, not a client guess.
- Expiry warning rows in the deadlines projection at 30/14/7 days (today only the expiry day is pushed, `observe-alerts.ts:683-691`).
- The quoted price for the chosen `deliveryDay` inside the order form, so the picker row and the form show the same number.

## Accessibility

- The curve table is the primary view, with row headers, a caption and keyboard row selection (arrow keys, Enter to expand).
- Contango/backwardation is a word in every row and in the header, never only the chart's shape or a color.
- Dates pair the season day with a calendar-like label (`Dec 15 · day 349`).
- The chart, if added, has a text summary and a data-table toggle.
- Reduced motion disables chart morphing and row-expansion tweens (`global.css:216-259`).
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
- **Trust risk - a typed `deliveryDays` that changes nothing** - prevention: the field is a list of quoted expiries or removed (`action-fields.ts:1043-1046`); recovery: the returned rows name the horizons they used.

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

- Expiry-specific pricing and any term-structure or carry model; if every contract prices at spot, no UI can create a curve (`markets.ts:682-735`).
- Convergence and carry constants from the catalog (`markets.ts:142-153`).
- Expiry-aware fee bands that post to cash.
- Whether positions store an expiry that settlement can distinguish (`markets.ts:90-125`, `market-system.ts:1988-2090`).
