# Co-op and price-hedging farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/21-coop-hedging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the contract book, the negotiation room and the positions book are genuinely strong surfaces with honest bands, fee menus and margin-call detail, but co-op membership, capital calls, patronage settlement and failure write-down exist only as engine tools with a read-only finance tile, and no hedge ticket shows a worst case.

## What the prompt asks for

- One position ribbon: co-op equity and reputation, open contracts, option and futures positions, margin posted, and the next market calendar event.
- A co-op card with join, capital calls, patronage split, failure risk and leave, plus the NAV consequence.
- A contract book with forward, basis, HTA and minimum-price rows, delivery slot, fees, shortfall terms and Roll/Cancel/Inspect verbs.
- A hedge ticket: option chain with strike, premium, intrinsic and time value; futures margin and maintenance; a worst-case line and a "what this protects" sentence.
- A negotiation room with offer history, engine counter, rounds, expiry and the market band - never the hidden reservation.
- A collections tray for receivables, defaults, haircuts, appeals and restored standing.
- A settlement receipt marking every line settled or estimate.
- Warnings before harm: capital call, delivery window, margin call, expiry, shortfall and co-op failure.
- A clear teaching order and honest labels for basis, HTA, margin call, patronage and reservation price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position ribbon (patronage, contracts, options, futures, margin, reputation) | partial | partial | no | Six count/value chips only `market-desk.tsx:706-712`; position book `market-depth.tsx:1200` used at `market-desk.tsx:1010`; co-op equity in Finance `finance-desk.tsx:1201-1243`; standing in the buyer panel `market-desk.tsx:955-1000` |
| Co-op card with join / call / fail / leave | partial | yes | no | Read-only tile `finance-desk.tsx:1201-1243`; `join_coop`, `coop_capital_call`, `pay_coop_call`, `record_coop_failure`, `leave_coop` exist server-side `tools/registry/finance.ts:2120-2594`; only `deliver_to_coop` is in the catalog `action-catalog.ts:1181-1185` |
| Contract book rows with terms and verbs | yes | yes | partial | Rows `contract-book.tsx:113-251`; price and basis separated `contract-book.tsx:165-169`; HTA priced `171-177`; shortfall `179-187`; fee bands `237-247`; book shell `696` |
| Hedge ticket with chain, premium and worst case | partial | partial | no | Options list `market-depth.tsx:1331-1395` (premium total, break-even, mark, expiry); opening is a generic form `action-catalog.ts:852-895`; no chain table, intrinsic/time split or worst-case line |
| Futures margin, call and liquidation rule | yes | yes | partial | Margin-call block `market-depth.tsx:1217-1325`; cover gauges `1280-1320`; `deposit-futures-margin` `action-catalog.ts:889-895`; liquidation/recovery/discharge `settlement-desk.tsx:632-704` |
| Negotiation room with band, rounds, expiry, no reservation | yes | yes | no | Band bar `contract-book.tsx:304-369`; composer `426-516`; session card `519-658`; "reservation price is not shared" `contract-book.tsx:609`; hidden-fields note `677-681` |
| Receivables and collections | partial | yes | no | Receivables tab `contract-book.tsx:253-300`; Finance obligations `finance-desk.tsx:1544`; deadline rows `finance-plan.ts:969-1018` |
| Settlement receipt settled vs estimate | partial | partial | no | Receipt board `market-depth.tsx:548` used at `market-desk.tsx:1020`; contract `settlementCents` null while open `protocol.ts:1277`; market estimate `market-desk.tsx:234-250` |
| Reputation effect on the next quote | partial | partial | no | Counterparty standing panel `counterparty-panel.tsx:135-226`; buyer board `market-desk.tsx:955-1000`; no line on a contract quote showing the multiplier |
| Co-op failure, haircut and appeal path | no | partial | no | `record_coop_failure` is server-only `tools/registry/finance.ts:2486`; `appeal_contract_default` exists `action-catalog.ts:1169-1171`; no failure card or NAV haircut display |
| Delivery and grain sale | partial | yes | no | Grain sale wizard `grain-sale-wizard.tsx:37-285`; delivery queue `settlement-desk.tsx:394-490`; `deliver_to_coop` `action-catalog.ts:1181-1185` |
| Force majeure claim | no | no | no | Not in the frontend catalog; the prompt asks for evidence-based relief |
| AI market view with deltas and rejection codes | no | no | no | Raw log `AIScreen.tsx:790-806`; domain grouping only `decision-trace-panel.tsx:107-155` |
| Teaching of basis / HTA / margin call / patronage | yes | yes | n/a | Glossary covers basis `glossary.ts:404-408`, futures `411-415`, options `418-424`, margin call `429`, hedge `433-439`, HTA `441-445`, patronage `462`; the store-or-sell card teaches carry `market-desk.tsx:479-500` |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Native buttons and focus trap `action-dialog.tsx:137`; signs carry loss words `market-depth.tsx:1274-1282`; reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The co-op is a display, not a relationship: `finance-desk.tsx:1201-1243` shows patronage, retained equity, a capital call and its due day, but no verb. `pay_coop_call`, `join_coop` and `record_coop_failure` (`tools/registry/finance.ts:2120-2594`) never reach the player, so the co-op arc of the prompt cannot be played.
- A capital call is not on the payable wall: it appears as a finance tile and a calendar marker (`finance-desk.tsx:1643-1649`), but `obligationRows` (`finance-plan.ts:969-1018`) gets no co-op row with an enabling tool, so there is no due-date severity or inline Pay.
- No hedge ticket exists. `action-catalog.ts:850-895` offers Open futures, Open option, Settle option, Close futures and Deposit margin as separate generic forms; the option chain is never shown as a chain, and no screen states maximum loss, margin plus premium, or what the position protects against.
- `market-depth.tsx:1331-1395` shows premium, premium total, break-even, mark and expiry per option, but not a strike ladder, intrinsic vs time value, or the worst case. A student cannot compare two strikes without opening and closing forms.
- The margin-call block is good (`market-depth.tsx:1217-1325`) but sits inside a market-depth panel; it has no alert, no Guided recommendation and no prefill into `deposit_futures_margin`.
- The negotiation room is excellent (`contract-book.tsx:519-693`), and the band now explains itself as the accepted range around the engine mark, not the counterparty minimum (`contract-book.tsx:333-369`); there is still no post-session explanation of why an offer outside it was refused.
- Fee bands are listed (`contract-book.tsx:237-247`) but a pre-signing preview of shortfall penalty and delivery-unit requirement is not shown on the contract row or in a dedicated ticket.
- The settlement receipt can be settled or open, but the UI does not stamp each line "settled" or "estimate"; `settlementCents` is simply null while open (`protocol.ts:1277`).
- No co-op failure card, no NAV haircut line, and no restored-standing view. `engine/coop.ts:17` sets a 15% equity haircut, but nothing on screen names it.
- The AI cockpit shows no market job view: `AIScreen.tsx:790-806` is a log and `decision-trace-panel.tsx:107-155` groups by domain, not by contract or position.

## Proposed UX

- **Position ribbon (Market desk header):** five chips - Co-op equity $X · Contracts 3 open · Options 2 · Futures margin $Y · Standing B+ ×1.04 - each opening its section. The next calendar event ("report day in 4") sits at the right edge. Chips are settled values, never a forecast.
- **Co-op card:** equity, shares, patronage estimate with a "paid/retained" split, the capital call with date and a Pay verb, a failure-risk note with the haircut percentage, and Join/Leave verbs in a footer. A failure opens a calm destructive card that previews the write-down and the NAV haircut before confirm.
- **Contract book:** unchanged rows, plus an inline ticket under the selected row: futures price, basis, fees, shortfall penalty per unit, required delivery units vs held units, and a "what this locks" sentence. Roll and Cancel open the existing form with the contract prefilled.
- **Hedge ticket:** a new panel opened from Open option / Open futures. Left: strike ladder for the crop and expiry with premium, intrinsic and time value; right: the ticket - side, quantity, premium, margin rate, maintenance level, worst case, and the protective sentence ("protects 5,000 bu of October corn below $4.60"). Confirm is the only commit.
- **Margin call card:** the existing block plus one primary "Deposit margin" that prefills the position id, and a link to the liquidation priority panel.
- **Negotiation room:** keep it; add one line after the band - "The band is the acceptable range. The buyer's walk-away price is private." After a refused session, optionally reveal the reservation as a post-mortem labelled "learning only".
- **Collections tray:** receivables with due date, status and an appeal link when a default haircut lands; the settlement desk remains the detail view.
- **Primary flow:** Market desk -> position ribbon -> co-op card (join/pay) -> contract book -> sign -> hedge ticket -> position book -> margin call if any -> settlement receipt -> journal line.

## Data and server needs

- Frontend action entries for `join_coop`, `coop_capital_call`, `pay_coop_call`, `record_coop_failure` and `leave_coop` (`tools/registry/finance.ts:2120-2594`); `get_coop_equity` and `get_coop_status` (`tools/registry/finance.ts:2075`, `tools/registry/observe.ts:1535`) feed the card.
- Publish the capital call as a deadline row with `enablingTool` so the payable wall and severity logic can consume it (`finance-plan.ts:969-1018`).
- Option-chain projection: the registry already has `get_option_contracts` (`tools/registry/quotes.ts:214`) and `get_futures_positions` (`tools/registry/quotes.ts:674`); expose the chain in `MarketPositionsView` (`protocol.ts:1017-1030`) with per-strike premium, intrinsic and time value.
- Publish worst-case and maintenance data on the position view; `FuturesPositionView` already has margin, floor, call amount and deadline (`market-depth.tsx:1217-1325`), so this is mostly a ticket projection, not new engine math.
- Add a reputation multiplier line to the contract quote from the existing `CounterpartyStandingView` (`protocol.ts:1022-1041`).
- Expose co-op equity as its own NAV bucket, not a generic asset key (`finance-plan.ts:373-425`).
- Keep `redactSeeds`; prices, margins and band values must survive redaction.

## Accessibility

- Keyboard path: Market desk -> ribbon chip -> card or book -> row -> ticket -> confirm; the dialog traps and restores focus (`action-dialog.tsx:137`, `hooks/use-focus-trap.ts:38-41`).
- Gain/loss is never colour-only: sign, arrow and word already appear in positions (`market-depth.tsx:1274-1282`); extend the same rule to the ribbon and the hedge ticket.
- Units everywhere with tabular figures: bu, contracts, cents/bu, $ margin, % band, and dates written out.
- The option chain needs a real table with headers and a text summary, not a horizontal scroll of cards.
- Reduced motion (`global.css:216`) turns off tickers and count-ups; the final mark is shown; the band bar stays static and readable.
- 8th-grade copy; basis, HTA and reservation price are now in the glossary (`glossary.ts:404-445`) and should be linked from the ticket on first use.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a price and a buyer; a contract commits you; a price can move before delivery.
- **Likely misconception:** that locking a futures price locks everything, or that an option cannot lose more than its premium. The ticket must separate futures price, basis and fees, and show worst case including margin; the settlement receipt is the correction.
- **First success:** joining the co-op and signing one forward, seeing it in the book with its delivery slot.
- **Teaching order:** co-op membership -> forward -> delivery and collection -> basis or HTA -> option hedge -> futures margin -> negotiation -> reputation.
- **Safe practice:** practice mode; every contract and hedge has a preview; a position can be inspected before settling; a failed negotiation can be reopened.

## Usability risks

- **Option premium is mistaken for maximum loss** - prevention: the ticket shows worst case including margin and forced liquidation; recovery: the position row keeps the realized P&L after settlement.
- **A forward is thought to lock the final price** - prevention: the row separates futures price, basis and fees; recovery: the settlement receipt reconciles each line.
- **A capital call is missed because it lives in a finance tile** - prevention: a payable row with severity and a Pay verb; recovery: the co-op card names the default consequence.
- **Reputation is assumed to be cosmetic** - prevention: the next quote shows the standing multiplier as a line; recovery: the collections tray explains the change.
- **The negotiation is gamed against a hidden number** - prevention: the band is shown, the reservation never is, and the copy says the floor is private; recovery: rounds and expiry bound the attempt.

## Emotional experience and pacing

- **Before:** market anticipation with a hint of nerves - prices move and this time something is at stake.
- **During:** sharp focus comparing offers, reading the ticket and deciding whether to lock.
- **After:** satisfaction at a priced contract or settled hedge; sobriety at a margin call.
- **Peak and ending:** the first fully understood settlement - price, basis, fees, net - is the peak; the season reconciliation in both NAV bases is the ending. Remove casino randomness: every position has a stated purpose and a stated worst case.

## Juice and feedback moments

- **Contract signed** (level 2): the row locks with a seal chip and its terms fold into a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report-day price step** (level 1): the board ticks with a neutral tone, never colour alone; reduced motion: static value with an arrow; sound: none.
- **Hedge settled** (level 2): the position closes and P&L settles into the margin row; reduced motion: final values; sound: a soft ledger click, opt-in.
- **Delivery collected** (level 3): the receivable clears and the contract row turns "Settled"; reduced motion: static settled row; sound: a quiet coin, opt-in.
- **Margin call** (level 2): a calm red card with amount, cure days and liquidation risk; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Can a student distinguish basis from futures price before the first contract, or does it need its own lesson?
- Should the hidden reservation price be revealed after a negotiation ends, as a post-mortem?
- Is a co-op failure too harsh a first-season lesson, or is it the memorable one?
- Should worst case be a single number or a small ladder (mark down 10%, 20%, at the maintenance floor)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A contract row separates futures price, basis, fees and penalty terms, and shows the delivery slot and unit requirement.
- [ ] An option or futures ticket shows premium or margin, worst case and the liquidation rule before confirm.
- [ ] A margin call names the amount, the cure days and the consequence of inaction.
- [ ] The negotiation room shows rounds, expiry and the market band but never the hidden reservation price.
- [ ] A buyer default is shown with its haircut, appeal path and standing effect.
- [ ] Co-op equity, capital calls and patronage appear in NAV once, in the correct bucket.
- [ ] The settlement receipt marks each line settled or estimate and matches the ledger.
- [ ] No raw contract, position or tool id is shown on the Market desk; ids live only in the book's disclosure.

## Core dependencies (out of scope)

- Co-op equity, capital call, patronage split, failure write-down and NAV haircut are engine rules (`engine/coop.ts:14-35`, `engine/coop-system.ts:47-75`).
- Forward pricing, basis bands, fees, shortfall penalties, default haircuts and collection timing are engine authority (`engine/marketing-contracts.ts:4-137`).
- Option premiums, intrinsic and time value, margin rates, marks, exercise, expiry and forced liquidation are engine rules.
- Negotiation bands, the seeded reservation, round limits and expiry are engine state that must never be exposed to the player (`tools/registry/advanced-systems.ts:359-791`).
- Reputation multipliers on price and terms are engine formulas; the UI shows their effect, not their internals.
- Any value the engine does not publish (for example the buyer's reservation) keeps an honest unavailable state - shown as "private" - instead of a UI estimate.
