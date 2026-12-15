# Certification auditor - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-19-certification-auditor.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You want the premium label: organic, grass-fed, pollinator-friendly. But the label comes with years of transition, a per-acre cost and the constant chance that an auditor shows up unannounced. You keep records like a professional, survive the inspection, and finally sell into the certified price.

## Goals

- Let the player compare six certification programs, enroll, carry a transition timeline, maintain records and sell certified.
- Make the audit honest: audits are seeded and unannounced, not bookable. There is no "hire inspector" button, and the UI should say so plainly.
- Teach record discipline: incomplete records fail an audit.
- Make false claims costly: selling a premium without a valid certificate triggers suspension, not quiet profit.
- Provide a real recovery path: suspension, explanation, reinstatement.

## Where it appears

- **Guided Farm:** Records -> Certification office; six program cards; transition timeline; records binder; audit notice banner; audit result card; suspension banner with "Reinstate"; certified-sale badge at market outlets.
- **Manual:** certification enrollment and `reinstate certification` tools; program detail; records checklist; audit status; certified sale resolution in market channels.
- **AI cockpit:** the trace shows the agent comparing programs, enrolling, maintaining records, responding to a seeded audit, and selling certified. A decision line records the transition and audit risk.

## Core loop

1. **Notice** - a market card shows a premium price for certified goods, or a program deadline appears.
2. **Compare** - open the certification office: transition years, per-acre cost, price premium and audit probability for each program.
3. **Enroll** - choose a program and pay the per-acre cost; a transition timeline starts.
4. **Keep records** - the binder lists the required records and flags gaps before an audit can.
5. **Audit** - an unannounced notice arrives; records are checked; pass or fail.
6. **Sell or recover** - sell at the certified premium, or if suspended, fix the cause and reinstate.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Compare programs | Certification office | - | Six cards with years, cost, premium, audit risk |
| Enroll | Program card | Program, acres | Posts per-acre cost; starts transition |
| View transition | Program card | - | Years completed / remaining |
| Open records binder | Program card | - | Required records and gaps |
| Attach record | Binder row | Record | Completes a row; updates audit readiness |
| View audit status | Banner / office | - | Pending, passed, failed |
| Reinstate | Suspension banner | Explanation, fix | Attempts to restore certification |
| Sell certified | Market outlet | Lot, cert | Earns the premium if valid |
| Leave program | Program card | Confirmation | Ends enrollment; premium stops |

- **Enrollment form:** program is a picker of the six named programs (never a program id); acres is a bounded integer defaulted to the eligible acres on the farm, with the per-acre cost x acres shown live as a dollar total before enrolling.
- **Pickers over ids:** binder rows, lots and programs are chosen by their human names; a certificate or lot id appears only beside the product name or in a hover title.
- **Units and honesty:** cost and premium are dollars per acre and per lot with units; "audit chance" and "premium" are always labelled as percentages - never a bare "20%".

## Screens and panels

- **Program cards (six):** Organic (3-year transition, 25% audit chance, 18% premium, $30/acre), Organic transition (0 years, 35%, 9%, $15), Welfare certified (1 year, 20%, 8%, $15), Grass-fed (1 year, 20%, 10%, $12), Local CSA (0 years, 10%, 12%, $8), Pollinator-friendly (2 years, 15%, 6%, $10). Each card shows the trade-off in a sentence.
- **Transition timeline:** years as filled markers, with "certified from Year 3" text.
- **Records binder:** grouped checklist rows (production, input, sales, habitat) with attached/missing status and a readiness score.
- **Audit notice:** an unannounced banner - "A certification audit may occur this year" before, and "Audit today" when it fires - with a note explaining audits are random, not booked.
- **Audit result:** checks passed/failed, the record that failed and the consequence.
- **Suspension banner:** the reason ("Premium claimed on an incomplete certificate"), the fix and a "Reinstate" button.
- **Market certified badge:** the price card shows the base price and the certified premium separately.

## Feedback and consequences

- **Before enrolling:** a season estimate - cost per acre, expected premium, years to certification and the audit risk in plain language.
- **After enrolling:** cost posts, the transition marker starts, and the program card shows the next milestone.
- **Before an audit:** readiness score and the missing records (the audit itself is unannounced, but readiness is visible).
- **After an audit:** pass or fail with the exact record gap and the status change.
- **False claim:** a sale at a premium with an invalid certificate is caught, the premium is reversed or penalised, and the program is suspended with an explanation.
- The premium is paid only through the certified sale path, never by the label alone.
- **Enrollment receipt:** enrolling ends in an in-dialog receipt - program, acres, the posted per-acre cost, the transition start and the next milestone - with "View program" and "Done".
- **Deal before commitment:** the enroll preview shows per-acre cost x acres, cash after, years to certification, expected premium and audit chance in plain words, before the player pays.

## Progression and unlocks

- Unlocks after the first harvest or when a certified buyer appears.
- First task: enroll in a short-transition program (Local CSA or Organic transition) and sell one certified lot.
- Later layers: long transitions (organic, pollinator-friendly) that carry memory across years, audit recovery and reinstate, and juggling multiple programs.
- Complexity grows with program commitments, not with paperwork forms.

## Failure and recovery

- **Incomplete records:** the audit fails with the exact missing record and a path to fix it; the binder shows what to attach.
- **False claim:** suspension with a clear reason and a reinstatement flow that requires the premium to be corrected.
- **Audit failure:** status drops, the premium is paused, and the recovery steps are listed.
- **Wrong phase / no cash:** specific copy; enrollment stays available when conditions change.
- **Duplicate enrollment:** "Already enrolled in this program" with the program link.
- **No bookable inspector:** the office explains "Audits are scheduled by the certifier at random; you can't book an inspection" instead of showing a disabled mystery button.

## Workers and automation

- No crew or machine is bound; certification is records and market access. The panel says so.
- The certifier is a counterparty; the relationship/standing is shown if it exists, and the audit probability is stated.
- The plan queue can chain "attach records -> sell certified lot" with a readiness preview.
- In AI mode the agent may enroll or reinstate; the cockpit shows the transition math and audit risk behind the decision.

## Accessibility and comfort

- Program comparison is a real table with row and column headers, sortable by keyboard.
- Premium and cost are shown in dollars; percentages are labelled "premium" or "audit chance".
- Transition years use text ("Year 2 of 3") beside markers.
- Audit and suspension banners are announced; reinstatement confirmation is a clear dialog.
- Reduced motion removes badge sparkle; the certified stamp remains as text.
- Records binder rows are checkbox-style with attached/missing text.
- The comparison table and the enroll dialog are fully keyboard operable; the enroll dialog opens focused on the program picker, Escape closes with a discard guard, and focus returns to the program card.
- At 360 px the six program cards and the binder rows stack in one column with no horizontal overflow; the program table scrolls as a labelled region rather than forcing page-wide overflow; row actions are 44 px targets.
- Axe reports no serious or critical violations on the office with the enroll dialog and the reinstatement dialog open; the "Reinstate" button's name matches its visible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a premium price can exist for certified goods and can keep simple records in a binder.
- **Likely misconception:** "I can book the inspector when I'm ready." Audits are seeded and unannounced, and the office says so plainly instead of showing a disabled mystery button.
- **First success:** enroll in a short-transition program such as Local CSA, complete the binder rows, and sell one certified lot at the premium.
- **Teaching order:** compare the six programs, enroll, keep records, meet an audit, then sell certified or reinstate.
- **Safe practice:** the records binder shows readiness and gaps before an audit can, so a student can prepare without risk.

## Usability risks

- **Claiming the premium without a valid certificate** - prevention: the market badge shows base price and certified premium separately, and the sale path checks the certificate; recovery: a false claim triggers suspension with the reason and a fix-and-explain reinstatement flow.
- **Failing an audit from a missing record** - prevention: the binder flags gaps and shows a readiness score; recovery: the audit result names the exact record that failed and where to attach it.
- **Assuming transition is instant** - prevention: the transition timeline shows years completed and remaining ("Year 2 of 3"); recovery: the program card shows the next milestone.
- **Hunting for an inspector to hire** - prevention: the office copy explains audits are scheduled at random by the certifier; recovery: no dead-end button exists to mislead.
- **A greyed-out "Reinstate" with no reason** - prevention: the button's disabled state carries the reason in text ("correct the premium claim first") and the fix list; recovery: the reinstatement dialog states what was wrong and what will be checked.
- **Audit chance read as a guarantee** - prevention: the percentage is labelled "audit chance - a possibility, not a schedule"; recovery: the audit notice repeats that it is random when it fires.

## Emotional experience and pacing

- **Before:** ambition - the premium label looks worth the paperwork.
- **During:** discipline, keeping records and waiting out a multi-year transition.
- **After:** reward at a certified sale, or accountability after a failed audit with a recovery path.
- **Peak and ending:** the unannounced audit result is the peak; the certified sale badge is the ending. Remove the feeling that certification is paperwork for its own sake.

## Juice and feedback moments

- **Transition marker advances** (level 1): the year marker fills with "Year 2 of 3" text; reduced motion: same text; sound: none.
- **Records binder row attached** (level 1): the readiness score ticks up; reduced motion: same count; sound: none.
- **Audit result** (level 3): the card resolves to passed or failed with the exact gap; reduced motion: final state; sound: soft chime for pass, none for fail.
- **Certified sale** (level 2): the premium line appears beside the base price on the ticket; reduced motion: static line; sound: register chime, opt-in.

## Open questions

- Do students understand why Organic takes three years while Local CSA takes none?
- Is the audit probability understandable as a chance, or does it need a plain-language range?
- Should the binder be pre-filled from farm records, or is attaching each record a useful lesson?

## Acceptance criteria

- [ ] A student can compare programs and explain why one takes longer but pays more.
- [ ] Enrolling posts the per-acre cost once and starts a visible transition.
- [ ] There is no bookable inspector, and the UI explains seeded audits honestly.
- [ ] An incomplete record visibly fails an audit with the exact gap.
- [ ] A false premium claim leads to suspension, not silent cash.
- [ ] Reinstatement is possible through a clear fix-and-explain flow.
- [ ] A certified sale pays the premium only with a valid certificate.
- [ ] Transition memory persists across years for long programs.
- [ ] No raw tool name, program id or JSON appears on the office; programs and records have human names.
- [ ] The enroll form picks a named program and bounds acres, showing the per-acre cost x acres before payment.
- [ ] Percentages are always labelled "premium" or "audit chance", and money always carries a unit.
- [ ] The audit result card shows the exact record gap and the readiness score it was checked against.
- [ ] A 360 px render of the office has no horizontal overflow, and axe reports no serious or critical violations with the enroll dialog open.

## Core dependencies (out of scope)

- Audit randomness, premium market depth and the certification state machine are engine-owned. The UX surfaces their results.
- A bookable inspector interaction would require core/registry work; this prompt deliberately presents seeded audits instead.
- Whether the Local CSA program needs an outlet flag is a core/market question; the UI reflects the configured outlets.
- Detailed certification standards and record schemas are compliance content; the binder reads what exists.
