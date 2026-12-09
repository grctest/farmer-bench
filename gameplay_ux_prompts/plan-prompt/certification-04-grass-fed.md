# Grass-fed certification - gameplay UX prompt

> Adapted from `prompts/plan-prompt/certification-04-grass-fed.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"My cattle live on pasture, and the label on the sale proves it." The player feels the grazing season in the certification: paddocks, rotations, records and a buyer who values grass-fed animals, with the reward tied to how they actually raised them.

## Goals

- Present grass-fed as a pasture-based livestock claim: enrolment gated on grazing and pasture state, grazing records that persist for audit, and a premium on eligible outlets.
- Make the pasture evidence concrete: paddocks, grazing days, stocking, rotation notes and the herd involved.
- Show the premium where it is real and explain where it is not; disclose honestly when a one-year transition means the premium is carryover-only in a fresh run.
- Keep records, audit, suspension and the sale premium visible and recoverable.
- Teach the stewardship link: better pasture records support the claim and the player's understanding of their rotation.

## Where it appears

- **Guided Farm:** a "Grass-fed claim" card in the herd and pasture views; a grazing-record reminder; a premium preview at the first livestock sale.
- **Manual:** Records → Certifications → Grass fed row; pasture detail → Grazing log; More Tools index for certification and record tools; livestock sale screen.
- **AI cockpit:** the model's grazing checks, record calls, audit events and eligible-processor sales.

## Core loop

1. The player opens the herd or pasture and sees the grass-fed card with requirements and current eligibility.
2. They review pasture state, grazing records needed and the premium outlets.
3. They apply when eligible, pay the published fee and record dated status.
4. They log grazing records across the season with paddock, days and evidence.
5. At sale they choose an eligible outlet and see the premium line, or the reason it is absent.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View grass-fed status | Pasture or herd → Certifications | None | Status, premium, records, audit, eligibility |
| Apply | Card → "Apply" | Herd, pasture acres, confirmation | Fee charged; dated status |
| Log grazing record | Grazing log → "Add" | Paddock, herd, dates, evidence | Record counted; audit readiness updates |
| View pasture summary | Pasture detail | None | Paddocks, grazing days, rotation notes |
| Sell livestock | Sale screen | Animals, outlet | Premium applied only if eligible and records complete |
| View audit | Card → Audit tab | None | Window, chance, result, suspension |

## Screens and panels

- **Grass-fed card:** badge, eligibility state, premium percentage, fee, grazing record count, audit risk, activation note, next action.
- **Grazing log:** rows by paddock and date with herd, days, evidence and a complete/missing chip; a season summary of grazing days.
- **Pasture map link:** the paddock map with grazing history shading and a legend; selecting a paddock filters the log.
- **Application dialog:** pasture acres, herd, fee, records required, audit chance and the honest activation date.
- **Sale preview:** base price, grass-fed premium line when eligible, outlet rule note when not.
- **Audit panel:** window, chance, last result, suspension state, recovery list.

## Feedback and consequences

- **Before commitment:** fee total, records obligation, audit risk and whether the premium can activate this season.
- **After commitment:** ledger line, dated status, grazing checklist and journal entry.
- A missing grazing record blocks the premium and names the paddock and date range needed.
- Premium is shown as a separate line so the player can see exactly what the label earned.
- Audit and suspension are persistent states with recovery steps.
- Duplicate applications or payments are refused with a link to the existing status.

## Progression and unlocks

- Appears with the first grazing herd. The first season focuses on building the grazing log; later seasons show the premium activating when the transition permits.
- It pairs with welfare certification in a livestock portfolio and with pasture leases as the farm grows.

## Failure and recovery

- **Not eligible:** show missing pasture or grazing state and the next action.
- **Premium not active yet:** explain the transition and carryover without implying an in-year payoff.
- **Missing record:** pre-filled grazing record and a deadline reminder.
- **Ineligible outlet:** reason plus eligible alternatives.
- **Audit failure/suspension:** reason, what stays valid, recovery steps and next audit.
- **Duplicate application/payment:** link to existing status; no second charge.

## Workers and automation

- Grazing moves can be scheduled with the herd crew; the log records them and the certification reads the log.
- Records can be batched in the plan queue.
- The AI cockpit shows the model's grazing record calls beside the herd movements that justify them.

## Accessibility and comfort

- Paddock selection is a searchable list as well as a map; the map has a text alternative.
- Record rows are real tables with headers and tabular dates.
- Premium, fee and acres carry units.
- Audit and deadlines are announced in the event rail.
- Reduced motion disables map transitions.

## Player mental model and learnability

- **Prerequisites:** the student knows cattle graze pasture and that a premium is a higher price at some buyers.
- **Likely misconception:** grass-fed is a label you buy. It is a claim about how the animals were raised, so the card must be gated on grazing and pasture state and fed by grazing records.
- **First success:** log one grazing record with paddock, herd, dates and evidence, and see audit readiness update.
- **Teaching order:** pasture state and eligibility, application and fee, grazing records across the season, the audit, then the premium at sale.
- **Safe practice:** it appears with the first grazing herd, and the first season focuses on building the log rather than chasing the premium.

## Usability risks

- **Missing a grazing record** - prevention: a season summary of grazing days and a complete/missing chip per row; recovery: the sale blocks the premium and names the paddock and date range needed.
- **Assuming an in-year payoff** - prevention: the application dialog gives the honest activation date; recovery: the premium line is shown only when it actually applies.
- **Confusing base price with premium** - prevention: the sale preview separates the two lines; recovery: the outlet rule note explains any absence.
- **Duplicate application** - prevention: Apply is disabled once status exists; recovery: link to the existing status, no second charge.

## Emotional experience and pacing

- **Before:** ownership of a pasture and a herd.
- **During:** the season-long habit of logging rotations.
- **After:** a claim that is earned by evidence, not asserted.
- **Peak and ending:** the audit-ready moment is the peak; the first eligible sale with a separate premium line is the ending. Remove tedium - logging should connect to the paddock map the player already uses.

## Juice and feedback moments

- **Grazing record logged** (level 1): the paddock shading on the map extends by the days grazed; reduced motion: log row only; sound: none.
- **Season summary** (level 2): grazing days tally per paddock into a season total; reduced motion: data table; sound: none.
- **Premium sale** (level 2): the premium line appears under the base price; reduced motion: final figures; sound: none.

## Open questions

- Is a paddock map enough motivation to keep a grazing log all season?
- Do students understand the difference between grass-fed and welfare certification?
- Should the log be partially auto-filled from the player's own pasture moves?

## Acceptance criteria

- [ ] A student understands that grass-fed is about pasture and grazing evidence, not just a label.
- [ ] Grazing records can be logged with evidence and are visible in a season summary.
- [ ] The premium appears only on eligible outlets with complete records.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] The sale preview separates base price from the premium line.
- [ ] Duplicate applications never charge twice.

## Core dependencies (out of scope)

- Transition-year accounting, grazing eligibility and premium settlement are core-owned; the UI displays them honestly.
- Pasture and grazing state come from the engine's land and livestock systems; the UI reads the existing pasture view rather than inventing one.
