# Contract and derivatives marketer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Market desk has a real contract book with contracts, receivables and negotiation tabs plus fee bands and default markers, but the option chain, the marketing plan sheet with forecast calibration, the Book header and the roll/cancel/force-majeure verbs are absent.

## What the prompt asks for

- **Know the board:** cash bids, contract offers, pricing variants, report days, buyer standing, open contracts and option positions at a glance.
- **Lock price on purpose:** forward, deferred-pay, HTA, basis and minimum-price contracts with engine-priced terms, a delivery slot and committed units.
- **Live with the book:** roll or cancel with the fee shown, keep status and notices, claim force majeure only with evidence.
- **Collect what you are owed:** deferred-pay receivables, defaults with haircut or delayed collection, appeals with evidence, Night collection.
- **Hedge only what you hold:** options with catalog strikes and premiums, margin and engine marks, exercise or expiry, tied to physical grain.
- **Plan and forecast:** a revisable marketing plan and price forecasts whose calibration is visible - never forecasts silently becoming prices.
- **Know if the edge paid:** a season reconciliation of locked prices, shortfalls, defaults, roll fees and hedge results.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Book header (priced/unpriced, margin, receivables, standing, next delivery, report day) | partial | partial | no | Chips are counts and inventory value at `market-desk.tsx:703`; no priced/unpriced split |
| Offer board with variants | partial | partial | no | Variant comparison of signed contracts `contract-book.tsx:31`; no offer board of unsiged engine offers |
| Contract book rows | yes | yes | no | `contract-book.tsx:113`; tabs at `:19`; mounted at `market-desk.tsx:1019` |
| Separate futures, basis, fees, shortfall | partial | partial | no | Price and basis on one line `contract-book.tsx:203`; fee bands at `:288`; shortfall at `:220` |
| Roll / cancel / force majeure | no | partial | no | No catalog verbs for these; row offers only Contract terms at `contract-book.tsx:139` |
| HTA pricing action | no | partial | no | `htaPriced` is displayed at `contract-book.tsx:228`; no price verb |
| Option chain (strike, premium, margin, expiry) | no | partial | no | Only a positions/options count chip at `market-desk.tsx:709` |
| Hedge tied to a physical lot | no | no | no | No hedge card anywhere |
| Receivables with due date and status | yes | yes | no | Receivables tab `contract-book.tsx:265`; `receivablesByBuyer` at `buyer-card.tsx:94` |
| Default notice, haircut, appeal path | partial | partial | no | Default markers and appeal evidence at `contract-book.tsx:270`; no appeal action |
| Marketing plan sheet with revisions | no | no | no | No plan sheet; `forecast` action at `action-catalog.ts:838` is a one-shot form |
| Forecast calibration (MAE, RMSE, bias) | no | no | no | Nothing consumes submitted forecasts for calibration |
| Delivery slot picker with capacity | partial | yes | no | `schedule-delivery` requires a destination `action-fields.ts:374`; elevator view exists at `desk-views.ts:12` |
| Season reconciliation | no | no | no | No contract/hedge season view |
| Empty state | partial | no | no | Contract tab empty text `contract-book.tsx:128`; no "No contracts yet" teaching state |

Legend: **Guided Farm** = the `/game` Office desks and action dialogs; **Manual** = the `/play` tool browser; **AI cockpit** = the `/ai` run view and its linked transcripts. yes = present and specific; partial = a related surface exists but a prompt requirement is missing; no = absent in the current source.

## Gaps

- **No option chain.** Positions are only counted (`market-desk.tsx:709`); strike, premium, intrinsic and time value, margin, expiry and the lot a hedge protects have no surface, even though `marketPositions` is projected (`desk-views.ts:8`).
- **No marketing plan sheet.** The `forecast` chore (`action-catalog.ts:838`) records one variable/date/value per dialog; there is no plan with acres, share, monthly sales targets, revision history, or a calibration card.
- **The Book header is a count strip.** `market-desk.tsx:703` shows commodities, inventory value, lots, contracts, positions and tickets - not priced vs unpriced units, margin posted, receivables due, standing, next delivery and next report day.
- **No offer board.** The variant comparison reads only signed contracts (`contract-book.tsx:105` says the engine does not publish a live quote per variant), so a player cannot compare forward, deferred pay, HTA, basis and minimum price offers before signing.
- **No roll, cancel, force majeure or HTA pricing verbs.** The contract row's only action is `Contract terms` (`contract-book.tsx:139`).
- **The contract row does not read as an equation.** Price and basis share a line (`contract-book.tsx:203`) and fee bands sit at the bottom (`:288`), so the net is not shown as futures + basis - fees - penalty.
- **No shortfall buy-back path.** Shortfall quantity is red text (`contract-book.tsx:220`) with no held lots or buy-back cost beside it.
- **No appeal action.** Appeal evidence readiness is a sentence (`contract-book.tsx:282`), not a path.
- **No hedge or margin row.** Margin posted is never shown, so a hedge cannot be understood as worst case.
- **No season reconciliation.** Locked prices, shortfalls, defaults, roll fees and hedge results are never totalled.

## Proposed UX

Market desk, one strong default and one layer down:

1. **Book header:** priced vs unpriced units, open contracts, margin posted, receivables due, standing chip, next delivery and next report day - one compact row, each value labelled.
2. **Contract book:** one row per contract with crop, units, variant, price, basis, floor, slot, status, fees, shortfall risk and verbs `Roll`, `Cancel`, `Inspect`. `Inspect` opens the row detail: futures + basis - fees - penalty = net (each line signed and unit-labelled), committed vs held units, and the delivery window.
3. **Offer board:** rows per buyer and variant with engine price, basis or floor, fee band, slot and capacity, plus a one-line "why this variant".
4. **Sign dialog:** the deal before the signature - price, basis or floor separately, every fee, units committed against units held, shortfall penalty, margin and worst case - then Receipt with `Do another`.
5. **Option chain:** strike select from the catalog with premium, intrinsic and time value, margin, expiry and a sentence "This hedge protects Lot 12 against a fall below X" - or an honest "no lot linked".
6. **Plan sheet:** crop, acres, share, monthly targets, revisions, and a forecast card that is visually separate from engine prices and shows calibration once reports close.
7. **Collections tray:** receivable, due date, default notice, haircut, standing effect and an appeal action with evidence.

Withhold the option chain until a contract exists; keep the plan sheet collapsed until the first delivery.

## Data and server needs

- Extend the sales contract projection (`desk-views.ts:14`) with futures, basis, floor and net per contract if the engine publishes them separately.
- Add delivery-slot capacity rows from the elevator view (`desk-views.ts:12`) to the slot picker.
- Expose option positions with strike, premium, intrinsic, time value, margin, expiry and the linked lot from `marketPositions` (`desk-views.ts:8`) and the option catalog.
- Surface roll/cancel/force-majeure/HTA pricing as catalog actions with their fee and phase preconditions.
- Plan revisions and forecast calibration need a persisted plan record and an engine scoring output (MAE, RMSE, bias); if not published, keep the card `not yet scored`.
- Report-day before/after already has `recentCloses` and market events in the observation (`observation.ts:5180`); render them as a morning step.
- Season reconciliation needs contract, hedge and receivable history from records or a desk slice.

## Accessibility

- Keyboard path: Market desk → contract row → dialog → confirm; the option chain's strikes reachable by arrow keys; focus trapped and returned to the row on Escape.
- No colour-only status: contract status, gain/loss and warnings use icon plus word.
- Units everywhere with tabular figures: bu, cents/bu, contracts, $ margin.
- The option chain and price history have table views; charts have text summaries.
- Reduced motion turns off ticking prices and count-ups; final marks appear.
- At 360 px contract rows, option chain and plan sheet go one column with no horizontal overflow; row verbs and strikes are 44 px targets; axe is clean; the row's accessible name matches its visible terms and gain/loss is never colour alone.

## Player mental model and learnability

- **Prerequisites:** a sale has quantity, price and buyer; a contract is a promise; price can move between signing and delivery.
- **Likely misconception:** a locked futures price locks the whole sale, or a hedge guarantees a better outcome. The row must separate futures, basis and fees, and the hedge card must show worst case; the receipt is the correction.
- **First success:** signing one forward contract and seeing its units, price and slot in the book.
- **Teaching order:** offer board, forward contract, delivery and receivable, basis/HTA, option hedge, roll/cancel, default and appeal, plan and forecast.
- **Safe practice:** practice mode; every contract and hedge previewed; a position inspectable before settling; a plan revisable with history.

## Usability risks

- **A variant's price is read as the final net** - prevention: the row labels futures, basis and fees separately and the receipt reconciles; recovery: the delivered settlement ticket.
- **A hedge is assumed to cap losses** - prevention: the position card shows worst case and margin; recovery: the settled P&L row.
- **A forecast is mistaken for market information** - prevention: forecasts are dated personal records, visually separate from engine prices, and the copy says they do not move prices; recovery: calibration shows the error.
- **Shortfall is discovered at delivery** - prevention: the contract row shows units committed vs held all season; recovery: buy-back cost before the deadline.
- **An estimate is dressed as a settled price** - prevention: every non-engine number carries `(estimate)` and a dotted underline, and the receipt marks each line settled or estimate; recovery: the settlement ticket reconciles.
- **A missing quote reads as a zero price** - prevention: a stale or absent bid shows `no quote - stale` instead of 0, and cannot settle a sale; recovery: request a fresh quote or wait for the report day.
- **A strike or slot is disabled with no visible reason** - prevention: it stays in the picker with its reason; recovery: the margin row links to the deposit or a smaller quantity.

## Emotional experience and pacing

- **Before:** the planning energy of a marketer - options on the board, a year to protect.
- **During:** focused comparison and the weight of the signature; a jolt at a margin call.
- **After:** satisfaction at a clean settlement; a wince at a roll fee, then a plan.
- **Peak and ending:** the first contract delivered and collected in full is the peak; the season reconciliation is the ending. Remove the feeling of gambling: every position has a purpose and a worst case.

## Juice and feedback moments

- **Contract signed** (level 2): the row locks with a seal chip and terms fold to a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report day step** (level 1): prices tick one notch with a neutral tone, never colour alone; reduced motion: static values with arrows; sound: none.
- **Option settled** (level 2): the position closes and the P&L settles into the margin row; reduced motion: final values; sound: soft ledger click, opt-in.
- **Receivable collected** (level 3): the tray row clears and the cash row updates; reduced motion: static cleared row; sound: quiet coin, opt-in.

## Open questions

- Can a student tell HTA from a forward before the first delivery, or does it need its own lesson?
- Should the hedge card require a linked physical lot, or merely warn when none is linked?
- Is the plan sheet better taught before or after the first contract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A contract row separates futures price, basis, fees and penalty terms and shows committed versus held units.
- [ ] A roll or cancel previews the engine mark, the fee and the units released.
- [ ] An option position shows premium, margin, worst case, expiry and the lot it hedges.
- [ ] A receivable and a buyer default are visible with due date, haircut, appeal path and standing effect.
- [ ] The plan sheet keeps revision history, and a forecast is visibly distinct from an engine price.
- [ ] Every settlement line is marked settled or estimate and matches the ledger.
- [ ] No forecast or caller-supplied price ever appears as settlement truth.
- [ ] No raw tool name, engine id or JSON appears on the offer board, contract book or option chain; contracts and lots are named as the player knows them.
- [ ] Every price, basis, units and strike field is bounded, unit-labelled and defaulted where safe; units cannot exceed the unpriced units shown beside them.
- [ ] Signing a contract ends in an in-dialog receipt, and a test names it: signed units leave the unpriced pool and the fee appears in the settlement lines.

## Core dependencies (out of scope)

- Contract variants, offer prices, basis bounds, floor, fee bands, shortfall penalties and default haircuts are engine authority.
- Option premiums, strikes, intrinsic and time value, margin rates, marks, exercise and expiry are engine rules.
- Receivable creation and Night collection, buyer-default markers and standing restoration are engine state.
- Report-day market steps and plan evaluation are engine processes; forecasts are records, not price inputs.
- Any value the engine does not publish (for example an option's future value) keeps an honest unavailable state instead of a UI estimate.
