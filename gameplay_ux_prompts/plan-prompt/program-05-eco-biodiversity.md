# Biodiversity ecosystem program - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-05-eco-biodiversity.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I set aside a strip for habitat and the farm gives something back." The player watches a habitat strip become a five-year biodiversity credit, verified from imagery rather than paperwork, and has to decide whether the long commitment is worth it - while keeping it from colliding with the pollinator certification they already hold.

## Goals

- Let the player enroll habitat-strip acres in the biodiversity program with the practice, eligible crops, contract term, per-acre fee and `habitat-acre-year` unit explained up front.
- Make verification visual and honest: remote-sensing imagery - fresh imagery from the satellite - is the evidence, and freshness matters.
- Teach the five-year permanence term (the longest of the three ecosystem programs) and what an early exit would cost.
- Prevent the same acre-year from earning carbon or water-quality credits, and warn clearly when a pollinator-friendly certification already occupies the same ground.
- Let the habitat strip be a real place on the farm map that the player can see, expand or retire.

## Where it appears

- **Guided Farm:** an Ecosystems card featuring biodiversity when the farm has set-aside or intercropped habitat; a habitat-strip chip on the farm map; the enrollment wizard; an imagery-freshness chip; the five-year timeline.
- **Manual:** Records → Programs → Ecosystem → Biodiversity; field detail → Habitat + Ecosystem tabs; More Tools entries for enrollment, imagery evidence and verification; the ledger receipt.
- **AI cockpit:** the trace shows the model checking the habitat practice, waiting for fresh imagery, filing evidence and verifying - or rejecting with the reason and the enabling step.

## Core loop

1. **Notice** - the Biodiversity card shows eligible habitat acres, the `habitat-acre-year` unit, the rate and the five-year term.
2. **Prepare** - confirm the habitat strip exists on the field (intercropping, refuge or set-aside) and that fresh imagery is available.
3. **Choose** - open the wizard: acres, published fee, term choice, expected credits, stacking check, certification collision check.
4. **Confirm** - enroll; the contract starts and the timeline fills year one.
5. **Prove and get paid** - when imagery is fresh, verify. The payment posts once in `habitat-acre-year`, the receipt shows the dollars, and NAV updates.
6. **Live with the term** - the timeline shows years remaining; the exit preview shows the clawback; at the end the contract expires and can be renewed.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open habitat map | Field card → Habitat | Field | Strip location, acres, practice history |
| Check eligibility | Biodiversity card | Field | Eligible / ineligible with the exact reason |
| Enroll | Wizard | Field, term, confirmation | Fee posted; five-year (or short-term) contract dated |
| Request/refresh imagery | Evidence drawer | Field | Fresh remote-sensing evidence for the program year |
| Submit evidence | Evidence drawer | Imagery record | Checklist updates |
| Verify credits | Contract detail | None | Credits issued or a specific rejection |
| View payment | Receipt | None | `habitat-acre-year` units, rate, fee, net, NAV |
| Exit early | Contract detail → Exit | Confirmation | Clawback preview, then a ledger line if confirmed |

- The wizard uses an eligible-field picker with habitat acres per row, a term select (short-term vs five-year), a read-only fee total and stacking/certification result rows; the imagery refresh action is a single button with the capture date and age shown as text ("captured day 140, 6 days old"), and the exit form shows the clawback as read-only text.

## Screens and panels

- **Biodiversity card:** practice badge ("habitat strip"), eligible crops, measurement badge ("remote sensing"), unit, rate, five-year term note, per-acre fee, my habitat acres, my credits.
- **Habitat map overlay:** the strip drawn on the field rectangle with a legend; hovering shows acres, years enrolled and contract status.
- **Enrollment wizard:** eligible fields, acres, fee total, term selector, a stacking check row, and a certification collision row ("You hold pollinator-friendly certification on this ground - this enrollment may conflict").
- **Contract detail:** status, acre-years, imagery evidence history (date, fresh/stale), verification history, payments, clawback projection, five-year timeline with the current year highlighted.
- **Payment receipt:** units × rate, gross, registry fee, net dollars, NAV effect.
- **Stacking and certification panel:** each overlapping claim or certification, with a one-line conflict explanation.

## Feedback and consequences

- **Before commitment:** acres, fee, expected credits, term, stacking/certification check, and the permanence rule ("Exiting in year 2 of 5 returns credits already paid").
- **After commitment:** fee journal line, contract entry, imagery reminder.
- **Before verify:** "Imagery fresh: yes (captured day 140). Habitat practice: recorded." or the missing item.
- **After payment:** receipt plus NAV delta; the credit is shown in units and dollars.
- **Warnings:** habitat practice not recorded, imagery stale, duplicate enrollment, ecosystem stacking conflict, pollinator-certification overlap, contract expired.
- **The deal before the trigger:** the wizard's final step repeats habitat acres, fee, expected `habitat-acre-year` credits, five-year term, stacking and certification results and the permanence sentence in one block before confirm, with the credit labelled "estimate until verified".
- **In-dialog receipt:** enrollment ends in a receipt stage (dated contract, fee posted, imagery reminder, "Do another" / "Done"); the verify result is a receipt with units, rate, registry fee, net dollars and the NAV delta, announced as a live region.

## Progression and unlocks

- Appears once the player has a habitat strip, refuge or intercropping record on a field.
- First task: enroll a strip and verify one year.
- Later layers: expanding habitat, comparing the short-term option to the five-year contract, managing certification overlaps, and deciding whether biodiversity is the best use of an acre-year versus carbon or water quality.
- Teaching beat: "habitat is a place, not a checkbox" - the map and the contract should agree.

## Failure and recovery

- **No habitat practice:** "This program needs a recorded habitat-strip practice on the field." with a link to where to create one.
- **Stale imagery:** "The latest imagery is older than the program accepts. Refresh imagery to verify." with the enabling action.
- **Duplicate enrollment:** link to the existing contract; no second fee.
- **Stacking conflict:** "This acre-year already earns a carbon or water-quality credit." with the other contract.
- **Pollinator certification overlap:** explain the conflict and offer "Keep certification" or "Enroll anyway if the rules allow", based on what the program says - never auto-decide.
- **Clawback on exit:** shown before confirmation, and as a ledger line with a reason afterwards.
- Every rejection is specific and leaves the farm intact.

## Workers and automation

- Establishing and maintaining the habitat strip is field work; the crew panel shows the duty and the field.
- Imagery evidence is a paperwork/data duty, not crew labour; the plan queue can stage "record habitat → refresh imagery → verify".
- In the AI cockpit, the model's imagery read and verification call are shown with their dates, so a stale-evidence claim is visible.

## Accessibility and comfort

- The habitat map has a text equivalent list of strips with acres and status.
- Units are labelled (`habitat-acre-year`, acres, dollars) and use tabular figures.
- Fresh/stale imagery is text plus icon plus colour.
- The five-year timeline is readable as a text list.
- Forms group fields with hints; errors attach to fields.
- Reduced motion stops the map's pulse animation; the overlay remains.
- The habitat overlay is decorative with a text-equivalent strip list (acres, years enrolled, status) as the keyboard path; Tab walks the list, Enter opens the contract, and Escape returns focus to the strip row.
- At 360 px the map overlay, wizard rows and receipt stack with no horizontal overflow, chips and rows are 44 px, and axe is clean on the map view, wizard and receipt; visible labels and accessible names match ("Refresh imagery", "Verify credits").

## Player mental model and learnability

- **Prerequisites:** the student knows what a habitat strip is and that remote-sensing imagery can serve as evidence.
- **Likely misconception:** a habitat checkbox is enough. The strip must exist on the map and fresh imagery is required, so the imagery-freshness chip must always show its capture date.
- **First success:** enrol one strip and verify one program year with fresh imagery, seeing `habitat-acre-year` units and the dollars on the receipt.
- **Teaching order:** the habitat place on the map, imagery freshness, the five-year term, certification overlap, then the payment.
- **Safe practice:** the habitat overlay can be inspected before enrolling, and the wizard states the five-year term before the confirm.

## Usability risks

- **Stale imagery at verify time** - prevention: the freshness chip with the capture date; recovery: a "Refresh imagery" action from the evidence drawer.
- **Pollinator certification colliding silently** - prevention: its own decision row in the wizard, separate from a generic stacking conflict; recovery: "Keep certification" or "Enroll anyway if the rules allow", never an auto-decision.
- **Not seeing the five-year commitment** - prevention: the term note and the timeline; recovery: the exit preview shows the clawback before any confirm.
- **Claiming the same acre-year twice** - prevention: the stacking panel at enrollment; recovery: the other contract is shown.
- **Stale imagery at verify time, with verify greyed out and no explanation** - prevention: the freshness chip shows the capture date and the verify button carries "imagery stale - refresh to verify"; recovery: Refresh imagery from the evidence drawer.
- **Habitat acres missing or unmeasured read as zero credits** - prevention: the card shows "habitat acres not recorded" instead of 0, and the credit line says "not yet measurable"; recovery: a link to record the strip.

## Emotional experience and pacing

- **Before:** stewardship and curiosity - what will the habitat become?
- **During:** a waiting beat for imagery, then a careful choice about the term.
- **After:** pride when the year verifies; fairness at the certification decision.
- **Peak and ending:** the first verified payment is the peak; the five-year timeline is the ending. Remove bureaucratic dread.

## Juice and feedback moments

- **Imagery captured** (level 2): the habitat overlay sharpens on the map with a freshness date; reduced motion: static overlay; sound: none.
- **Credits verified** (level 3): units tick into the receipt and the NAV chip updates; reduced motion: final values; sound: soft chime, opt-in.
- **Certification overlap** (level 1): the collision row appears with two plain options; reduced motion: same; sound: none.

## Open questions

- Does a five-year term make sense in a benchmark that may not run five seasons, or should the timeline compress?
- How do we make imagery feel real without pretending to have a satellite?
- Should a pollinator-friendly certification be a blocker or a trade-off the player weighs?

## Acceptance criteria

- [ ] A student can enroll habitat acres and see the unit, rate, term and fee without reading JSON or a tool name.
- [ ] Habitat practice and fresh remote-sensing evidence are required and shown as real records.
- [ ] The five-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or water quality is blocked and explained.
- [ ] A pollinator-certification overlap is surfaced as its own decision, not hidden inside a generic conflict.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] The habitat strip is visible on the map and in text form.
- [ ] Contract, imagery history and payments survive the year boundary and are inspectable.
- [ ] No raw tool name, JSON or field id appears on the map view, wizard or receipt; every number carries its unit (`habitat-acre-year`, acres, $).
- [ ] The wizard previews habitat acres, fee, expected credits, five-year term, stacking and certification results before confirm.
- [ ] Enrolling and verifying each end in a receipt stage with a next step, and the NAV delta is announced.
- [ ] Verify is never disabled without the reason and the capture date beside it; missing habitat reads "not recorded", never zero.
- [ ] The habitat overlay has a text equivalent and at 360 px no horizontal overflow; targets are 44 px, axe is clean, and a test names the certification-overlap decision.

## Core dependencies (out of scope)

- Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned.
- Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide.
- Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule.
