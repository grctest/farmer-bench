# CRP-ready strip 35 - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-05-crp-ready-strip-35.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You pick up a scruffy 35-acre strip of C ground and see what everyone else missed: a conservation contract waiting to happen. Put the right cover on it, file the paperwork on time, and the strip pays you every year while the soil heals. It is your first land that earns without a combine.

## Goals

- Make the strip a complete land decision: lease or buy, enroll, farm or sell, with the numbers on screen.
- Teach that a program strip is a contract, not a button: acres, practice, deadline, duties and a payment.
- Show the conservation payoff in player terms: living cover, less erosion, captured nutrients, an annual payment and NAV.
- Make the acreage deadline real, visible and recoverable.
- Keep it small and forgiving - this is a first land lesson, not a paperwork trap.
- Let stewardship and economics sit side by side: the player sees what farming it would have made versus what the program pays.

## Where it appears

- **Guided Farm:** a parcel card on the farm map with a leaf badge; a "Conservation strip" detail screen; a deadline suggestion in the plan queue; an annual-payment card in the inbox; a decision card comparing enroll / farm / sell.
- **Manual:** More Tools index > Land (lease, buy, sell, enroll, file a report); Records directory > Parcels; the action dialog with schema-driven forms and a parcel picker.
- **AI cockpit:** the model's enroll/farm/sell decision, the filing step and the payment outcome as separate, inspectable trace events.

## Core loop

1. **Notice** the strip in the land market: 35 acres, C soil, a leaf badge and a price per acre.
2. **Inspect** soil, cover state, eligibility, tenure options and the conservation payment estimate.
3. **Choose** enroll, farm or sell - and if enrolling, pick the practice and read the term and exit terms.
4. **Confirm** the contract, then file the acreage report before the deadline.
5. **See** the annual payment land in the inbox and the ledger, with NAV updated.
6. **Maintain** the cover and duties, or exit and restore the acres.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect strip | Map parcel card | - | Acres, soil, price, tenure, eligibility, cover |
| Lease the strip | Parcel detail > Tenure | Term, rent structure | Lease active; rent dates scheduled |
| Buy the strip | Parcel detail > Tenure | Cash or finance | Owned; mortgage if financed; NAV up |
| Compare uses | Decision card | - | Enroll vs farm vs sell over the term |
| Enroll in CRP | Conservation tab | Practice, acres | Contract with annual payment and duties |
| File acreage report | Plan queue deadline card | Acres, crops | Deadline cleared; receipt in inbox |
| Establish cover | Field plan | Seed mix | Cover on the ground; erosion and nutrient preview |
| Farm the strip | Planting | Crop, seed | A stand subject to the program rules |
| Exit the program | Conservation tab | Reason | Clawback preview; acres restored |
| Sell the strip | Parcel detail > Tenure | Buyer | Net proceeds; lien released; NAV removed |

- **Practice picker:** practices are listed with plain descriptions, the payment per acre for the strip's acres and the term; the acres field is bounded to the strip's eligible acres and defaults to all of them.
- **Acreage report:** acres and crops are prefilled from the parcel and editable with the contract's cap shown; the form names the deadline day it clears.
- **Term and rent inputs:** lease term and rent structure are bounded selects with the resulting dates shown, and the buyer on a sale is a picker, not an id.

## Screens and panels

- **Parcel card:** "CRP-ready strip - 35.0 ac - C soil - $1,800/ac - Program eligible" with a leaf chip, tenure, rent and NAV contribution.
- **Conservation tab:** a practice picker with plain descriptions; annual payment per acre and total; contract term; a duties checklist (cover maintained, no tillage in sensitive windows, setbacks honoured); a deadline calendar.
- **Decision card:** three columns - Enroll, Farm, Sell - each with five-year cash, effort, risk and soil outcome, plus one plain summary line that recommends nothing.
- **Payment inbox card:** "CRP payment: $X deposited for 35.0 acres" with a link to the contract.
- **Deadline card:** "Acreage report due in 12 days" with a one-click "Prepare report" that pre-fills from the parcel.
- **Empty state:** "No conservation contracts yet. The CRP-ready strip is eligible - open it from the map."

## Feedback and consequences

- **Before commitment:** annual payment estimate, total contract value, clawback if exited early, rent-versus-buy cash comparison and the filing deadline - all in the confirm dialog.
- **After commitment:** a contract card, the ledger line for any rent or purchase, and the payment calendar.
- **Warnings:** deadline approaching, cover missing or terminated in a sensitive window, acres overlapping another contract, payment at risk, lien blocking a sale.
- **Yearly:** the payment posts once with a journal line and a NAV bucket update; the player can inspect the breakdown of acres times rate.

- **In-dialog receipt:** enrollment ends in a contract receipt (practice, acres, annual amount, term, duties and payment day), and the acreage report ends in a filing receipt with the deadline cleared; the annual payment card links back to the contract.
- **Deal before commitment:** the enroll confirm carries the annual estimate, total contract value, year-one clawback, rent-versus-buy comparison and the filing deadline; an estimate is labelled until the engine settles the payment.
- **Program honesty:** overlapping-program acres are refused with a link to the existing contract, and the decision card's summary line recommends nothing - it states the numbers.

## Progression and unlocks

- Appears once the student has leased or bought their first land.
- Tutorial chain: inspect -> compare uses -> enroll -> file -> receive the first payment.
- Later: stack a second conservation contract, combine with an easement, or exit and farm the strip after the term.

## Failure and recovery

- "The acreage report is late. Reopen it with the FSA office to keep the contract." -> action: file a late report.
- "These acres are already enrolled in another contract." -> action: view the overlapping contract.
- "Cover was removed during the nesting window; the payment is at risk." -> action: restore cover and view the notice.
- "You cannot sell this parcel while the lien is active." -> action: release the lien.
- A rejected enrollment leaves the parcel exactly as it was; the dialog stays open with the reason.

## Workers and automation

- Filing and cover maintenance appear as tasks in the crew panel: a clerk can file, a crew can seed or mow.
- The suggestion system can pre-fill the acreage report; the player always confirms.
- AI mode: the cockpit shows the enroll decision, the filing call and the payment, so a student can compare it with their own choice.

## Accessibility and comfort

- The leaf badge is text plus icon, never color alone.
- Deadline countdowns are announced as text ("12 days left").
- Money and acres use tabular figures with units.
- The decision card has a text summary under the table.
- Keyboard path: map -> parcel -> tabs -> dialog; focus returns to the parcel card on close.
- Reduced motion disables the map pulse on the deadline card.

- At 360 px the decision card's three columns stack as full-width sections with a text summary kept under each, the conservation tab's duties checklist and calendar do not overflow, and practice rows keep 44 px targets.
- Axe reports no serious/critical violations on the parcel detail, the enroll dialog and the deadline card; the practice picker's accessible names match their visible descriptions, and the deadline countdown is announced as text, not only via the leaf icon.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be leased, bought and farmed, and that some land earns without a crop.
- **Likely misconception:** a conservation program is a one-click subsidy. The conservation tab must present a contract with a practice, term, duties, a filing deadline and a payment.
- **First success:** enroll the strip, file the acreage report before the deadline, and see the annual payment land in the inbox and ledger.
- **Teaching order:** inspect eligibility, compare enroll / farm / sell, enroll, file the report, receive a payment, maintain cover.
- **Safe practice:** the decision card compares five-year cash, effort, risk and soil outcome before any contract is signed.

## Usability risks

- **Missing the acreage report deadline** - prevention: the deadline card counts down and `Prepare report` prefills from the parcel; recovery: a late report can be reopened with the FSA office.
- **Double-enrolling the same acres** - prevention: enrollment checks overlapping contracts; recovery: the refusal links to the existing contract.
- **Removing cover in a sensitive window** - prevention: the duties checklist names nesting windows and no-till periods; recovery: the warning offers to restore cover and shows the payment at risk.
- **A payment estimate read as the contract amount** - prevention: the tab shows `est.` for the annual amount until the engine settles a payment, with the rate and acres visible; recovery: the posted payment card shows the settled breakdown.
- **An enroll button disabled with no reason** - prevention: when acres overlap or eligibility fails, the reason and the conflicting contract are written beside it; recovery: the link opens the existing contract.
- **A deadline that looks cleared but is not filed** - prevention: the deadline card distinguishes `prepared` from `filed` and only a filing receipt clears it; recovery: a late report can be reopened with the FSA office.

## Emotional experience and pacing

- **Before:** curiosity - land that pays without a combine.
- **During:** responsible paperwork with real stakes and a clear calendar.
- **After:** quiet pride when the payment posts and the cover is alive.
- **Peak and ending:** the first annual payment is the peak; the year-end NAV and ledger line is the ending.

## Juice and feedback moments

- **Contract signed** (level 2): the contract card appears with the payment calendar; reduced motion: instant card; sound: none.
- **Annual payment posts** (level 3): the inbox card and ledger line appear together with the amount per acre; reduced motion: instant values; sound: none.
- **Deadline approaching** (level 1): the countdown card turns urgent in text; reduced motion: same; sound: none.

## Open questions

- Should the first contract be short enough to finish before the strip can be farmed again?
- Is the decision card more useful with a recommended summary or with none at all?
- How much of the FSA-style paperwork is teaching and how much is friction?

## Acceptance criteria

- [ ] A student can lease or buy the strip, enroll, file and receive a payment without reading JSON or a tool name.
- [ ] Eligibility, the filing deadline and the payment estimate are visible before the player commits.
- [ ] Early exit shows the clawback before the player confirms.
- [ ] A duplicate enrollment is refused with a plain reason and a link to the existing contract.
- [ ] The annual payment appears in the inbox, journal and ledger and can be inspected.
- [ ] Selling the strip removes it from NAV exactly once.
- [ ] The strip can be farmed after the term ends.
- [ ] The enroll and filing dialogs share one shell, and no program code, parcel id or tool name appears where the practice name and acres work.
- [ ] The practice picker names each practice, its rate and term; acres are bounded to eligibility; the annual amount is labelled `est.` until settled.
- [ ] Enrollment and filing each end in a receipt, and `prepared` is visibly different from `filed`.
- [ ] The decision card stacks at 360 px with no overflow, axe is clean for serious/critical, and a test names "an overlapping enrollment is refused with a link to the existing contract".

## Core dependencies (out of scope)

- Exact CRP payment rates, practice rules, eligibility flags and the FSA calendar are engine/catalog truth.
- Soil-quality NAV adjustment, rent-band multipliers and auction bids are engine math.
- Annual payment posting and the NAV bucket live server-side; the UI can only display what the engine settles.
