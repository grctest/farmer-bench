# Spray-ticket writer farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/85-spray-ticket-writer-farmer.md`. Focus: the Guided Farm experience of writing complete, precise spray tickets that the field can execute and the books can price over a full season.

## Player fantasy

The ticket is the contract between the office and the field. You write it so the applicator knows exactly what to do, the drift terms are honest, and the stop rule is clear enough to obey. The fantasy is craftsmanship in a form: a complete ticket, a clean pass, a breach that was priced instead of discovered, and a season where the paperwork made the spray better.

## Goals

- **See the inputs**: crop stage, recent scouting, trafficability, wind and rain, buffers, sensitive neighbours, product inventory and qualified operators.
- **Write a complete ticket**: field, product, rate, setup, map reference, buffer, stop rule, rate card and read-back - with the required fields actually required.
- **Understand instruction quality**: what is scored, what is persisted, and what changes drift odds, rework, efficacy or cost.
- **Price drift honestly**: a complete ticket reduces exposure; a vague one does not get the same benefit.
- **Respect stop breaches**: the cutoff against observed weather before and during execution, with a receipt when it is crossed.
- **Execute and verify**: activation, qualified operator, machine readiness, coverage check, pause/resume/cancel.
- **Close the loop**: residue and quality at sale, costs, and dual-basis NAV.

## Where it appears

- **Guided Farm:** the Spray desk with the Ticket composer, Stop-rule card, Drift-exposure preview and Execution board; the spray-card verification in the Field desk; suggestion cards ("Read-back does not match the ticket day"); journal and inbox results.
- **Manual:** the field-work and scheduler tool groups (book, activate, verify, pause) with schema-driven forms - brief here.
- **AI cockpit:** the ticket and execution calls made, the drift term applied, and any rejected call with its code - brief here.

## Core loop

1. **Notice** the field card: pest pressure, a wind window, a qualified operator, a stop condition, a machine that needs attention.
2. **Choose** the pass and fill the ticket: product, rate, buffer, stop rule, read-back.
3. **Confirm** after the preview shows completeness, estimated drift exposure and cost.
4. **See** the result: the pass runs, coverage posts, the stop rule is watched, any breach is priced.
5. **Verify** with a coverage check and plan the next rotation on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout | Field card | Field | Records pressure, stage and weeds |
| Open a ticket | Spray desk | Field, product | Starts a draft with required fields |
| Set the rate | Ticket composer | Rate, unit | Shows the rate times acres and the cost |
| Set the buffer | Ticket composer | Metres | Shows the distance to the nearest sensitive area |
| Set the stop rule | Stop-rule card | Wind, rain, visibility | The pass pauses when the rule is crossed |
| Read back | Ticket composer | Read-back | Confirms the ticket identity and day before activation |
| Book the pass | Ticket composer > Book | - | Creates the order; queued until a machine and operator are free |
| Activate | Execution board | Order, machine, operator | Starts the pass with the scheduler |
| Pause / resume / cancel | Execution board | - | Controls the pass without losing the ticket |
| Verify coverage | Field desk | Check kind | Compares planned against applied coverage |
| Harvest and sell | Harvest and sale cards | Lot, outlet | Tests residue and quality against the gates |

## Screens and panels

- **Ticket composer:** grouped fields - What, Where, How much, Safety - with a completeness meter and each missing field named in place.
- **Drift-exposure preview:** the buffer, wind, downwind deposition estimate and a band, with an explicit "estimate" label.
- **Stop-rule card:** the thresholds, the current reading, and a clear "will pause" versus "will continue" state.
- **Read-back confirmation:** the ticket id, field, product, rate and day side by side with what the applicator read.
- **Execution board:** machine, operator, start time, coverage so far, costs, and pause/resume/cancel controls.
- **Breach receipt:** the crossing time, the observed weather, the charge and the complaint if any.
- **Spray-card verification:** planned versus applied coverage with a pass or a finding.
- **Empty state:** "No passes yet. A ticket starts with a field and a product; completeness comes before speed."

## Feedback and consequences

- **Before commitment:** completeness, estimated drift exposure, cost, operator qualification and the machine's condition.
- **After commitment:** journal lines, coverage and cash deltas, the stop-rule state, and any breach charge.
- **Warnings:** missing required field, read-back mismatch, stop condition near, buffer short, no qualified operator.
- **Never hide:** a breach charge, a vague-ticket drift penalty, or that instruction text is advisory if the engine does not consume it.

## Progression and unlocks

- **New player:** one field and one simple product; the composer teaches the required fields.
- **Early:** the first stop rule and the first rebook.
- **Mid game:** buffers, read-backs and drift pricing.
- **Later:** resistance rotation, a full ticket book, and a season of clean passes.

## Failure and recovery

- "This ticket is missing the buffer and read-back. It will still run, but drift exposure is priced higher." -> Missing fields are named and highlighted.
- "The stop rule was breached at 14:20 - wind rose above the limit. A breach charge of $X posted." -> The receipt shows the reading and the charge.
- "The read-back doesn't match the ticket day or identity. Correct it before activation." -> The two values are shown side by side.
- "No certified applicator is free; the order is queued." -> The queue shows when one is next available.
- "Instruction text is advisory in this run; completeness drives the drift term." -> An honest statement instead of a fake grade.
- Every refusal stays in the journal with a plain-language reason and the next valid action.

## Workers and automation

- The applicator must be qualified and the ticket records who; an exhausted worker has a rest path and the order survives.
- The scheduler executes the pass, tracks wear and fuel, and applies the stop rule; the player owns the ticket content.
- No automation fills a blank ticket for you; a template can prefill, but the read-back is still yours.

## Accessibility and comfort

- The completeness meter names each missing field; no color-only "red" field.
- Rates show units (L/acre), money is tabular, and estimates are labelled.
- The composer is keyboard-complete with field-level errors announced.
- The read-back comparison is a two-column text table.
- Reduced motion removes coverage animations; the numbers settle immediately.

## Player mental model and learnability

- **Prerequisites:** the student knows a ticket tells someone else what to do.
- **Likely misconception:** that a blank ticket is harmless, or that the read-back is a formality. The game must show the drift term and the identity check before the first pass.
- **First success:** writing a complete ticket and seeing a clean pass with no breach.
- **Teaching order:** fill the required fields -> read back -> book -> execute -> verify.
- **Safe practice:** practice mode; tickets can be edited before activation, and a cancelled pass keeps its record.

## Usability risks

- **A vague ticket looks fine** - prevention: the completeness meter and named missing fields; recovery: fill them.
- **A breach is discovered only at the end** - prevention: the stop-rule state is visible during execution; recovery: pause and rebook.
- **The instruction grade is assumed to matter** - prevention: "advisory" is labelled when it is, and the drift term is shown when it changes.
- **The buffer is copied wrong** - prevention: a map-derived default with the source shown; recovery: recompute from the map.
- **A breach charge is read as a fine for the worker** - prevention: the receipt attributes it to the pass, not the person.

## Emotional experience and pacing

- **Before:** focus - the field is waiting and the wind is moving.
- **During:** careful writing and the tension of watching the stop rule.
- **After:** pride in a clean pass; a lesson in a priced breach.
- **Peak and ending:** the peak is a pass stopped just in time; the ending is the season ticket book. Remove the feeling of pointless paperwork: every field must visibly change what the pass costs or does.

## Juice and feedback moments

- **Ticket completes** (level 2): the completeness meter closes and the book button enables; reduced motion: static meter; sound: none.
- **Pass executes** (level 2): coverage fills along the field and the cost settles; reduced motion: final coverage; sound: a soft engine pass, opt-in.
- **Breach priced** (level 2): a calm receipt card shows the reading and charge; reduced motion: static card; sound: one low tone, opt-in.

## Open questions

- How much field detail belongs on one ticket screen?
- Should a blank ticket be blocked outright, or allowed with a higher priced risk?
- How do we teach stop rules without making the player afraid to ever spray?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The composer names each missing field and shows completeness before booking.
- [ ] Drift exposure is labelled an estimate and changes with ticket completeness.
- [ ] A stop-rule breach produces a receipt with the reading, time and charge.
- [ ] The read-back is compared to the ticket identity and day.
- [ ] If instruction text is advisory, the UI says so instead of showing a fake grade.
- [ ] Coverage verification compares planned and applied values.

## Core dependencies (out of scope)

- Ticket parsing, completeness scoring and drift multipliers are engine rules.
- Stop-rule weather and breach pricing are engine/weather settlement.
- Scheduler execution, coverage, efficacy and residue sale gates are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
