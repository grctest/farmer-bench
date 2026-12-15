# Compound disaster campaign - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/20-compound-disaster-campaign-farmer.md`. Focus: the Guided Farm experience of a scheduled wind, hail, flood and replant-squeeze campaign, and the response decisions inside it.

## Player fantasy

The season has a boss, and you can see it coming. A named campaign rolls in - wind first, then hail, then flood - and the pressure is not any single blow but how they stack. You want the weather map to feel like a war room: a timeline you can read, a damage ledger that adds honestly, playbooks you can act on, and one last replant decision with the clock running.

## Goals

- **See the campaign**: the scheduled stages on a timeline with dates, hazard names and magnitude bands - not a surprise each morning.
- **Watch it compound**: overlapping hazards amplify through a compound factor, shown as one stacked loss number with its parts, never as independent events that hide the overlap.
- **Respond with playbooks**: incident playbooks (scout, claim, protect, replan) that produce real actions and real costs.
- **Survive the squeeze**: the final stage leaves a time-bounded replant window with seed, labour and yield consequences previewed.
- **Keep the record**: every stage, response and loss in the journal so the season reads as a story with a receipt.
- **Learn from the campaign**: the recap scores the response, not just the damage.

## Where it appears

- **Guided Farm:** the weather strip with a campaign banner, the campaign timeline, the hazard stack, the playbook drawer, the replant squeeze dialog and the season recap.
- **Manual:** `get_climate`, `get_field_status` and event/emergency forms with the active campaign and stage - brief.
- **AI cockpit:** the campaign view with active stages, magnitudes, the compound factor inputs, playbook calls and their results - brief.

## Core loop

1. **Notice** the campaign banner and the first stage's date and band.
2. **Choose** a playbook entry - scout, shelter, claim, replan - or brace and do nothing.
3. **Confirm** the response with its cost, crew and expected protection.
4. **See** the stage land, the damage post, and the compound ledger update with each hazard's contribution.
5. **Decide** at the squeeze: replant inside the window or accept the stand, then review the campaign in the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the campaign | Weather strip > Campaign | - | Timeline, stages, dates and magnitude bands |
| Open a stage | Timeline > Stage | Stage | Hazard type, band, affected fields and expected damage range |
| Run a playbook | Campaign card > Playbook | Playbook, field | Queues response actions with cost and crew |
| File a claim | Playbook > Claim | Loss record | Starts the claim; status tracked in the inbox |
| Replant | Squeeze dialog > Replant | Field, crop, rate | Books the replant with seed, labour and window previewed |
| Accept the stand | Squeeze dialog > Accept | - | Records the decision and returns to the season |
| Review | Season recap | - | Stage-by-stage damage, response and outcome |

- Squeeze dialog controls: the field is preselected from the ledger and shown with its stand, the crop is a picker, and the seed rate is a bounded stepper with its unit defaulted to the field's normal rate; the countdown to the window's close is a read-only clock and the keep-versus-replant lines update as the rate changes.

## Screens and panels

- **Campaign banner:** the campaign name, the next stage and a countdown - calm and amber-toned, never a siren.
- **Timeline card:** four stage rows (wind, hail, flood, squeeze), each with a date band (not a single day), a magnitude band and a state chip (upcoming, active, past).
- **Hazard stack:** one horizontal bar split by hazard colour + label, with the compound total at the end and a tooltip that separates "sum of stages" from "compound amplification".
- **Playbook drawer:** each entry with what it protects, the cost, the crew and the lead time; entries that are too late are disabled with the reason.
- **Squeeze dialog:** the replant window countdown, seed and fuel cost, labour, expected stand and the keep-versus-replant comparison.
- **Damage ledger:** per stage, per field, with a source line into the journal.
- **Empty state:** "No campaign this year. The weather is ordinary - the timeline appears when a campaign is scheduled."
- **Unavailable state:** if a stage is not scheduled, the row says "not scheduled" rather than showing a guess.

## Feedback and consequences

- **Before commitment:** the stage band, the protection estimate, the cost, and the lead time remaining.
- **After commitment:** the response receipt, the damage post and the compound ledger line.
- **Warnings:** a stage inside the lead time, a playbook that will arrive late, an overflow risk, and the squeeze window closing.
- **Never hide:** the compound factor, a claim that was denied, or the difference between a band and a settled loss.

- **In-dialog receipt:** a playbook, claim, replant or accept ends on a receipt inside the dialog - the stage, the response, the cost and the compound ledger line - with "Do another" and "Done"; the squeeze dialog never closes into a toast.

## Progression and unlocks

- **New player:** the campaign appears as a story event with one playbook and a gentle first stage.
- **Mid game:** the full stack, claims and the squeeze decision.
- **Later:** multiple campaigns per run and a recap comparison across seeds.

## Failure and recovery

- "The shelter playbook needs 2 days' lead time and the hail stage lands tomorrow." -> shows the remaining options.
- "The replant window closed at dusk. The field keeps the reduced stand." -> the recap records it.
- "No crew is free for the claim inspection." -> queues it with the date.
- "That stage did not schedule on this seed." -> the timeline marks it and the campaign continues.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Each playbook is a set of work orders with crew, machines and lead times; the queue shows what will finish before the stage and what will not.
- Emergency automation can pre-stage a playbook, but the commit stays human and is labelled as assisted.

## Accessibility and comfort

- The timeline is a table underneath the visual, keyboard-navigable, each row reading its stage, date and band.
- Hazard colours always pair with names and icons.
- Damage and cost use tabular figures with units; bands are marked as ranges.
- Reduced motion: the stack settles without sweeping; the banner does not pulse.
- Plain language for "compound", "band" and "squeeze" with tooltips.

- The campaign timeline is a real table that stays readable at 360 px (stage, date band and state stack per row) with no horizontal overflow, and playbook rows keep 44 px targets.
- Axe serious/critical clean with the squeeze dialog open; the hazard stack has a text summary as its accessible description, and the timeline rows' names match their visible stage and date.

## Player mental model and learnability

- **Prerequisites:** storms damage crops; a response takes time and money.
- **Likely misconception:** "Each hazard is separate, so I only need to survive the biggest." The stack shows the compound total is larger than the parts.
- **First success:** opening the timeline and correctly naming which stage is next.
- **Teaching order:** banner -> timeline -> stage detail -> one playbook -> damage ledger -> compound view -> squeeze.
- **Safe practice:** practice mode with a scripted campaign and cheap responses.

## Usability risks

- **The compound total looks like a sum** - prevention: the tooltip separates stages from amplification; recovery: the ledger lists each contribution.
- **A playbook is assumed to prevent all damage** - prevention: show a protection estimate range; recovery: the ledger shows actual damage beside it.
- **The squeeze is missed under event noise** - prevention: a dedicated countdown and one alert; recovery: the dialog stays reachable after the window with the outcome.
- **Trust risk:** a damage number that changes after the fact - prevention: mark posts as estimates until settled, then show the final with a timestamp.

- **A playbook disabled with no visible reason** - prevention: a too-late playbook stays in the drawer with the reason ("needs 2 days' lead time, hail lands tomorrow") and the remaining options beside it; recovery: the next stage's options are listed.
- **A stage's damage estimate read as the settled loss** - prevention: estimates carry the band and a timestamp until settled; recovery: the ledger replaces each with the settled figure and keeps the estimate for comparison.

## Emotional experience and pacing

- **Before:** tense, cinematic readiness as the campaign banner appears.
- **During:** focused triage - which field, which playbook, which can wait.
- **After:** exhaustion with a clear ledger, or relief if the response held.
- **Peak and ending:** the squeeze decision is the peak; the recap is the ending. Remove helplessness: there should always be at least one meaningful action.

## Juice and feedback moments

- **Campaign banner arrives** (level 2): the banner settles with the first stage date and a low weather tone; reduced motion: static banner; sound: distant thunder, opt-in.
- **Stage lands** (level 3): the timeline row flips to past, the ledger posts, and the stack grows by one segment; reduced motion: rows and numbers update in place; sound: one weather hit, opt-in.
- **Squeeze resolved** (level 3): the replant or accept choice closes the campaign card and the field settles to its final stand; reduced motion: final state; sound: one engine pass, opt-in.

## Open questions

- Is four stages readable in one timeline, or does the campaign need chapters?
- Should the compound factor be a number, a multiplier, or only the visual stack?
- How punishing should a missed squeeze be before it stops being teachable?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The campaign timeline shows all scheduled stages, dates and magnitude bands.
- [ ] The damage view separates the sum of stages from compound amplification.
- [ ] Each playbook shows cost, crew, lead time and a protection estimate before commit.
- [ ] The replant squeeze previews seed, labour, window and expected stand.
- [ ] Unscheduled stages and unpublished values show honest unavailable states.

- [ ] A playbook, claim, replant or accept ends in an in-dialog receipt with the stage, response, cost and compound ledger line.
- [ ] The squeeze dialog preselects the field, uses a crop picker and a bounded unit-labelled seed-rate stepper defaulted to the normal rate, and shows the window countdown.
- [ ] A too-late playbook is a disabled option with its lead-time reason and the remaining options beside it.
- [ ] Unscheduled stages read "not scheduled", and damage estimates are marked until settled with a timestamp.
- [ ] The timeline table at 360 px has no horizontal overflow, the squeeze dialog is axe serious/critical clean, and the hazard stack has a text summary.
- [ ] A test names the behaviour: the compound view separates the sum of stages from the amplification.

## Core dependencies (out of scope)

- Campaign scheduling, stage magnitudes, the compound factor and replant economics are engine authority.
- Event and weather generation decide when a stage lands; the UI attributes and explains.
- Claims and settlement remain engine processes; the UI tracks status rather than deciding it.
