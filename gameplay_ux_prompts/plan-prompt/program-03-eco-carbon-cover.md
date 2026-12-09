# Carbon cover ecosystem program - gameplay UX prompt

> Adapted from `prompts/plan-prompt/program-03-eco-carbon-cover.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I planted cover crops to protect my soil, and now the carbon market pays me for it." The player feels like a steward whose good practice becomes a verified, multi-year income stream - as long as they keep the evidence and honour the contract.

## Goals

- Let the player enroll an eligible field in the carbon-cover program and understand the per-acre-year credit rate, the contract term, the enrollment fee and the registry fee before committing.
- Make verification evidence-based: the player must actually have the cover practice plus the program's required evidence (a current-year soil test, fresh imagery or filed practice records) before credits pay.
- Pay once per acre-year, show credit, fee and net cash on a receipt, and carry verified credit value into NAV without double counting.
- Teach permanence: leaving the contract early claws back money; the catalog may offer a one-year short-term contract so a single season can actually finish and be paid.
- Prevent double-dipping: the same acre-year cannot earn carbon plus water-quality or biodiversity credits.
- Be honest about uncertainty: the credit rate is reduced by measurement uncertainty and the card says so in plain words.

## Where it appears

- **Guided Farm:** an "Ecosystem income" card in the plan queue and in Holdings; an enrollment wizard; an evidence checklist with a "Verify credits" verb; a contract/permanence timeline; a payment receipt card.
- **Manual:** Records → Programs → Ecosystem hub with the carbon-cover row; field detail → Ecosystem tab; More Tools index entries for enrollment, verification and contract status; the ledger receipt.
- **AI cockpit:** the trace shows the model checking eligibility, filing evidence, verifying, receiving payment - or being rejected with a specific reason and not retrying blindly.

## Core loop

1. **Notice** - the Ecosystem card shows a field with the cover practice and a rate, or shows "no eligible field yet" with the practice required.
2. **Choose** - pick the field and the carbon-cover program; the preview shows acres, rate, uncertainty reduction, term, fees and the clawback rule.
3. **Confirm** - enroll; the contract record appears with its term and evidence due date.
4. **Prove** - complete or log the cover practice, then submit the required evidence. The checklist says exactly which evidence is missing or stale.
5. **Get paid** - verify credits; the payment posts once and the receipt shows gross credit, registry fee and net. The surplus lands in NAV.
6. **Continue or exit** - the permanence timeline shows years remaining; an early exit shows the clawback that would be debited before the player confirms.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open ecosystem hub | Records → Programs → Ecosystem | None | Program cards, enrolled fields, credits, deadlines |
| Check field eligibility | Carbon-cover card → "Enroll" | Field | Eligible / ineligible with the exact practice or crop reason |
| Enroll field | Enrollment wizard | Field, program, confirmation | One enrollment per field-program-year; fee posted; contract dated |
| Log the cover practice | Field operations | Field, practice, day | Practice record available as evidence |
| Submit evidence | Evidence drawer | Evidence kind, record | Evidence attached; checklist updates |
| Verify credits | Contract detail → "Verify" | None | Credits issued for the acre-year or a specific rejection |
| View payment | Receipt card | None | Credit units, rate, fee, net cash, NAV effect |
| Exit contract early | Contract detail → "Exit" | Confirmation | Preview of clawback; on confirm the clawback is debited |

## Screens and panels

- **Ecosystem hub:** a table of programs (carbon cover, water quality, biodiversity) with unit, published rate, term, fee, my enrolled acres, my pending and paid credits, and a status chip.
- **Carbon-cover card:** practice required, eligible crops, credit unit, rate per acre-year, measurement-uncertainty note, contract term choices, registry fee, and a "next step" line.
- **Enrollment wizard:** field picker filtered to eligible fields, acre summary, rate and fee preview, term selector when the catalog offers short-term and standard terms, clawback summary and a confirmation checkbox.
- **Contract detail:** status (pending evidence / verified / paid / clawed back / expired), acre-years enrolled, evidence checklist, verification history, payments, and a permanence timeline with the exit consequence.
- **Evidence drawer:** required evidence kinds with status chips (missing / stale / ready / rejected), where to get each one, and a link to the enabling screen.
- **Payment receipt:** acre-years × rate, uncertainty adjustment, gross credit, registry fee, net cash, and "added to NAV" line.
- **Stacking panel:** shows other ecosystem claims on the same acre-year and blocks a conflicting enrollment with a plain explanation.

## Feedback and consequences

- **Before commitment:** acres, rate, uncertainty note, term, enrollment fee, registry fee, expected gross and net, and the clawback rule in one sentence ("Leaving before the term ends returns credits you have already been paid").
- **After commitment:** a journal line for the fee, a dated contract entry, and a due-date reminder for evidence.
- **Before verification:** a readiness line: "Practice recorded: yes. Soil-test evidence: missing (expires day 210)."
- **After payment:** a receipt plus a NAV delta chip; never a silent balance change.
- **Warnings:** practice not present, evidence missing or expired, duplicate enrollment, stacking conflict, contract expired, permanence breach pending.
- **Clawback:** always shown as a projected liability on the contract before it happens, and as a named ledger line with a reason if it happens.

## Progression and unlocks

- Appears once the player has planted or planned a cover crop on an eligible field.
- First task: read the requirements and enroll one field.
- Later layers: multiple fields, standard multi-year contracts instead of short-term, stacking decisions across the three ecosystem programs, and the permanence trade-off.
- Complexity grows through evidence discipline and contract choices, not through hidden math.

## Failure and recovery

- **No eligible practice:** "This program needs a recorded cover-crop practice on the field. Plant or log the cover crop first." with a link to the field.
- **Missing or stale evidence:** the checklist names the evidence kind, its source and its expiry; the verify button explains what will happen without it.
- **Duplicate enrollment:** "This field is already enrolled for this program this year." with a link to the existing contract.
- **Stacking conflict:** "This acre-year is already earning a water-quality credit. One acre-year can earn only one ecosystem credit." with the other contract shown.
- **Cash shortfall:** the fee is shown with current cash and the enrollment is not attempted.
- **Permanence breach:** a persistent contract banner explains the reversal, the clawback amount and the date; the ledger keeps the line visible.
- Every rejection leaves the farm state and existing contracts intact.

## Workers and automation

- The cover practice itself is a field work order; the crew panel shows who can do it and when.
- Evidence filing is a paperwork duty: the plan queue can stage "log practice → file evidence → verify" as a batch with a dry run.
- In the AI cockpit, each enrollment and verification call is shown with its result, and a rejected verify shows the model reading the reason rather than retrying the same call.

## Accessibility and comfort

- Credit units, rates and dollar amounts use tabular figures with units always attached ("0.35 t CO2e / acre-year", "$X net").
- Status uses text plus icon plus colour (pending, verified, paid, clawback).
- The permanence timeline is also a text list ("Year 1 of 3, enrolled; 2 years remaining").
- Forms group fields under headings with hints, and errors are tied to the field that caused them.
- Reduced motion disables the credit counter animation; the final numbers stay.

## Player mental model and learnability

- **Prerequisites:** the student has planted or planned a cover crop and understands that a program may ask for evidence before it pays.
- **Likely misconception:** enrolling is enough to get paid. The evidence checklist must show that the cover practice plus a current soil test, imagery or practice record is required.
- **First success:** enrol one field with a short-term contract, file one piece of evidence, verify, and read a receipt with gross credit, registry fee and net cash.
- **Teaching order:** the cover practice, the evidence kinds, verification, the payment receipt, then permanence and clawback.
- **Safe practice:** when the catalog offers a one-year contract, a single season can finish and pay before the player commits to a multi-year term.

## Usability risks

- **Enrolling without the cover practice on record** - prevention: the eligibility check names the missing practice; recovery: a link to the field to plant or log it.
- **Missing or stale evidence** - prevention: the checklist shows each evidence kind with its expiry date; recovery: the verify button explains exactly what will fail and what to file instead.
- **Stacking the same acre-year across ecosystem programs** - prevention: the stacking panel blocks a conflicting enrollment; recovery: show the other contract and let the player choose which to keep.
- **Clawback arriving as a surprise** - prevention: the permanence timeline and exit preview show the projected liability; recovery: a named ledger line with the reason stays visible.

## Emotional experience and pacing

- **Before:** hopeful stewardship - good practice turning into income.
- **During:** disciplined evidence gathering, with mild uncertainty about the payout.
- **After:** pride in a verified receipt; honesty about measurement uncertainty.
- **Peak and ending:** the verified payment receipt is the peak; the permanence timeline at exit is the ending. Remove any greenwashing glow - the uncertainty note keeps it honest.

## Juice and feedback moments

- **Credits verified** (level 3): credits tick into the receipt and the uncertainty adjustment settles before the net; reduced motion: final values; sound: soft chime, opt-in.
- **Contract signed** (level 2): the contract card stamps and year one fills on the timeline; reduced motion: instant fill; sound: none.
- **Clawback preview** (level 1): the projected liability line appears in amber before the exit confirmation; reduced motion: same; sound: none.

## Open questions

- Is a one-year contract enough to teach permanence, or does it hide the multi-year trade-off?
- How should measurement uncertainty be explained so a student trusts the number without feeling cheated?
- After one season, can a student tell carbon, water-quality and biodiversity credits apart?

## Acceptance criteria

- [ ] A student can find the program, enroll a field and understand rate, term and fees without reading JSON or a tool name.
- [ ] Enrollment, exit and any clawback are previewed and confirmed before money moves.
- [ ] Credits pay only with the real practice and required evidence, once per acre-year.
- [ ] The payment receipt shows credit units, rate, fee and net cash, and the NAV change is visible.
- [ ] A stacking conflict with another ecosystem program is explained, never silently allowed.
- [ ] Early exit shows the clawback rule before confirmation and leaves a visible ledger line if charged.
- [ ] Contract status, evidence deadlines and payments survive the year boundary and are inspectable.

## Core dependencies (out of scope)

- Credit rates, unit conversion, uncertainty math, evidence resolution, clawback percentages, NAV valuation and multi-year contract accounting are engine-owned. The UI can only display them faithfully.
- Catalog rows for programs, practices and eligible crops are content; the UI reads them and never invents a program.
- Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not.
