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

## Acceptance criteria

- [ ] A student can enroll habitat acres and see the unit, rate, term and fee without reading JSON or a tool name.
- [ ] Habitat practice and fresh remote-sensing evidence are required and shown as real records.
- [ ] The five-year term and early-exit clawback are explained before enrollment.
- [ ] A stacking conflict with carbon or water quality is blocked and explained.
- [ ] A pollinator-certification overlap is surfaced as its own decision, not hidden inside a generic conflict.
- [ ] Payment posts once per acre-year and the NAV change is visible.
- [ ] The habitat strip is visible on the map and in text form.
- [ ] Contract, imagery history and payments survive the year boundary and are inspectable.

## Core dependencies (out of scope)

- Credit rates, imagery freshness rules, evidence resolution, uncertainty, clawback percentages, NAV valuation and multi-year accounting are engine-owned.
- Remote-sensing evidence generation and the habitat interpretation of intercropping/refuge practices belong to the crop and imagery systems; the UI reports what they provide.
- Certification overlap rules are shared with the certification system; the UI explains the outcome but does not invent the rule.
