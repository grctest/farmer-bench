# Lime - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-03-lime.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The agronomist's report says the field is sour, and you can see it: pale plants and fertilizer that never seems to work. You spread lime now, wait out the lag, and next season the crop finally uses what you feed it.

## Goals

- Show field pH against the crop's comfortable band and explain why it matters in plain language.
- Let the player buy lime in tons, line up the lime-capable spreader, and apply at a chosen rate.
- Make the lag honest: pH moves over time, not on the day of spreading; the card says when movement begins.
- Cap the benefit: more lime is not better; the pH ceiling is shown and respected.
- Show the payoff: better pH -> better nutrient availability -> better yield and quality.

## Where it appears

- **Guided Farm:** `Soil pH` card in the field drawer; `Lime recommended` suggestion; a spreader-requirement chip; the lime application card in the plan queue.
- **Manual:** `More tools` -> `Nutrients` -> `Apply lime`; spreader kit check; ton inventory panel.
- **AI cockpit:** a soil timeline with pH, lime applications and the model's reason.

## Core loop

1. **Notice** - the soil card shows `pH 5.6 - below the crop band (6.0-6.8)`.
2. **Read** - the lime card recommends tons per acre, shows the price, the ceiling and the lag.
3. **Check equipment** - the spreader chip is green (`Lime spreader available`) or red with a link to hire or buy one.
4. **Apply** - review tons, cost and expected pH by a future day; confirm.
5. **See** - the field shows `Lime applied - pH begins to move after N days`; later the pH gauge rises and the nutrient panel shows better sufficiency; the harvest report credits the change.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy lime | Shop > Inputs | Tons | Debits cash once, adds ton inventory |
| Check spreader | Lime card | - | Shows whether a lime-capable spreader is available |
| Apply lime | Field -> Lime | Field, tons/acre | Queues the application, consumes tons |
| View pH trend | Field -> Soil | - | pH history with target band |
| Adjust rate | Application wizard | Tons/acre | Recomputes cost and expected pH, capped at the ceiling |
| Cancel queued load | Plan queue card | Confirm | Returns the order before it executes |

- Tons per acre is a bounded stepper with a `t/ac` or `t/ha` unit chip, a default at the recommendation and a hard cap at the pH ceiling; the field is a picker showing its pH, and the spreader row is a picker of available machines rather than a capability id.

## Screens and panels

- **pH gauge:** the current pH on a band from acid to alkaline, with the crop's comfortable range highlighted and `low / in band / high` in words.
- **Lime card:** `Recommended 2.1 t/ac`, `Price $X/t`, `pH ceiling 7.0`, `pH starts moving after N days`, and `Spread by Day 40 to affect this crop`.
- **Lag timeline:** a strip `Spread -> first movement -> settled`, with dates, so the lag is visible rather than surprising.
- **Spreader chip:** `Lime spreader: available` or `not available` with `Hire contractor` / `Buy spreader` links.
- **History:** lime loads by field and season with tons, cost and the pH result.
- **Empty state:** `No lime in the shed` with a `Buy` shortcut.

## Feedback and consequences

- **Before commitment:** tons, cost, expected pH change, the lag, and whether a spreader is lined up.
- **On application:** inventory down, cash down once, a journal line and a plan-queue card.
- **While waiting:** the field says `Lime working - pH movement begins Day N`; no immediate credit is shown.
- **After the lag:** the pH gauge rises, the nutrient panel updates, and the field delta card explains the change.
- **Warnings:** `Rate above the pH ceiling - the extra lime is wasted`, `No lime spreader available - hire one or your load waits`, `This field will not move before harvest`.
- **In-dialog receipt:** the queued load ends on a receipt with the field, tons, cost, expected pH by a future day and the spreader used, with `Lime another field` beside `Done`.
- **The deal before the commitment:** the review shows pH now, the capped rate, tons, cost, expected pH by the movement date and the spreader status together; the expected pH is labelled an estimate with the lag named.

## Progression and unlocks

- Unlocks with the first soil test showing low pH, or the `Sweeten the soil` objective.
- Tutorial 1: read the pH band. Tutorial 2: apply lime with a spreader lined up. Tutorial 3: compare the nutrient panel before and after the lag.
- Later layers: zone-based lime, a two-season pH plan, and a `Soil steward` badge for bringing a field into band without overshooting.

## Failure and recovery

- `No lime spreader available.` Offers a contractor or the equipment dealer and keeps the load ready.
- `No lime in inventory.` Offers `Buy` and keeps the form filled.
- `This rate is above the pH ceiling.` Shows the capped rate and explains why.
- `Hopper capacity exceeded - split into two loads.` Offers the split.
- A rejected load consumes nothing and posts nothing.

## Workers and automation

- Spreading is a work order with the lime-capable spreader and a crew; the plan queue shows hours and fuel.
- Automation can remind the player when a field drops below its crop's pH band.
- The AI cockpit shows the model's rate and timing choice with the expected pH path.

## Accessibility and comfort

- pH carries a number and a word; the gauge is not colour-only.
- Tons show `t/ac` or `t/ha` per the unit setting, always with the unit.
- The lag timeline is readable as plain text and dates.
- The wizard is keyboard-complete with focus return.
- Reduced motion removes the gauge sweep and shows the final value.
- At 360 px the pH gauge, lag timeline and wizard stack in one column with no horizontal overflow, and the tons stepper keeps 44 px targets.
- Axe is clean with the lime wizard open (no serious/critical); the pH field is named `pH` matching its visible label, and the spreader chip's text is read as available or not available, not by colour.

## Player mental model and learnability

- **Prerequisites:** the student knows pH exists, that a crop has a comfortable band and that fertilizer works better when pH is right.
- **Likely misconception:** spread lime and the pH rises today. The lag timeline must be visible before the load is committed, with the "starts moving after N days" date.
- **First success:** line up the lime spreader, apply a recommended load and watch the pH gauge move after the lag.
- **Teaching order:** read the pH band, check the spreader, apply within the ceiling, wait out the lag, compare the nutrient panel.
- **Safe practice:** a field with no crop at risk this season, so the lag can be observed without a harvest stake.

## Usability risks

- **Queuing a load with no spreader** - prevention: the spreader chip is checked before the wizard will queue; recovery: `Hire contractor` or `Buy spreader` links keep the load ready.
- **Overshooting the pH ceiling** - prevention: the rate input caps at the ceiling and explains the wasted tons; recovery: the review shows the capped rate before confirmation.
- **Expecting a harvest credit too soon** - prevention: the field says `Lime working - pH movement begins Day N`; recovery: the lag timeline shows spread, first movement and settled dates.
- **The expected pH read as settled on the day of spreading** - prevention: it is a forecast with the lag date and an `estimate` label; recovery: after the lag the gauge shows the measured pH and the report attributes the change.
- **An untested field shown as needing lime** - prevention: a field with no soil test shows `pH not tested` and offers the test rather than a recommendation; recovery: the recommendation appears only once a measured pH exists.

## Emotional experience and pacing

- **Before:** a sour field and a nagging sense that inputs are not paying off.
- **During:** patient planning - tons, spreader, cost, the wait.
- **After:** delayed gratification when next season's nutrient panel finally improves.
- **Peak and ending:** the pH gauge crossing into band is the peak; the harvest report crediting the change is the ending.

## Juice and feedback moments

- **Lime load queued** (level 1): the plan-queue card appears with tons and cost, and the pH status reads `Lime working`; reduced motion: instant card; sound: none.
- **pH gauge enters band** (level 3): the gauge settles into the highlighted band after the lag; reduced motion: final value with the word `in band`; sound: none.
- **Spreader missing** (level 1): the chip is red with the two links; reduced motion: same; sound: none.

## Open questions

- Is the lag best taught by a countdown, a date, or a before/after nutrient panel?
- Should lime be purchasable in tons only, or also in acres covered, which students may find more intuitive?
- How do we show a rate capped at the ceiling without making the player feel scolded?

## Acceptance criteria

- [ ] A student can explain why lime is applied now but helps later.
- [ ] The pH band, recommendation, ceiling and lag are visible before the load is committed.
- [ ] A missing spreader is caught before the application is queued.
- [ ] Over-application past the ceiling is capped or warned with a reason.
- [ ] pH visibly moves after the lag and the nutrient panel reflects it.
- [ ] Cash and ton inventory move exactly once.
- [ ] Rejections leave the form and inventory intact.
- [ ] No raw tool name, JSON or spreader id appears on the lime surface; the field is chosen by name with its pH and the spreader by its name.
- [ ] Tons are bounded (recommendation band, hard cap at the ceiling), unit-labelled and defaulted, and the expected pH is labelled a forecast with its lag date.
- [ ] The review shows pH now, capped rate, tons, cost, expected pH and spreader status together, and a queued load ends in a receipt.
- [ ] An untested field shows `pH not tested` and no recommendation; a test names that behaviour.
- [ ] At 360 px the wizard has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The pH response curve, the lag length, the pH ceiling, `phQualityFactor` and the ton conversion are engine-owned.
- Spreader capability and hopper capacity are equipment rules owned by the machinery seam.
- Whether lime can be applied in any season or only in a window is an engine rule.
