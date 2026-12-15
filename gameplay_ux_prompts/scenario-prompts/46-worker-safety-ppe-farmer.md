# Worker-safety and PPE farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/46-worker-safety-ppe-farmer.md`. Focus: the Guided Farm experience of running an injury-prevention-first operation over a full season.

## Player fantasy

Everyone who works for you goes home the way they came. You certify the people who run the dangerous machines, stock the gear that actually protects them, watch the heat before it watches them, and refuse the bin entry when the air is not right. The fantasy is protectiveness: a crew that trusts you because you take the boring precautions seriously.

## Goals

- **See the crew's safety**: certifications, coverage, incidents, PPE stock, fatigue, heat, filing deadlines and bin-entry hazards in one place.
- **Certify the work**: know who may spray, haul, run equipment and enter a bin - and what each certificate unlocks.
- **Stock PPE**: respirators, gloves, goggles and hearing protection that measurably reduce injury risk, with stock and cost visible.
- **Manage heat and strain**: schedule, rotate and rest before exposure becomes injury.
- **Gate bin entry**: oxygen, crust, harness and observer checks, and a refusal that is never talked around.
- **Keep employment current**: file the paperwork, pay payroll, fund workers' comp.
- **Reconcile the season**: certification, PPE and compliance spend against injuries, lost labour, claims, cash and NAV.

## Where it appears

- **Guided Farm:** the Safety desk with the crew safety board, the PPE store, the heat card, the bin-entry checklist and the compliance calendar; map badges for hot fields and tired crews; journal and inbox results.
- **Manual:** the labor, compliance and operations tool groups (certify, buy PPE, schedule, bin entry, payroll) with schema-driven forms - brief here.
- **AI cockpit:** the certification, PPE and incident calls made, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the safety board: a missing certificate, a heat warning, a fatigue chip, low PPE, a filing due.
2. **Choose** the preventive action: certify, buy gear, rotate, rest, ventilate, file.
3. **Confirm** after a preview of cost, the work it unlocks, and the hazard it reduces.
4. **See** the result: the gate opens or stays closed, the stock changes, the crew row updates.
5. **Plan** the next exposure window - heat at midday, a bin entry tomorrow - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read safety status | Safety desk | Crew, field | Shows certifications, incidents, PPE, fatigue, heat and deadlines |
| Certify a worker | Training card | Worker, certificate, exam | Pays the fee; gates spray, haul, equipment or bin work |
| Buy PPE | PPE store | Item, quantity | Posts the cost and raises hazard coverage |
| Set a schedule | Heat card | Worker, shift | Sets hours within the shift bound |
| Rotate the crew | Heat card | Task, workers | Reduces repetitive and heat exposure |
| Rest a worker | Crew row | Worker | Clears fatigue gating for the next task |
| Attempt bin entry | Bin card | Lot, readings, harness, observer | Passes every gate or records a denied entry |
| Record an incident | Incident log | Worker, cause, cost | Posts lost labour and comp exposure |
| File labour papers | Compliance calendar | Filing | Avoids the late penalty |
| Pay payroll | Payroll card | Amount, comp | Clears the deadline and posts premium |

- **Certify a worker:** worker and certificate are pickers from the crew and the certificate list, each row showing the work it unlocks and the fee; the exam is a confirm, not a typed field, and the result card keeps its pass or fail.
- **Buy PPE:** the item is a picker with the hazard it covers, stock and unit cost on the row; quantity is a bounded whole number defaulted to the crew shortfall, with total and cash after beside it.
- **Bin entry:** the lot is a picker; oxygen, crust, harness and observer are each a recorded reading with a unit (% O2) or a yes/no, and a gate left unmeasured stays unmeasured - it never defaults to pass.
- **Heat schedule:** worker and shift are pickers, and hours are bounded by the shift limit with the remaining hours shown.

## Screens and panels

- **Crew safety board:** one row per worker with certificate chips, PPE coverage, fatigue hours, heat band and the next gating task.
- **Certification card:** the certificate, the exam cost, the skill gate, and the exact work it unlocks.
- **PPE store:** each item with stock, unit cost, the hazard it covers, and the crew members short of it.
- **Heat card:** live temperature, heat band, strain hours, rest recommendation and a rotation control.
- **Bin-entry checklist:** lot, oxygen reading, crust, harness, observer - each with pass, fail or unmeasured.
- **Incident log:** who, what, when, the cost and the recovery.
- **Empty state:** "No crew yet. Hiring your first hand opens the safety board; the first certification comes before the first spray."

## Feedback and consequences

- **Before commitment:** the fee and what it unlocks, the PPE stock and hazard covered, the shift bound, and the gate readings.
- **After commitment:** the certificate chip, the updated hazard coverage, the journal line, and any cash or comp posting.
- **Warnings:** heat, fatigue, missing certificate, empty PPE, filing deadline, expired gear.
- **Never hide:** why a worker is not allowed to do a task, or that an injury outcome is probabilistic rather than guaranteed.
- **In-dialog receipt:** each certification, PPE purchase and filing ends on a receipt - what posted, the fee or cost, the certificate or coverage change and the lesson - with a "Do another" for the next crew member.
- **Deal visible before commitment:** the certification and PPE dialogs show the fee or cost, the work unlocked or hazard covered and cash before/after; a denied bin entry shows every gate's state and the retest path in the same dialog, not a separate screen.

## Progression and unlocks

- **New player:** the owner and one hand; the first PPE purchase and the first heat warning.
- **Early:** the first certification and the first gated spray.
- **Mid game:** bin entry, heat rotation and workers' comp.
- **Later:** a full safety program, a zero-incident season, and the season record.

## Failure and recovery

- "Jordan isn't certified to apply this product. Train or assign a certified hand." -> The certification card names the requirement.
- "The bin atmosphere check failed: oxygen is below the safe level. Ventilate and retest; do not enter." -> The gate stays closed; retest is the only path.
- "This worker has been in the heat for 6 hours. Rotate or rest before the next task." -> The heat card offers both.
- "Your respirator stock is 0. Buy more or the task cannot proceed." -> The store links to the item.
- "A workers' comp claim was filed for $4,200. It posts to payroll." -> The receipt shows the line.
- Every refusal stays in the journal with a plain-language reason and the next valid action.

## Workers and automation

- This is the workers theme: the crew, their certificates, their rest and their exposure are the player's decisions.
- Standing duties and injury rolls run at night; the morning board shows who was hurt and why.
- No automation overrides a bin-entry gate or a missing certificate.

## Accessibility and comfort

- Heat is a number and a word ("31 C, high"), not a color.
- PPE and certificate chips carry icons plus text labels.
- The bin checklist is keyboard-navigable and reads each gate aloud as pass, fail or unmeasured.
- Emergency copy is short, plain and never styled as a joke.
- Reduced motion removes the warning pulse; the text remains.
- At 360 px the crew board, PPE store and bin checklist stack without horizontal overflow; rows, steppers and the checklist keep 44 px targets, and axe reports no serious/critical violations in each dialog.
- Every worker row's accessible name reads in full ("Jordan, spray certificate missing, 6 hours in heat"), matching the visible chip text rather than a shorthand.

## Player mental model and learnability

- **Prerequisites:** the student knows farm work can hurt people and that gear and training reduce risk.
- **Likely misconception:** that PPE is a badge or that one pair covers everyone. Stock, fit and the hazard factor must be visible, and certification must gate specific work.
- **First success:** certifying a hand and seeing a spray task unlock.
- **Teaching order:** certify -> buy PPE -> manage heat -> gate bin entry -> file.
- **Safe practice:** practice mode and safety drills; no real injury occurs in practice.

## Usability risks

- **Fatigue is ignored until injury** - prevention: a fatigue chip with hours and a rest action; recovery: reassign from the crew row.
- **A worker is blamed for a system skip** - prevention: the skip reason names capacity or certification, not the person; recovery: the queue shows what was skipped and why.
- **PPE is bought but not worn** - prevention: coverage shows stocked versus assigned; recovery: assign it.
- **Bin entry is treated as a door** - prevention: the checklist requires every reading; recovery: ventilate and retest.
- **An injury is read as bad luck** - prevention: show the hazard factors and the protective actions taken; recovery: the incident log names the cause.
- **A certificate option is disabled with no reason** - prevention: unavailable courses stay listed with "skill too low" or "prerequisite missing" written under them; recovery: the gap links to the course that closes it.
- **A bin gate reads as pass because it is blank** - prevention: unmeasured is its own state and blocks entry; recovery: the checklist says what to measure and offers retest.
- **A pending comp claim is read as a settled cost** - prevention: the incident row marks the claim pending with an estimate, and the posted amount appears after settlement; recovery: the receipt reconciles the two.

## Emotional experience and pacing

- **Before:** responsibility - these are people, not resources.
- **During:** watchful care, especially in heat and around bins.
- **After:** relief when the crew is safe; a sober pause when someone is hurt.
- **Peak and ending:** the peak is a zero-incident month with a fully covered crew; the ending is the season safety record. Remove the feeling of nagging: precautions should feel like competence, not scolding.

## Juice and feedback moments

- **Certification earned** (level 2): the certificate chip lands on the worker row and the gated task lights up; reduced motion: static chip; sound: one warm chime, opt-in.
- **PPE delivered** (level 1): the stock number rises and the coverage chip fills; reduced motion: final number; sound: none.
- **Bin entry cleared** (level 2): each gate ticks green-text "pass" in order and the entry records; reduced motion: static checklist; sound: one steady tone, opt-in.
- **Incident recorded** (level 2): a calm card states who, what and the cost - never celebratory; reduced motion: static card; sound: none.

## Open questions

- How much injury realism is right for a student audience?
- Should the player see injury odds or only the contributing factors?
- How do we teach bin-entry danger without gore or fear-mongering?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each certificate names the work it unlocks and is enforced at the task.
- [ ] PPE stock and hazard coverage are visible and change injury risk.
- [ ] Heat exposure shows a rotation or rest action before injury.
- [ ] Bin entry requires every gate and records a denied entry honestly.
- [ ] Incidents and workers' comp claims appear in the record and in cash.
- [ ] Payroll and filings show deadlines and penalties.
- [ ] Workers, certificates, PPE items and lots are pickers with human labels; no raw id or tool name appears on the safety board, store or bin checklist.
- [ ] PPE quantity is bounded and defaulted to the shortfall, with unit cost, total and cash after shown before confirm.
- [ ] An unmeasured bin-entry gate is shown as unmeasured and blocks entry - it never defaults to pass.
- [ ] A gated task names the missing certificate, the fee and the course that closes the gap in words.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the refused bin entry with its failed gate.

## Core dependencies (out of scope)

- Injury rolls, hazard factors and heat effects are engine models; the UI shows their inputs and results.
- Certification exams, allowlists and task gates are engine rules.
- Bin-entry oxygen and safety physics, workers' comp and payroll settlement are engine/Night truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
