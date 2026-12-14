# Co-op and price-hedging farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/21-coop-hedging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market desk shows futures and option positions, margin-call risk, futures curves, buyer standing and a guided sale, and the Finance desk shows co-op capital, but there is no co-op card, contract book, hedge ticket, negotiation room or collections tray.

## What the prompt asks for

- Read the board: co-op equity, reputation, market calendar, contract offers, option chains and current positions in one view.
- Be a good member: join the co-op, meet capital calls on time, split patronage honestly, and understand failure and departure effects on equity and NAV.
- Lock price deliberately: forward and HTA contracts with engine-priced terms, delivery slot, unit requirement, fees and shortfall penalties before signing.
- Hedge with eyes open: open and settle options and futures with catalog premiums, strikes, margin and engine marks, and know what a margin call means.
- Negotiate honestly: bounded offers, market-band feedback, the engine's hidden reservation kept private.
- Protect reputation: honour deliveries, understand defaults, and see standing change later prices and terms.
- Close the books: reconcile patronage, contract receipts, hedge P&L, margins, fees and liabilities in both NAV bases.
- Screens: position ribbon, co-op card, contract book, hedge ticket, negotiation room, collections tray, settlement receipt.
- Preview before commitment: engine price, basis or floor range, delivery units, fees, margin, worst case and default consequence.
- Never hide: a forward locks price but not basis, an option can expire worthless, a margin call can force liquidation.
- Accessibility: keyboard path, no color-only gain/loss, units, an option-chain table view, reduced motion, explained jargon including "reservation price".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Position ribbon (patronage, contracts, options, futures, reputation) | partial | partial | partial | `market-desk.tsx:435-470` chips Cash, Debt, NAV, Operating line, Nearest deadline; `market-desk.tsx:704` `PositionBook`; margin and reputation live elsewhere |
| Co-op card with equity, calls and member actions | partial | partial | partial | `finance-desk.tsx:676-726` "Co-op capital" via `coopCapital` (`finance-plan.ts:652-686`); `market-desk.tsx:732` Co-op patronage slice; no Join / Meet call / Leave surface |
| Contract book with delivery slot and units | partial | partial | partial | `market-desk.tsx:737-779` Market records grouped by kind with raw fields; `MarketingSignals` (`market-depth.tsx:459`) shows plan, fee bands, defaults, blacklist |
| Sign forward / price an HTA | partial | yes | partial | `action-catalog.ts:550-557` `sign-contract` -> `sign_marketing_contract` with `contract_id`, `quantity`; no HTA-specific verb |
| Roll / cancel / force majeure | partial | partial | partial | `action-catalog.ts:776-782` `contract-options` -> `roll_forward_contract`; `:769-775` appeal default; no cancel or force-majeure verb |
| Hedge ticket (option chain, margin, worst case) | partial | partial | partial | `action-catalog.ts:604-631` open futures, read curve, open option, limit order; `PositionBook` (`market-depth.tsx:640-725`) shows existing positions, margin cover and a margin-call banner (`:657-670`) |
| Margin call with amount, cure days and liquidation rule | partial | partial | no | `market-depth.tsx:663-670` names the positions at risk only; `FuturesPositionView.marginCallRisk` (`protocol.ts:679-692`) |
| Negotiation room | partial | partial | partial | `open_negotiation` / `make_negotiation_offer` / `get_negotiation_status` (`advanced-systems.ts:169-586`); `action-catalog.ts:806-812` only "Settle a negotiation" |
| Collections tray | partial | partial | partial | `MarketingSignals` (`market-depth.tsx:531-560`) receipts, defaults, blacklisted buyers; `settlement-desk.tsx:362-459` delivery queue and buyer board; `appeal-default` action |
| Reputation effect on the next quote | partial | partial | no | `BuyerBoard` (`market-depth.tsx:252`) lists counterparty score, band and multiplier; `counterparty-panel.tsx` shows standing and history; no next-quote line |
| Futures curve | yes | yes | partial | `FuturesCurveBoard` (`market-depth.tsx:823`) from `desks.market.futuresCurve` (`protocol.ts:968-984`); `market-teach.ts:158-231` shapes and carry |
| Option chain table | no | partial | no | `PositionBook` lists open options only; `get_option_contracts` (`quotes.ts:214`) is a raw tool with no chain UI |
| Settlement receipt marked settled or estimate | partial | partial | partial | `SettlementTicketBoard` (`market-depth.tsx:397-457`) groups base, adjustments, fees, net with an estimate tag; `settlement-desk.tsx:486-560` receipt and ticket-vs-posted check |
| Both NAV bases | no | no | no | `finance-desk.tsx:773-806` has one NAV breakdown from `finance-plan.ts:441` |

Legend: yes = the requirement is directly supported; partial = the data or a fragment exists but the player-facing surface is incomplete; no = absent.

## Gaps

- No co-op card in `src/_astro/src/components/game/`: facts are split between the Finance "Co-op capital" panel (`finance-desk.tsx:676`), the Market patronage `EngineSlice` (`market-desk.tsx:732`) and the Neighbours community slice (`neighbours-desk.tsx:281`). `join_coop`, `coop_capital_call`, `pay_coop_call`, `record_coop_failure` and `leave_coop` (`finance.ts:2007-2500`) have no curated verbs.
- No contract book with delivery slot, unit requirement, fees and penalty terms as first-class columns; `market-desk.tsx:737-779` prints whatever scalar fields a record happens to carry.
- No hedge ticket: `open-option` and `open-futures` open the generic `ActionDialog`; the option chain (strikes, premiums, intrinsic and time value) is never shown, and no worst-case line or liquidation rule appears before confirm.
- Margin call is a single banner (`market-depth.tsx:657-670`) with no amount, cure days or consequence of inaction.
- No negotiation room: rounds, expiry and market band are engine state (`negotiation.ts:280-500`) but the UI offers only a settle action.
- No collections tray: default notices, haircuts and appeal paths are raw record fields plus the `appeal-default` action.
- Reputation is a static multiplier in `BuyerBoard`; no line shows how standing changed the next quote.
- No dual-NAV reconciliation for co-op equity or hedge P&L; `navBreakdown` produces one set of buckets.

## Proposed UX

- **Position ribbon (Market desk header):** chips `Patronage est. $4,200 · Contracts 3 · Options 2 · Futures 1 · Margin $8,000 · Standing 72 (good) ×1.02`. Each chip opens its panel, and `est.` or a settled dot is always visible.
- **Co-op card:** equity and shares, capital calls with dates, patronage split, failure-risk note, and `Join · Meet call · Record failure · Leave`. A failure preview shows the write-down and NAV haircut before confirm.
- **Contract book:** rows with id, crop, units, price/basis/floor, delivery slot and day, status (`open`, `priced`, `delivered`, `settled`, `defaulted`), fees, and `Roll · Cancel · Inspect`. The inspect drawer separates futures price, basis and fees.
- **Hedge ticket:** an option-chain table (strike, premium, intrinsic, time value) and a futures margin panel (initial, maintenance, mark); a worst-case line and a one-sentence "what this protects" before confirm.
- **Negotiation room:** buyer card, your offer history, the engine counter, rounds left, expiry and a band indicator ("inside the market band") that never shows the hidden reservation.
- **Collections tray:** receivables due, contract receipts, default notices with haircut, appeal path and restored standing.
- **Settlement receipt:** every line - price, basis, premium, fees, penalty - marked settled or estimate, reconciled against the ledger.
- **Primary flow:** Market desk -> position ribbon -> co-op card -> join -> contract book -> New forward -> delivery slot and units -> ticket review (price, basis, fees, margin, worst case) -> sign -> row locks -> deliver -> collections tray -> settlement receipt.

## Data and server needs

- Type a `coop` block in `DeskViews.community` (`protocol.ts:937-941`, today `unknown`) with equity, shares, capital calls, patronage split, failure exposure and membership status; `coop-system.ts` already computes much of it.
- Add a contract-book projection separating price, basis, floor, fees, delivery slot, unit requirement and status; `EntityRecordView.fields` (`protocol.ts:636-644`) is currently the only source.
- Add option-chain data (strikes, premiums, intrinsic/time value, margin rate, maintenance level) to the sales or market desk; `options.ts` already computes them.
- Add a negotiation session projection (rounds, expiry, band, history) that deliberately omits the reservation price.
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for contracts and hedges with worst case, margin and liquidation rule.
- Surface a second NAV basis for member equity and hedge positions; today `navBreakdown` produces one.
- Keep `redactSeeds`; reservation prices and competitor data must never be projected.

## Accessibility

- Keyboard path: Market tab -> position -> ticket -> confirm; `useFocusTrap` covers the office and action dialogs (`office-dialog.tsx:305`), and focus returns to the invoking row.
- No color-only gain/loss: sign, arrow and word ("+$2,400", "Loss") beside any `text-success` / `text-destructive` tone.
- Units everywhere: bushels, contracts, cents/bu, $ margin, and dates written out.
- The option chain has a table view; every price chart has a text summary (the futures curve is already a table).
- Reduced motion turns off tickers and count-ups; final marks appear.
- 8th-grade copy; "basis", "HTA", "margin call", "patronage" and "reservation price" through `glossary.ts` (Basis, Futures, Options, Margin call, Hedge, HTA and Patronage already exist at `glossary.ts:282-345`), with the last explained as private.

## Player mental model and learnability

- **Prerequisites:** a sale has a quantity, a price and a buyer; a contract commits you; a price can move before delivery.
- **Likely misconception:** locking a futures price locks everything, or a hedge cannot lose. The ticket must separate futures price, basis and fees and show the worst case of every option or futures position; the settlement receipt corrects it.
- **First success:** joining the co-op, signing one forward contract, and seeing it in the book with its delivery slot.
- **Teaching order:** co-op membership -> forward contract -> delivery and collection -> basis or HTA -> option hedge -> futures margin -> negotiation -> reputation.
- **Safe practice:** practice mode; every contract and hedge previews; a position can be inspected before settling.

## Usability risks

- **Option premium is mistaken for the maximum loss** - prevention: the ticket shows worst case including margin and forced liquidation; recovery: the position row keeps the realized P&L after settlement.
- **A forward is thought to lock the final price** - prevention: the row separates futures price, basis and fees; recovery: the settlement receipt reconciles.
- **Reputation is assumed cosmetic** - prevention: the next quote shows the standing effect as a line; recovery: the collections tray explains the change.
- **A negotiation is gamed against a hidden number** - prevention: the band indicator is shown, the reservation is never displayed, and the copy says the buyer's floor is private; recovery: rounds and expiry bound the attempt.

## Emotional experience and pacing

- **Before:** market anticipation with a hint of nerves - prices move, and this time you have something at stake.
- **During:** the sharp focus of comparing offers, reading the ticket and deciding whether to lock.
- **After:** the satisfaction of a priced contract or a settled hedge; the sober check of a margin call.
- **Peak and ending:** the first fully understood settlement - price, basis, fees, net - is the peak; the season's reconciliation in both NAV bases is the ending. Remove the feeling of casino randomness: every position has a stated purpose and a stated worst case.

## Juice and feedback moments

- **Contract signed** (level 2): the row locks with a seal chip and its terms fold into a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report-day price step** (level 1): the board ticks with a neutral tone, color never alone; reduced motion: static value with an arrow; sound: none.
- **Hedge settled** (level 2): the position closes and P&L settles into the margin row; reduced motion: final values; sound: a soft ledger click, opt-in.
- **Delivery collected** (level 3): the receivable clears and the contract row turns "Settled"; reduced motion: static settled row; sound: a quiet coin, opt-in.
- **Margin call** (level 2): a calm red card with the amount, cure days and liquidation risk; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Can a student distinguish basis from futures price before the first contract, or does it need its own lesson?
- Should the hidden reservation price be revealed after a negotiation ends, to teach?
- Is a co-op failure too harsh for a first season, or is it the memorable lesson?
- Does the engine already expose co-op equity and hedge P&L in a second NAV basis, or is that new work?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A contract row separates futures price, basis, fees and penalty terms, and shows the delivery slot and unit requirement.
- [ ] An option or futures ticket shows premium or margin, worst case and the liquidation rule before confirm.
- [ ] A margin call names the amount, cure days and the consequence of inaction.
- [ ] The negotiation room shows rounds, expiry and the market band but never the hidden reservation price.
- [ ] A buyer default is shown with its haircut, appeal path and standing effect.
- [ ] Co-op equity, capital calls and patronage appear in NAV once, in the correct bucket.
- [ ] The settlement receipt marks each line settled or estimate and matches the ledger.

## Core dependencies (out of scope)

- Co-op equity, capital call, patronage split, failure write-down and NAV haircut are engine rules (`coop-system.ts`).
- Forward pricing, basis bands, fees, shortfall penalties, default haircuts and collection timing are engine authority (`marketing-contracts.ts`).
- Option premiums, intrinsic and time value, margin rates, marks, exercise, expiry and forced liquidation are engine rules (`options.ts`).
- Negotiation bands, seeded reservation, round limits and expiry are engine state that must never be exposed to the player (`negotiation.ts`).
- Reputation multipliers on price and terms are engine formulas; the UI shows their effect, not their internals.
- Any value the engine does not publish (for example the buyer's reservation) stays honestly unavailable - shown as "private" - instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No co-op card in `src/_astro/src/components/game/`: facts are split between the Finance "Co-op capital" panel (`finance-desk.tsx:676`), the Market patronage `EngineSlice` (`market-desk.tsx:732`) and the Neighbours community slice (`neighbours-desk.tsx:281`). `join_coop`, `coop_capital_call`, `pay_coop_call`, `record_coop_failure` and `leave_coop` (`finance.ts:2007-2500`) have no curated verbs.
  - No contract book with delivery slot, unit requirement, fees and penalty terms as first-class columns; `market-desk.tsx:737-779` prints whatever scalar fields a record happens to carry.
  - No hedge ticket: `open-option` and `open-futures` open the generic `ActionDialog`; the option chain (strikes, premiums, intrinsic and time value) is never shown, and no worst-case line or liquidation rule appears before confirm.
  - Margin call is a single banner (`market-depth.tsx:657-670`) with no amount, cure days or consequence of inaction.
  - No negotiation room: rounds, expiry and market band are engine state (`negotiation.ts:280-500`) but the UI offers only a settle action.
  - No collections tray: default notices, haircuts and appeal paths are raw record fields plus the `appeal-default` action.
  - Reputation is a static multiplier in `BuyerBoard`; no line shows how standing changed the next quote.
  - No dual-NAV reconciliation for co-op equity or hedge P&L; `navBreakdown` produces one set of buckets.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
