# Reputation-as-collateral farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/114-reputation-as-collateral-farmer.md`. Focus: the Guided Farm experience of building counterparty trust that pays out in terms, fees and open doors over a full season.

## Player fantasy

Your name is your credit line. The elevator takes your grain on better terms because you have never shorted a delivery; the vet charges you less because you pay on time; the buyer keeps the door open because your last three loads were clean. You are playing the long game of being good for it - and the tension is that one default follows you into next season. The fantasy is quiet, earned power.

## Goals

- **See your standing per counterparty**: elevator, input supplier, vet, nutritionist, contractor and buyer each have their own card, band and history.
- **Understand what moves it**: settled contracts, clean deliveries, paid bills, kept promises - and defaults.
- **Spend the trust**: better elevator terms, lower professional fees, fewer buyer-standing blocks.
- **Protect it**: a suspended buyer refuses a sale, and the alternative must be one click away.
- **Remember it**: a default persists across seasons and cannot be cleared by a caller or a wish.
- **Reconcile it**: standing effects appear in NAV, and the desk shows what is engine value versus plain arithmetic.

## Where it appears

- **Guided Farm:** the Standing ledger and counterparty cards on the Finance desk, the elevator terms preview in the grain sale wizard, the professional fee quote when hiring a vet or nutritionist, the buyer-status card on the Market desk; suggestion cards ("Your elevator standing qualifies for a better basis"); journal and inbox results.
- **Manual:** the reputation and market tool groups (standing reads, settlement, buyer checks) with schema-driven forms - brief here.
- **AI cockpit:** the standing calls made, their multipliers, and any rejected sale with its code - brief here.

## Core loop

1. **Notice** the counterparty board: a band change, a suspended buyer, a fee that moved, a default reminder at season start.
2. **Choose** the next move: make a clean sale, pay a bill, hire a professional, avoid a blocked outlet, or plan a recovery.
3. **Confirm** after a preview that shows your terms versus the posted terms and where the difference comes from.
4. **See** the result: the ticket line, the fee quote, the standing delta and the history entry.
5. **Plan** the next relationship - a delivery to protect the elevator term, or a payment to retire a default.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read standing | Finance desk > Counterparties | Counterparty | Shows band, score, sources and multiplier |
| Preview elevator terms | Grain sale wizard | Lot, outlet | Your price/terms versus the posted ones |
| Hire a professional | Vet or nutritionist card | Service | Quotes the fee with any standing discount applied |
| Check buyer status | Market desk > Buyer | Buyer | Open or suspended, with the alternative outlet |
| Sell at a buyer | Market desk | Lot, buyer | Completes the sale or refuses with a remedy |
| Settle a bill | Counterparty card | Payment | Posts cash and improves standing |
| View a default | Standing ledger > Defaults | Record | Shows season, amount, status and what retires it |
| Plan a recovery | Counterparty card > Plan | - | Lists the actions that would raise the band |

- Counterparty fields on the board, the grain sale wizard and the fee quote are pickers listing the farm's known elevator, supplier, vet, nutritionist, contractor and buyer with their band beside the name - no typed names or ids; the history window is bounded to seasons the farm has actually traded (default: this season), and every money field carries its unit ($ or $/bu) with tabular figures.
- The sale wizard's lot picker shows each lot's quantity and unit beside its name, and the payment field on a counterparty card is bounded to the outstanding balance (default: the full amount, step $1) with "cash after" live under it; the terms window is a date range picker defaulted to the current season.

## Screens and panels

- **Counterparty board:** cards for elevator, input supplier, vet, nutritionist, contractor and buyer, each with a band, a short source list ("3 settled contracts, 0 late payments") and a multiplier chip.
- **Terms preview:** the posted basis/price on the left, your terms on the right, and the delta in dollars per bushel with a one-line cause.
- **Fee quote:** the professional's base fee, your multiplier, the final fee, and a plain "standing discount applied" or "no standing discount at this provider" line.
- **Buyer card:** open or suspended, the reason, the outstanding balance if any, and the alternative outlet.
- **Default record:** a persistent card with the season it happened, the amount, and the payment plan that retires it.
- **History timeline:** every standing-moving event as one row with date, cause and delta.
- **Empty state:** "No counterparties yet. Your first delivery at the elevator starts a standing history."

## Feedback and consequences

- **Before commitment:** your terms versus posted terms, the fee with and without standing, and the buyer's status.
- **After commitment:** the ticket line with the standing effect named, the cash delta, and the updated band.
- **Warnings:** a buyer suspended, a default at risk, a multiplier that changed, a payment due that protects a band.
- **Never hide:** when a multiplier is published but not applied to a particular fee, or that a default cannot be cleared by asking.
- **In-dialog receipt:** after a sale, a payment or a fee settlement, the dialog itself keeps the outcome on screen - your terms versus posted terms, the standing delta with its cause, the cash line, and the new band - with a "Do another" path, instead of closing to a toast.
- **Deal visible before commitment:** the sale wizard and the fee quote show your price/terms, the posted price/terms, the multiplier applied, and cash before -> after in one block before the confirm button is reachable.

## Progression and unlocks

- **New player:** a first sale and a first standing row.
- **Early:** the elevator terms difference becomes visible; the vet fee responds.
- **Mid game:** a suspended buyer and a recovery; the default record.
- **Later:** cross-season standing, multiple counterparties, and a season reputation summary.

## Failure and recovery

- "This buyer has suspended new purchases. Try the co-op, or settle the outstanding balance." -> The alternative outlet is linked.
- "Your default from last season still follows you: 2 seasons remaining." -> The default record shows the plan.
- "The vet fee reflects your standing; the nutritionist does not offer a standing discount in this run." -> An honest statement, not a dead button.
- "The elevator term improved by $0.08/bu on this ticket because of your delivery history." -> The line names the cause.
- "This sale is blocked: the buyer's standing is below the threshold." -> The remedy is on the card.
- Every refusal stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Payroll, workers' comp and compliance filings feed counterparty standing as posted lines; the Finance desk shows the total and a plain reason, not a rate the player must compute.
- The crew's conduct - failed reviews, late filings - can move standing, and the record links to the responsible task.
- No automation accepts a sale on a suspended buyer; the block is always human-visible.

## Accessibility and comfort

- Bands are words plus icons ("Trusted", "Watch", "Suspended"), never color alone.
- Money is tabular with units ($/bu, $); a multiplier is shown as a signed percentage.
- The terms preview reads as a two-column table in text, not just a chart.
- The default banner is dismissible but returns at the next season start.
- Reduced motion removes the band-change animation; the new band is announced in text.
- Keyboard path: Finance desk -> Counterparties -> card -> terms preview or fee quote -> confirm with Escape closing and focus returning to the card that opened it.
- At 360 px the counterparty board stacks to one column per card and the posted-versus-your-terms table wraps to labelled rows rather than scrolling sideways; every card action is a 44 px target, and the board is axe-clean (no serious/critical violations) with each card's accessible name reading the counterparty and band exactly as shown.

## Player mental model and learnability

- **Prerequisites:** the student knows trust is built from kept promises, and that a buyer can say no.
- **Likely misconception:** that reputation is one number you can reset, or that a discount applies everywhere. The board must show per-counterparty bands and a per-provider "applied / not offered" label.
- **First success:** seeing a better elevator term because of a clean delivery.
- **Teaching order:** view standing -> make a good sale -> watch the term change -> hit a block -> recover.
- **Safe practice:** practice mode; terms are previewed before every sale; a block never destroys the lot.

## Usability risks

- **A discount is assumed everywhere** - prevention: each fee card states applied or not offered; recovery: the card explains the counterparty.
- **A buyer block is mistaken for a bug** - prevention: it names the buyer and the remedy; recovery: the alternative outlet link.
- **A default is forgotten between seasons** - prevention: a persistent banner at season start; recovery: the payment plan.
- **The score is read as exact** - prevention: show the band and the source rows; recovery: the history timeline.
- **A UI number is assumed to be engine math** - prevention: label each multiplier as engine value; recovery: the source list.
- **A counterparty action is disabled with no visible reason** - prevention: a greyed "Sell at this buyer" carries the band threshold and what would raise it on its face, never a tooltip only; recovery: the buyer card links the remedy (settle the balance, use the alternative outlet).
- **The season default hides an old default** - prevention: the history window says which seasons it is showing and offers the older ones; recovery: the default record is always reachable from the standing ledger, not only from the filtered timeline.

## Emotional experience and pacing

- **Before:** alertness - reputation is an asset you can lose.
- **During:** the small pride of being recognized, or the worry of a suspended buyer.
- **After:** relief when terms improve; resolve when a default must be paid down.
- **Peak and ending:** the peak is an improved elevator term on a big load; the ending is the season standing page. Remove the feeling that standing is a hidden score: every move is explained.

## Juice and feedback moments

- **Term improves** (level 2): the terms preview's delta line settles with the cause and the ticket follows; reduced motion: final line; sound: one soft coin, opt-in.
- **Buyer block clears** (level 2): the buyer card flips to open and the alternative banner disappears; reduced motion: static flip; sound: none.
- **Default retired** (level 3): the persistent card closes and the band steps up; reduced motion: static close; sound: a quiet, warm resolution, opt-in.

## Open questions

- How visible should the score formula be before it becomes a spreadsheet?
- Should a default be permanent or amortize over a fixed number of seasons?
- How do we teach reputation without turning the season into an accounting exercise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Standing is shown per counterparty with its band and sources.
- [ ] The elevator terms preview shows posted versus your terms before the sale.
- [ ] Each professional fee says whether a standing discount was applied.
- [ ] A suspended buyer names the reason and the alternative outlet.
- [ ] A default persists across seasons and shows what retires it.
- [ ] Standing effects are reflected in NAV and the history explains each move.
- [ ] No raw tool name, JSON or counterparty id appears on the board, the terms preview or the fee quote; ids live only in a hover title or disclosure when they disambiguate two counterparties.
- [ ] Every counterparty field is a picker and every money and multiplier value is bounded, unit-labelled ($, $/bu, signed %) and keeps tabular figures; an unpublished multiplier shows "not published" rather than a blank or a zero.
- [ ] The terms preview and the fee quote show current state (band, source summary) next to the choice, and the full deal - posted versus your terms, cash after - before commitment.
- [ ] The sale, payment and fee dialogs end in an in-dialog receipt with the standing delta and the new band, and the board is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: posted-versus-your-terms rendering, the applied/not-offered fee label, and the suspended-buyer remedy link.

## Core dependencies (out of scope)

- Reputation scores, bands and counterparty multipliers are engine models; the UI displays them.
- Buyer-standing blocks, regulator compliance factors and default memory are engine rules.
- Elevator terms, professional fees and NAV treatment are engine/catalog settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
