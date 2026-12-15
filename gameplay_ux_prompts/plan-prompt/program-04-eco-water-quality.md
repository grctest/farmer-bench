# Water-quality ecosystem program - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-04-eco-water-quality.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"Cleaner water downstream starts with how I manage nutrients here." The player turns careful nitrogen stewardship - soil tests, planned applications, no waste - into a water-quality credit, and learns that the credit is measured in pounds of nitrogen reduced, not in vague good intentions.

## Goals

- Let the player enroll nutrient-management acres in the water-quality program, with the practice, eligible crops, contract term and per-acre fee clear before committing.
- Anchor the claim to a real soil test: the player samples, waits for the lab, and the measured nitrate is the evidence - a typed-in claim is never enough.
- Teach the unit: credits are `lb-N-reduced` per acre-year, and the payment panel converts them to dollars at the published rate.
- Show the three-year permanence term and what leaving early would cost.
- Prevent stacking the same acre-year under carbon or biodiversity credits.
- Reward the stewardship story: less nitrogen lost, same or better crop, a real payment.

## Where it appears

- **Guided Farm:** an Ecosystem card focused on water quality when the farm has a field with a nutrient-management record; a "Your nitrogen balance" summary; the enrollment wizard; a soil-test evidence chip; the contract timeline.
- **Manual:** Records → Programs → Ecosystem hub → Water quality; field detail → Nutrients + Ecosystem tabs; the soil-test panel; the ledger receipt.
- **AI cockpit:** the trace shows the model reading eligibility, ordering a soil test, waiting for the result, filing it as evidence, then enrolling or verifying - with rejections spelled out.

## Core loop

1. **Notice** - the card names the practice (`nutrient management`), the crops it covers, the unit and the rate, and whether the field already has a usable soil test.
2. **Prepare** - if the soil test is missing or stale, the player orders one (composites, cost, turnaround date) or logs the nutrient-management practice.
3. **Choose** - open the enrollment wizard: acres, fee, term (three years, or the short-term option if offered), expected credit, stacking check.
4. **Confirm** - enroll. The contract and its permanence term appear.
5. **Prove and get paid** - when the soil-test evidence is available and the practice is recorded, verify credits. The payment posts once in `lb-N-reduced`, the receipt converts to dollars, and the value lands in NAV.
6. **Stay honest** - the timeline tracks years remaining; an exit preview shows the clawback before the player can confirm.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check eligibility | Water-quality card | Field | Eligible / ineligible with the practice or crop reason |
| Order soil test | Field → Soil test panel | Field, composite count | Cost posted; result promised on a business-day date |
| Log nutrient-management practice | Field operations | Field, practice, day | Practice evidence recorded |
| Enroll | Enrollment wizard | Field, term, confirmation | Fee posted once; dated contract |
| Submit evidence | Evidence drawer | Soil-test record | Evidence attached to this program year |
| Verify credits | Contract detail | None | Credits issued in `lb-N-reduced` or a specific rejection |
| View payment | Receipt | None | Units, rate, fee, net dollars, NAV effect |
| Exit early | Contract detail → Exit | Confirmation | Clawback preview, then a ledger line if confirmed |

- The soil-test order form is a field picker plus a composite-count stepper (1-15, default from the lab's minimum), a read-only "cost" and "result by" date line with the unit chip "$" and a business-day label; the enrollment wizard uses an eligible-field picker, a term select and a fee total that updates as acres change; there is no nitrate input anywhere.

## Screens and panels

- **Water-quality card:** practice badge, eligible-crop list, measurement badge ("soil test"), unit ("lb-N-reduced / acre-year"), published rate, three-year term note, per-acre fee, my acres and my credits.
- **Enrollment wizard:** eligible-field picker, acres, fee total, term choice, stacking check result, and a plain-language permanence paragraph.
- **Soil-test evidence chip:** fresh / aging / stale / missing, with the sample date, the result day and a link to the lab panel. Freshness decays with time, so an old test is visibly weaker.
- **Contract detail:** status, acre-years, evidence history, verification history, payments, clawback projection, and the year-by-year timeline.
- **Payment receipt:** `lb-N-reduced` credited × published rate, gross dollars, registry fee, net, and "counted in NAV: yes/no".
- **Stacking panel:** any other ecosystem claim on the same field-year, with a conflict explanation.

## Feedback and consequences

- **Before commitment:** fee in dollars, credit estimate with a "depends on measured soil nitrate and freshness" caveat, term length, clawback rule, and the stacking result.
- **After commitment:** journal line for the fee, contract entry, reminder when the soil-test evidence expires.
- **Before verify:** "Evidence ready: soil test from day 132 (fresh). Practice recorded: yes." or the exact missing item.
- **After payment:** a receipt and a NAV delta; the credit is shown in both units and dollars.
- **Warnings:** no nutrient-management practice, soil test missing/stale, test sampled under bad conditions, duplicate enrollment, stacking conflict, contract expired.
- **The deal before the trigger:** the wizard's final step repeats acres, per-acre fee total, term, expected `lb-N-reduced` with the "depends on measured soil nitrate and freshness" caveat, stacking result and clawback rule in one block before confirm, with the credit labelled "estimate until verified".
- **In-dialog receipt:** enrollment ends in a receipt stage (dated contract, fee posted, soil-test expiry reminder, "Do another" / "Done"); the verify result is a receipt in both units and dollars with gross, registry fee, net and the NAV delta, announced as a live region.

## Progression and unlocks

- Appears after the first nutrient-management or manure-application record on a field.
- First task: get a soil test and enroll one field.
- Later layers: multiple fields, choosing between carbon, water and biodiversity for the same acres, managing a three-year term across seasons, and reading freshness before it expires.
- Teaching beat: "same nitrogen, counted once" - the recommendation and the credit must visibly share one source.

## Failure and recovery

- **No eligible practice:** "This program needs a recorded nutrient-management practice. Log the application or management record first."
- **Missing or stale test:** the evidence chip names the sample date and expiry, with "Order a soil test" as the next action.
- **Test voids nitrate:** "This sample was taken within 28 days of fertilizer or manure, or after heavy rain, so nitrate cannot be used. Wait and resample."
- **Duplicate enrollment:** link to the existing contract; no second fee.
- **Stacking conflict:** "This acre-year already earns a carbon or biodiversity credit." with the other contract shown.
- **Clawback:** persistent banner with the amount and reason; the ledger line stays visible.
- Every rejection is specific and non-destructive.

## Workers and automation

- Soil sampling consumes owner/crew hours; the crew panel shows who is sampling and when.
- The practice record is a field duty; the plan queue can chain "sample → wait → file → verify" with the waiting day shown.
- In the AI cockpit, the model's soil-test read and evidence filing are visible, including whether it waited for the turnaround instead of claiming early.

## Accessibility and comfort

- Units are always labelled: `lb-N-reduced`, acres, dollars; numbers use tabular figures.
- Freshness is shown as a bar plus text ("fresh, sampled 12 days ago"), never colour alone.
- The contract timeline is a text list with year labels.
- Dialogs trap focus and return it; the payment receipt is announced.
- Reduced motion removes progress animations but not the status changes.
- The wizard and soil-test panel are keyboard-complete in order field -> composite count -> order/enroll, the freshness chip's bar has a text equivalent ("fresh, sampled 12 days ago") readable by a screen reader, and Escape closes with a discard guard and focus returned to the opening card.
- At 360 px the freshness chip, unit lines and receipt stack with no horizontal overflow, chips and rows are 44 px, and axe is clean on the card, the wizard and the receipt; visible labels and accessible names match ("Order soil test", "Verify credits").

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer supplies nitrogen, that a soil test measures nitrate, and that a field is measured in acres.
- **Likely misconception:** a typed-in claim is evidence. The flow must show sampling, the lab wait and a measured nitrate result - no nitrate input field exists.
- **First success:** order a soil test, read the nitrate credit, enrol one field, verify, and see `lb-N-reduced` converted to dollars on the receipt.
- **Teaching order:** the nutrient-management practice, the soil test, the credit unit, the three-year term, stacking, then payment.
- **Safe practice:** the first test is on a small field and the enrollment wizard shows the per-acre fee before the player confirms.

## Usability risks

- **Sampling right after fertilizer or heavy rain** - prevention: the soil-test panel states the 28-day and rain rules before the order; recovery: a voided-nitrate message with resample guidance.
- **Using a stale test** - prevention: the freshness chip decays visibly (fresh, aging, stale) with the sample date; recovery: order a new test from the chip.
- **Confusing pounds of N with dollars** - prevention: both units appear side by side on the receipt; recovery: the receipt reconciles `lb-N-reduced` x rate into net dollars.
- **Enrolling an acre-year that already earns a carbon or biodiversity credit** - prevention: the stacking panel checks at enrollment; recovery: the other contract is shown so the player can choose.
- **Verify disabled with no visible reason** - prevention: the readiness line names the exact missing item ("soil test missing - order one") beside the button; recovery: the chip links to the soil-test panel.
- **A missing nitrate reading read as zero credit** - prevention: the receipt shows "no usable test" rather than 0 lb-N-reduced when the test is void or absent; recovery: the panel offers resampling with the 28-day and rain rules.

## Emotional experience and pacing

- **Before:** curiosity about the "nitrogen balance" idea.
- **During:** patience while the lab runs, then clarity when the credit appears.
- **After:** satisfaction that stewardship paid; honesty when a test is void.
- **Peak and ending:** the payment receipt in both units and dollars is the peak; the year-by-year contract timeline is the ending. Remove spreadsheet confusion.

## Juice and feedback moments

- **Soil-test result** (level 2): the analyte rows fill in and the nitrate credit chip appears with its age; reduced motion: instant values; sound: none.
- **Credits verified** (level 3): the credit counts into the receipt and converts to dollars in one line; reduced motion: final values; sound: soft chime, opt-in.
- **Freshness decay** (level 1): the chip slides from fresh to stale as days pass, with a text status; reduced motion: text only; sound: none.

## Open questions

- Is `lb-N-reduced` teachable on one screen, or does it need a worked example beside dollars?
- Should the 28-day sampling rule be a hard block or a warning with a reason?
- How much freshness decay is fair before a student feels punished for timing?

## Acceptance criteria

- [ ] A student can enroll a field and see the practice, unit, term and fee without reading JSON or a tool name.
- [ ] The soil-test evidence is real, dated and freshness-weighted in the UI.
- [ ] Credits are displayed in `lb-N-reduced` and converted to dollars on the receipt.
- [ ] The three-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or biodiversity is blocked and explained.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] A stale or invalid test is shown as such, and the next action is offered.
- [ ] Contract, evidence and payments survive the year boundary and are inspectable.
- [ ] No raw tool name, JSON or field id appears on the card, wizard or receipt; every number carries its unit (`lb-N-reduced`, acres, $).
- [ ] The wizard previews acres, fee total, term, expected credit with its caveat, stacking result and clawback rule before confirm.
- [ ] Ordering a test and verifying credits each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] There is no nitrate input field; the freshness chip's bar has a text equivalent and a void test reads "no usable test", not zero.
- [ ] At 360 px the card and wizard have no horizontal overflow, targets are 44 px, axe is clean, and a test names the 28-day sampling rule path.

## Core dependencies (out of scope)

- Credit rate per unit, measurement uncertainty, freshness weighting, evidence resolution, clawback percentages, NAV valuation and multi-year accounting are engine-owned.
- Soil-test turnaround randomness, composite counts and sampling-condition rules come from the precision-agronomy systems; the UI reports them.
- The catalog's exact practice, crop and term definitions are content; the UI reads them and never hard-codes a program.
