# Unsellable output disposal and liability - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/08-unsellable-output-disposal-and-liability.md`. Focus: what a player does with output that cannot be sold, gifted or fed - and how the liability stays visible until it is settled.

## Player fantasy

You want to handle the bad outcome like a responsible farmer: the condemned carcass, the spoiled load, the spill. No pretending it is food, no quiet donation, no vanished fee. You want the disposal to be sober work with a receipt, and the liability to close only when it is actually paid.

## Goals

- **Unsound is unsound:** a condemned, held or unsafe lot is blocked at cash sale, donation, neighbour sale, feed and processing alike.
- **Disposal is a real choice:** render, compost, bury and removal each show their cost, their time and their effect on predation or disease.
- **Liability is visible:** waste duty, notice fines, spill penalties, pollution riders and uncovered obligations appear as they accrue, under their caps.
- **Insurance is bounded:** notice window, coinsurance and deductible are shown before a claim is assumed, and a payout is capped and once-only.
- **Standing is affected:** an inspection or spill can lower standing, and the card says so.
- **No cash mint:** disposal never creates NAV credit or a sale value for the unsound output.
- **Year memory:** unsound grades, holds, claim keys and liabilities survive the boundary.

## Where it appears

- **Guided Farm:** the Disposal desk, the food-safety card, the waste and dead-stock card, the donation counter, the insurance card and the Settlement desk.
- **Manual:** the waste, donation, insurance and processing tool groups with lot and carcass pickers - brief.
- **AI cockpit:** the refusal codes, the disposal calls and the liability postings with their ids - brief.

## Core loop

1. **Notice** an unsound lot, an uncollected carcass, a spill or a notice to comply.
2. **Choose** disposal, compliance, donation of genuinely sound surplus, or an insurance claim.
3. **Confirm** the cost, the time and the liability that remains after the action.
4. **See** the receipt, the reduced liability and the standing or inspection result.
5. **Reconcile** the remaining obligation at the Settlement desk.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View safety status | Food-safety card | Lot or herd | Full hold, residue, traceability and soundness |
| Dispose carcass | Dead-stock card | Method | Ends the deadline; the duty and history remain |
| Dispose lot | Disposal card | Lot, method | Removes the lot with a fee and no sale value |
| Report spill | Spill card | Site, volume | Starts the duty and the standing review |
| Comply with notice | Notice card | Listed requirement | Clears the notice; the posted fine remains |
| Donate surplus | Donation counter | Lot, counterparty | Gifts only a sound lot, within the daily cap |
| Claim insurance | Insurance card | Policy, loss | Pays only inside the notice window and cap |
| Pay obligation | Settlement desk | Amount | Settles the liability once |
| Choose disposal method | Disposal card | Item, method picker with fee, duration and liability left on each row | Preselects the lawful default and keeps the remaining liability visible |
| Open liability source | Liability card | Obligation picker with source record and posted day | Jumps to the event that created the debt; no raw posting id is shown |

## Screens and panels

- **Unsound lot card:** grade, hold, residue, traceability, source and the outlets that refuse it.
- **Disposal card:** methods with cost, duration, predation or disease effect and the liability left after each.
- **Waste duty ledger:** each duty kind, its due event, its posted cost and the nightly accrual against its cap.
- **Spill card:** location, reportable state, penalty, pollution rider and the water or soil ids reached.
- **Notice-to-comply card:** requirement, deadline, fine if missed and the compliance action.
- **Donation counter:** daily intake against the cap, the transfer id and a plain "sound lots only" rule.
- **Insurance card:** coverage, notice window, coinsurance, deductible and the claim state.
- **Liability card:** every open obligation with its source record and its settlement action.
- **Empty state:** "No unsellable output today. Spoiled lots, dead stock and notices appear here."

## Feedback and consequences

- **Before commitment:** the disposal fee, the time, the standing effect and the liability that will remain.
- **After commitment:** the receipt, the removed quantity and the updated liability line.
- **Never hide:** a refusal at donation, an accrued fine, a pollution rider, a voided claim or an unpaid obligation.
- **No celebration:** a condemned animal or spoiled lot never produces a reward sound or a value gain.
- **Duplicate attempts:** "This disposal was already recorded. The carcass is removed once."
- **Unavailable numbers:** if a duty has no published cost, the card says "not published" instead of a placeholder.
- **The deal before you commit:** the disposal or claim dialog shows the item, the method, the fee, the time, the standing effect and the liability that remains after - with the uninsured part labelled.
- **Receipt in the dialog:** the disposal receipt stays in the dialog with the method, the quantity removed, the fee posted, the liability before and after and the history kept, plus "Dispose another" and "Done".

## Progression and unlocks

- **New player:** one spoiled lot and one simple disposal.
- **Mid game:** dead stock, a spill and a notice to comply.
- **Later:** insurance, a pollution rider and an uncovered obligation at the year end.
- **Mastery:** the player budgets for disposal and keeps liabilities from surprising the NAV.

## Failure and recovery

- "This lot is unsound. Food bank, neighbour sale and feed will refuse it." -> Dispose through a lawful method.
- "The carcass has passed its deadline. The duty accrues each night under its cap." -> Arrange collection.
- "The notice to comply has passed. A fine posted once for this notice." -> Comply and pay.
- "The spill reached a watercourse. A pollution rider is active." -> Follow the remediation steps.
- "The insurance notice window has closed. The claim is void." -> Record the loss as an obligation.
- "The food bank's daily intake is full. The donation was not accepted." -> Try tomorrow or another counterparty.
- Every refusal keeps the lot selected and names the lawful next step.

## Workers and automation

- Rendering, collection and removal are booked jobs; the card shows the scheduled day and the crew.
- Compliance tasks are owner work orders; skipping one leaves the notice running.
- Automation cannot donate or process an unsound lot; it re-checks the same gate at execution.

## Accessibility and comfort

- Keyboard path: Disposal desk -> item -> method -> confirm.
- Unsound, held and refused states are icon plus text plus the reason, never color alone.
- Costs are dollars and cents with their unit (per head, per load, nightly); totals are tabular.
- Reduced motion: the liability line updates as a number, with no flashing on a spill.
- Plain words for "condemned", "render", "coinsurance", "pollution rider" and "uncovered obligation" with first-use tooltips.
- At 360 px the disposal methods stack as one card per method with its fee and remaining liability; no horizontal scroll.
- Method options and Pay obligation are at least 44 px, and axe reports no serious or critical violations with the disposal card and the insurance claim open.

## Player mental model and learnability

- **Prerequisites:** unsafe output cannot be sold as food, disposal costs money, and ignoring a duty makes it larger.
- **Likely misconception:** "Donating it is a free way to get rid of it." The correction: the food bank uses the same soundness gate as the cash buyer.
- **First success:** disposing of one spoiled lot and seeing the liability close cleanly.
- **Teaching order:** lot refusal -> donation refusal -> disposal methods -> dead-stock deadline -> spill and notice -> insurance -> uncovered obligation -> year carryover.
- **Safe practice:** practice mode with a small spoiled lot and a visible liability cap.

## Usability risks

- **An unsound lot is gifted or fed** - prevention: the donation and feed cards show the same refusal code as the sale; recovery: the lot stays selected with the lawful disposal.
- **Disposal is assumed to clear the liability** - prevention: the disposal card lists what remains; recovery: the liability card links to the source.
- **Insurance is assumed to cover the loss** - prevention: the notice window, coinsurance and cap are shown before the claim; recovery: the voided state and the remaining obligation.
- **Trust risk: a liability appears with no source** - prevention: every obligation row links to the event that created it; recovery: the Settlement desk shows the posting id.
- **A cheaper method is picked without seeing the liability it leaves** - prevention: each method row shows the remaining liability, not only the fee; recovery: the liability card keeps the residual and links back to the record.
- **A claim is assumed filed because the dialog closed** - prevention: the insurance card shows the claim state (filed, paid, void) with its notice-window date; recovery: a voided claim names the obligation that remains.

## Emotional experience and pacing

- **Before:** a grim kind of responsibility.
- **During:** the sober work of choosing a method, reporting a spill, complying with a notice.
- **After:** relief when the liability closes; resolve when an obligation carries.
- **Peak and ending:** the peak is a clean disposal receipt with nothing hidden; the ending is the liability card at zero or the honest residual. Remove any feeling of reward for the loss.

## Juice and feedback moments

- **Disposal completes** (level 2): the item leaves the card and the receipt settles, subdued rather than cheerful; reduced motion: static receipt; sound: a low, quiet tone, opt-in.
- **Spill reported** (level 2): the spill card settles on the contained area and the rider state; reduced motion: final numbers; sound: one serious note, opt-in.
- **Insurance pays** (level 2): the indemnity line posts with its cap and deductible; reduced motion: final line; sound: a neutral chime, opt-in.
- **Liability clears** (level 2): the obligation row settles to zero; reduced motion: final value; sound: one soft ledger click, opt-in.

## Open questions

- Should the player ever be allowed to choose a cheaper but riskier disposal method?
- How much of the pollution chain should be shown before the player commits?
- Is insurance best taught before or after the first uninsured loss?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Donation, neighbour sale, feed and processing refuse an unsound lot with the same reason.
- [ ] Disposal is once-only and never creates sale value or NAV credit.
- [ ] Waste duty and fines accrue under their published caps and post once per event.
- [ ] An insurance claim shows its notice window, cap and deductible before it is assumed.
- [ ] Unsound grades, holds, claim keys and liabilities survive the year boundary.
- [ ] Disposal methods are pickers with fee, duration and remaining liability on each row; no raw method or posting id appears.
- [ ] The insurance claim shows notice window, coinsurance, deductible and cap before it is assumed, and the receipt shows the payout actually posted.
- [ ] The payment amount is bounded to the outstanding obligation and defaults to the full balance.
- [ ] The disposal card and claim dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A refused donation keeps the lot selected with the lawful next step and the same refusal code as the cash buyer.

## Core dependencies (out of scope)

- Soundness grades, hold rules and food-safety codes are engine truth.
- Disposal methods, waste duty, fine caps and inspection outcomes are engine rules.
- Insurance coverage, notice windows and indemnity caps are engine and catalog truth.
- Settlement, obligations and NAV are engine postings; the UI displays them and never recomputes them.
