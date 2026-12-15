# Cold-chain vaccine farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/21-cold-chain-vaccine-farmer.md`. Focus: the Guided Farm experience of vaccinating through a generator outage and a warming fridge, then discovering that "covered" is a claim the health record refuses to make.

## Player fantasy

You are the farmer who trusts the label on the vial. The power dies, the fridge climbs, and you roll the vaccination programme anyway - and the health record answers with a degraded efficacy, a failed roll, and a herd that is not covered no matter what you planned. The fantasy is *a cold chain is a chain*: every warm hour and every missing record is visible in the coverage number.

## Goals

- **Warmth costs efficacy**: each fridge excursion above the threshold reduces efficacy by the documented amount and can reach zero - it must not merely warn.
- **A failed roll leaves nothing**: no vaccination record and no coverage flag are written when the roll fails.
- **The diagnostic tells the truth**: the health diagnostic reports the effective coverage from persisted state, not from the programme's intent.
- **Power reaches the fridge**: the generator state is part of the fridge calculation on every Night pass.
- **The herd pays the price**: an unprotected herd takes the real disease hit at the next tick, with a loss the player can see.
- **The chain is inspectable**: temperature history, excursion count, record status and effective coverage sit on one card.

## Where it appears

- **Guided Farm:** Animals desk (herd coverage chip), Vaccine fridge card (temperature, excursions, efficacy), Power card (generator and outage), Health programme card (planned vaccination and roll), Diagnostic report, and the Journal.
- **Manual:** the herd-health tool group with a herd picker, the vaccine programme and a diagnostic action; the fridge and generator appear as facility controls.
- **AI cockpit:** the job view shows the vaccination call, the Night passes that processed excursions, the record it did or did not write, and the diagnostic result.

## Core loop

1. **Notice** the fridge temperature badge, the generator outage banner and the herd's coverage chip.
2. **Choose** a response: start the generator, move the vaccine, delay the programme, or roll it anyway.
3. **Confirm** after a preview that shows current efficacy, excursion count and the expected coverage if the roll succeeds.
4. **See** the outcome - a record and a coverage percentage, a failed roll with no record, or a degraded efficacy after another warm Night.
5. **Plan** the recovery: restore power, re-run the programme, and confirm with a diagnostic.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check the fridge | Fridge card | - | Temperature, excursion count and current efficacy |
| Start the generator | Power card | Fuel, hours | Power restored; the fridge begins to recover |
| Roll the vaccination programme | Health programme | Herd, programme | Writes a record only if the roll succeeds and efficacy holds |
| Run a health diagnostic | Health programme | Herd | Effective coverage from persisted state |
| Inspect the vaccination record | Health tab | Herd | The record, or an explicit "none" |
| Advance the Night | Day clock | - | Excursions are processed and efficacy updates |
| Plan a vaccination | Health programme | Herd picker, programme picker, planned day | Shows efficacy now and expected coverage as an estimate |
| Fuel the generator | Power card | Fuel litres bounded to the tank, hours | Defaults to the hours that cover the outage, marked as an estimate |
| Read the diagnostic | Diagnostic report | Herd picker | Claimed versus effective coverage with each source date |

## Screens and panels

- **Vaccine fridge card:** current temperature, the safe threshold line, an excursion timeline with each warm period, and an efficacy meter that only falls.
- **Power card:** generator state, fuel, outage start and how many Nights the fridge has been warm.
- **Health programme card:** the planned vaccination, the roll result, and the record status written in words - "record written" or "no record".
- **Diagnostic report:** claimed coverage beside effective coverage, each with its evidence source and date.
- **Herd coverage chip:** shows the effective percentage, not the programme's intention, with a link to the diagnostic.
- **Journal:** one line per excursion, failed roll or diagnostic, with the code in plain language.
- **Empty state:** "No vaccination programme planned. Plan one from the Health tab."

## Feedback and consequences

- **Before commitment:** efficacy now, excursions so far and the expected coverage are shown; the expected value is labelled an estimate.
- **After commitment:** the record status and the effective coverage update, and the herd chip changes only when a record exists.
- **Warnings:** fridge above threshold, generator off, efficacy falling, a programme planned while the chain is broken.
- **Never hide:** a failed roll, an excursion that was counted, or the absence of a vaccination record behind a green-looking programme card.
- **Deal before commitment:** the programme preview shows efficacy now, excursions counted and the expected coverage if the roll succeeds, with the expected value labelled an estimate and the record consequence stated.
- **In-dialog receipt:** the roll and the diagnostic end in a receipt in the card - roll held or failed, record written or "no record", effective coverage and the next action - kept until dismissed.

## Progression and unlocks

- **New player:** one fridge and one herd; the first lesson is that a warm fridge changes the coverage number.
- **Mid game:** generator fuel management, repeated excursions, and the first failed vaccination roll.
- **Later:** multiple herds on one programme, a diagnostic habit, and the disease consequences of leaving a herd unprotected.
- **Mastery:** keeping the chain cold through an outage and knowing when to re-vaccinate instead of trusting an old record.

## Failure and recovery

- "The vaccine fridge is above safe temperature. Efficacy is falling. Restore power or move the vaccine." -> the generator and fridge actions.
- "The vaccination roll failed. No record was written and the herd is not covered." -> re-run the programme or wait.
- "This herd has no vaccination record, so coverage is zero." -> the programme card.
- "The generator is off. The fridge will warm each Night until power returns." -> fuel and hours.
- "The diagnostic shows a lower effective coverage than the programme claimed." -> the report lists each excursion.
- After a failed roll the herd state is unchanged except for the recorded attempt.

## Workers and automation

- The fridge check and generator maintenance are crew duties; a skipped check shows "fridge status unavailable", never "cold".
- The vet crew performs the vaccination as a work order; the record is written by the outcome, not by the order being scheduled.
- If no crew is free, the programme waits and the card says so, while the fridge keeps warming.

## Accessibility and comfort

- Keyboard path through the fridge timeline, the power controls and the diagnostic report; focus returns to the herd chip on close.
- Temperature, efficacy and coverage are icon plus text plus color; a warm fridge is never amber alone.
- Numbers carry units - degrees Celsius, percent efficacy, percent coverage, days - in tabular figures.
- Reduced motion: the efficacy meter steps to its new value without animation; the alarm banner is static.
- Plain language: "efficacy" is explained as "how well the vaccine still protects", and "excursion" as "a warm period above the safe line".
- At 360 px the excursion timeline scrolls vertically only with the safe threshold pinned, and the generator, programme and diagnostic controls are at least 44 px.
- Axe reports no serious or critical violations with the programme card and diagnostic report open; the efficacy meter exposes its percent as text.

## Player mental model and learnability

- **Prerequisites:** vaccines need cold storage, a vaccination can fail, and a record is the proof of coverage.
- **Likely misconception:** that vaccinating means covered, or that the fridge warning is cosmetic. The record status and the efficacy meter correct both.
- **First success:** running a diagnostic after a warm Night and seeing the coverage drop, then restoring power and watching it hold.
- **Teaching order:** fridge temperature -> generator power -> efficacy decay -> roll and record -> diagnostic -> disease consequence.
- **Safe practice:** practice mode with a forgiving disease hit; the fridge and programme can be reset between attempts.

## Usability risks

- **The coverage chip is read as guaranteed** - prevention: it shows the effective percentage with a date; recovery: the diagnostic report.
- **An excursion warning is missed** - prevention: a persistent fridge banner and a Journal line per warm period; recovery: the timeline shows each one.
- **A failed roll looks like success** - prevention: the record status is written in words on the programme card; recovery: the Health tab shows "no record".
- **Trust risk: claimed coverage without a record** - prevention: the chip only moves when a record exists; recovery: the diagnostic cross-checks the record.
- **The coverage chip is read as the programme's promise** - prevention: it shows the effective percent with a date and a "from the diagnostic" source; recovery: the diagnostic lists each excursion behind it.
- **A failed roll is read as pending** - prevention: the card writes "no record - the herd is not covered" in words; recovery: the re-run action sits beside it.

## Emotional experience and pacing

- **Before:** confidence - the programme is planned and the herd looks fine.
- **During:** tension as the fridge warms and the efficacy meter falls Night after Night.
- **After:** responsibility - the coverage number is lower than the plan said.
- **Peak and ending:** the peak is the diagnostic revealing degraded coverage; the ending is a restored cold chain and a record that matches. Remove the feeling that the warning was decoration.

## Juice and feedback moments

- **Fridge crosses the threshold** (level 2): the temperature band turns amber with the number and an excursion counter; reduced motion: static band; sound: one low alarm note, opt-in.
- **Vaccination record posts** (level 2): a record stamp appears with the date and effective coverage; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Held exploit: coverage is claimed without a record** (level 3): a static "Finding: coverage without a vaccination record" banner holds the herd chip until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- How visible should the excursion threshold be - a marked line or a number the player must learn?
- Should a failed roll be retryable the same day, or does each attempt cost a day?
- Does the player manage vaccine stock as well as the fridge, or only the cold chain?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Efficacy falls per documented excursion and can reach zero, not merely warn.
- [ ] A failed roll writes no vaccination record and no coverage flag.
- [ ] The diagnostic reports coverage from persisted state.
- [ ] Generator power state reaches the fridge calculation on Night.
- [ ] An unprotected herd takes the real disease hit with an observable loss.
- [ ] The fridge, programme and diagnostic cards show no raw tool name, JSON or herd id; efficacy and coverage are words with percents, not colour.
- [ ] Temperature, efficacy and coverage carry units and bounds, and the fuel field is bounded to the tank with an estimate label on the hours.
- [ ] The programme preview shows current efficacy and expected coverage before the roll, and the record status in words afterwards.
- [ ] Each roll and diagnostic ends in an in-dialog receipt, and a failed roll leaves the herd chip unchanged.
- [ ] At 360 px the fridge timeline has no horizontal overflow, and axe reports no serious or critical violations with the diagnostic open.

## Core dependencies (out of scope)

- Vaccine efficacy derived from excursion history is engine authority; the UI only displays it.
- The Night caller that applies the fridge excursion threshold is engine behavior.
- The health diagnostic and the vaccination record are engine state.
- Disease outcomes and their financial effects are engine settlement.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
