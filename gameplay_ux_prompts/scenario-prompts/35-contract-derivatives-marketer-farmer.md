# Contract and derivatives marketer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md`. Focus: the Guided Farm experience of locking grain prices through elevator contracts and hedges.

## Player fantasy

You are the farmer who plans the sale before the harvest: a contract book instead of a wish, a floor under the year you fear, and a hedge that does exactly one job. You want to feel the discipline of a marketed crop - the offer read, the variant chosen, the signature - and to understand every fee and every shortfall before it finds you.

## Goals

- **Know the board:** cash bids, contract offers, pricing variants, report days, buyer standing, open contracts and option positions at a glance.
- **Lock price on purpose:** sign forward, deferred-pay, HTA, basis or minimum-price contracts with engine-priced terms, a known delivery slot and committed units.
- **Live with the book:** roll or cancel when plans change with the fee shown, keep status and notices, and claim force majeure only with evidence.
- **Collect what you are owed:** deferred-pay receivables, buyer defaults with haircut or delayed collection, appeals with evidence, and Night collection.
- **Hedge only what you hold:** options with catalog strikes and premiums, margin and engine marks, exercise or expiry - and a hedge that is actually tied to physical grain.
- **Plan and forecast:** a marketing plan you can revise and price forecasts whose calibration you can see - without forecasts silently becoming prices.
- **Know if the edge paid:** a season reconciliation of locked prices, shortfalls, defaults, roll fees and hedge results.

## Where it appears

- **Guided Farm:** the Market desk with a "Book" header (open contracts, priced units, unpriced units, margin, receivables), the contract book, the offer board, the option chain, the plan sheet and the collections tray; the Grain sale wizard for delivery.
- **Manual:** the markets, advanced-systems, market-channels, info-economy and market-rhythm tool groups - brief here.
- **AI cockpit:** a job view of contracts, positions, collections and report-day effects with rejection codes - brief here.

## Core loop

1. **Notice** the Book header: an offer expiring, a delivery window near, a margin level, a receivable due, a report day tomorrow.
2. **Choose** the move: sign, price an HTA, roll, cancel, open or settle a hedge, record a plan.
3. **Confirm** after a preview of price or basis or floor, fees, units committed, margin, and worst case.
4. **See** the result: contract locked, position opened, receivable posted, plan saved, standing updated.
5. **Plan** the next delivery and the next report day on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read offers | Offer board | Crop, variant | Engine offers with price, basis, floor, fees, delivery slot |
| Sign a contract | Contract book > New | Variant, crop, units, slot | Creates a contract with committed units and terms |
| Price an HTA | Contract book > HTA | Contract | Sets the futures component; basis remains |
| Roll a contract | Contract book > Row | Contract, new slot | Reprices from the engine mark with the roll fee |
| Cancel a contract | Contract book > Row | Contract, reason | Applies the cancellation fee and releases units |
| Claim force majeure | Contract book > Row | Evidence | Requests relief backed by recorded evidence |
| Open an option | Option chain | Contract, side, quantity, strike | Posts premium and margin; position appears |
| Settle an option | Option chain > Position | Position | Posts intrinsic value; releases margin |
| Appeal a default | Collections tray | Contract, reason, evidence | Starts the appeal; standing restoration if satisfied |
| Record a marketing plan | Plan sheet | Crop, acres, share, sales targets | Saves a plan with revision history |
| Submit a forecast | Plan sheet > Forecast | Variable, date, value | Records a dated forecast for calibration |

- Contract, crop, delivery slot and strike are pickers: the contract row lists the farm's open contracts with crop, units and status; the slot picker shows capacity left per slot; the strike is a select from the catalog strikes with their premiums, never a typed number.
- Units is a bounded whole-number stepper against the unpriced units held (max shown under the field); option quantity is bounded by the hedgeable lot quantity; every price field shows its unit chip (cents/bu, $/bu) and the basis is displayed as a signed number with its meaning.

## Screens and panels

- **Book header:** priced versus unpriced units, open contracts, margin posted, receivables due, standing chip, next delivery and next report day.
- **Offer board:** rows per buyer and variant - forward, deferred pay, HTA, basis, minimum price - with engine price, basis or floor, fee band, delivery slot and capacity; "why this variant" one-liners.
- **Contract book:** each contract with id, crop, units, variant, price or basis or floor, slot, status, fees, shortfall risk and Roll/Cancel/Inspect verbs.
- **Option chain:** strike, premium, intrinsic and time value, margin, expiry, and a position summary; a "what this hedge protects" sentence tied to a physical lot.
- **Plan sheet:** crop, acres, share, target sales by month, revisions, and a forecast card with calibration (MAE, RMSE, bias) once reports close.
- **Collections tray:** receivables with due dates, default notices with haircut and standing effect, appeal status.
- **Settlement receipt:** every line - contract price, basis, premium, fees, penalties - settled or estimate.
- **Empty state:** "No contracts yet. The offer board lists today's variants; signing one commits units from your lots."

## Feedback and consequences

- **Before commitment:** engine price, basis or floor, fee, delivery units needed, shortfall penalty, margin, worst case, and how the hedge ties to a lot.
- **After commitment:** contract row locked, margin or premium posted, receivable created, plan saved, and a journal line ("Signed 4,000 bu HTA; basis fixed later; delivery October slot").
- **Warnings:** units short for delivery, option expiry, margin call, receivable overdue, buyer standing changed, report day.
- **Never hide:** a fee, a shortfall penalty, that an option can expire worthless, that a forecast is not a price, or that a buyer default may delay collection.
- **In-dialog receipt:** signing, pricing, rolling, cancelling or settling an option ends on a receipt stage in the same dialog - the contract or position state, the fee or premium posted, margin released or held, and the journal line - with "Do another" for the next delivery.
- **Deal visible before commitment:** the sign dialog shows the engine price, basis or floor separately, every fee, the units committed against the units held, the shortfall penalty if any, the margin, and the worst case, before the signature button.

## Progression and unlocks

- **New player:** one forward contract on one load - "Read an offer" then "Sign your first contract".
- **Mid game:** HTA and basis, the first delivery and receivable, one option hedge, the plan sheet.
- **Later:** rolls, cancellations, a buyer default and appeal, margin management, and a season reconciled across both NAV bases.

## Failure and recovery

- "You are short 1,200 bu for this contract's delivery slot." -> show short units, held lots, and buy-back cost.
- "This option expired; the premium is lost." -> show the expiry and premium posted.
- "The roll fee exceeds the price improvement; rolling is not recommended." -> show both numbers and allow it anyway with confirm.
- "The buyer defaulted; collection is delayed and standing reduced." -> show the appeal path and evidence.
- "This contract cannot be cancelled in this phase." -> show the phase and the next allowed action.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Delivery loads are work orders with truck and slot; the book shows scheduled, in transit and settled.
- Collections run at Night; the tray shows what clears tonight and what waits on a buyer.
- Report-day price steps happen at Night; the desk shows the step in the morning with a before/after.
- No automation signs, rolls or hedges for the player.

## Accessibility and comfort

- Keyboard path: Market desk -> contract row -> dialog -> confirm; focus trapped and restored.
- No color-only status: contract status, gain/loss and warnings use icon plus word.
- Units everywhere: bu, cents/bu, contracts, $ margin, with tabular figures.
- The option chain and price history have table views; charts have text summaries.
- Reduced motion turns off ticking prices and count-ups; final marks appear.
- 8th-grade copy; "basis", "HTA", "minimum price", "margin", "intrinsic value" and "force majeure" are explained on first use.
- Keyboard path is complete: Market desk -> contract row -> dialog -> confirm, with the option chain's strikes reachable by arrow keys, focus trapped in the dialog and returned to the row on Escape.
- At 360 px the contract book rows, the option chain and the plan sheet go one column with no horizontal overflow; row verbs and strikes are 44 px targets; axe is clean (no serious/critical) on the contract book and an open sign dialog; the contract row's accessible name matches its visible terms, and gain/loss is never colour alone.

## Player mental model and learnability

- **Prerequisites:** a sale has quantity, price and buyer; a contract is a promise; price can move between signing and delivery.
- **Likely misconception:** that a locked futures price locks the whole sale, or that a hedge guarantees a better outcome. The contract row must separate futures price, basis and fees, and the hedge card must show worst case; the receipt is the correction.
- **First success:** signing one forward contract and seeing its units, price and slot in the book.
- **Teaching order:** offer board -> forward contract -> delivery and receivable -> basis/HTA -> option hedge -> roll/cancel -> default and appeal -> plan and forecast.
- **Safe practice:** practice mode; every contract and hedge previewed; a position inspectable before settling; a plan revisable with history.

## Usability risks

- **A variant's price is read as the final net** - prevention: the row labels futures, basis and fees separately and the receipt reconciles; recovery: the delivered settlement ticket.
- **A hedge is assumed to cap losses** - prevention: the position card shows worst case and margin; recovery: the settled P&L row.
- **A forecast is mistaken for market information** - prevention: forecasts are your own dated records, visually separate from engine prices, and the copy says they do not move prices; recovery: calibration shows your error.
- **Shortfall is discovered at delivery** - prevention: the contract row shows units committed versus held all season; recovery: buy-back cost shown before the deadline.
- **An estimate is dressed as a settled price** - prevention: every non-engine number (projected basis, option future value) carries an "(estimate)" label and a dotted underline, and the receipt marks each line settled or estimate; recovery: the settlement ticket reconciles.
- **A missing quote reads as a zero price** - prevention: a stale or absent bid shows "no quote - stale" instead of 0, and a stale bid cannot settle a sale; recovery: request a fresh quote or wait for the next report day.
- **A strike or slot is disabled with no visible reason** - prevention: an unavailable strike stays in the picker with its reason ("premium exceeds margin available"); recovery: the margin row links to the deposit or a smaller quantity.

## Emotional experience and pacing

- **Before:** the planning energy of a marketer - options on the board, a year to protect.
- **During:** focused comparison and the weight of the signature; a jolt at a margin call.
- **After:** satisfaction at a clean settlement; a wince at a roll fee, then a plan.
- **Peak and ending:** the first contract delivered and collected in full is the peak; the season reconciliation is the ending. Remove the feeling of gambling: every position has a purpose and a worst case.

## Juice and feedback moments

- **Contract signed** (level 2): the row locks with a seal chip and terms fold to a summary; reduced motion: static seal; sound: one paper sound, opt-in.
- **Report day step** (level 1): prices tick one notch with a neutral tone, never color alone; reduced motion: static values with arrows; sound: none.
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
- [ ] Every price, basis, units and strike field is bounded, unit-labelled and defaulted where safe; the units field cannot exceed the unpriced units shown beside it.
- [ ] Current position (units held, margin posted, open contracts) sits next to every choice, and forecasts are visually separated from engine prices.
- [ ] Signing a contract ends in an in-dialog receipt, and a test names it: a signed contract's units leave the unpriced pool and its fee appears in the settlement lines.

## Core dependencies (out of scope)

- Contract variants, offer prices, basis bounds, floor, fee bands, shortfall penalties and default haircuts are engine authority.
- Option premiums, strikes, intrinsic and time value, margin rates, marks, exercise and expiry are engine rules.
- Receivable creation and Night collection, buyer-default markers and standing restoration are engine state.
- Report-day market steps and plan evaluation are engine processes; forecasts are records, not price inputs.
- Any value the engine does not publish (for example an option's future value) keeps an honest unavailable state instead of a UI estimate.
