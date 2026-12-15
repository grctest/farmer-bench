# Cover crop mixes (crimson clover / rye / radish) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-15-cover-mix.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are farming the soil, not the elevator. Every cover you grow is a gift to next year's crop - nitrogen banked, weeds smothered, compaction opened, the ground held through winter. The satisfying moment is the spring service receipt: "your cover just paid the next crop," with no grain truck in sight.

## Goals

- Plan covers as part of a rotation, never as a cash crop.
- Make the payoff legible: a soil-service credit plus a nitrogen credit, rotation quality and weed suppression carried into the following crop.
- Time seeding to the autumn window and termination or grazing to spring biomass.
- Watch biomass and nitrogen potential grow, then see the effects land on the next crop.
- Learn why "harvest" for a cover means termination, not a saleable lot.

## Where it appears

- **Guided Farm:** a "Cover crop" field card with a biomass meter, a Soil Service receipt card, and a clear banner: "No elevator sale - this crop feeds the next one."
- **Manual:** the crop guide record, interseed work order, terminate and graze actions, and a soil-effects panel on the following crop.
- **AI cockpit:** the model's blend, seeding and termination decisions, with the service-credit posting and next-crop effects shown in the transcript.

## Core loop

1. **Notice:** the field card suggests a field that needs nitrogen or weed help, shows the seeding window and current biomass.
2. **Choose:** a blend (rye, crimson clover, oilseed radish), seed rate and interseed date; later terminate or graze.
3. **Confirm:** seed cost, expected nitrogen-credit range and termination date.
4. **See:** emergence, autumn biomass, winter dormancy, spring regrowth, then the Soil Service receipt.
5. **Next:** rotate into the cash crop and watch the credit, quality and weed chips appear on its card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Interseed cover | Field card "Seed cover" | Blend, date, drill | Creates a cover stand |
| Graze cover | Field card "Graze" | Herd, days | Consumes biomass and returns manure |
| Terminate cover | Field card "Terminate" | Implement, date | Returns residue and posts the service credit |
| View service receipt | Receipt card | - | Itemized nitrogen, quality, weed and $/ac effects |
| Plan next crop | Plan queue | Next crop | Previews the carried effects |

- **Seeding form:** blend is a multi-select of species with a seed rate per species (lb/ac, bounded by the drill's range, defaulting to the label rate); interseed date is a picker restricted to the open autumn window, and the drill is a picker of free drills - no typed ids.
- **Graze and terminate:** the herd picker lists only herds with available forage days, grazing days default to the biomass that keeps residue cover (1-30 whole days), and the termination date defaults to the first spring-window day with the implement chosen from the farm's list.

## Screens and panels

- **Cover mix field card:** species chips (rye, clover, radish), a biomass bar with a numeric value, nitrogen-credit potential, termination window and the "not a cash crop" banner.
- **Blend picker:** each species with its role and seed rate, plus a soil-goal selector - "I need nitrogen", "I need weed suppression", "I need compaction relief" - that explains the tradeoffs.
- **Termination planner:** date, biomass, expected nitrogen credit, rye seed-set risk and any conflict with the following crop's planting date.
- **Soil Service receipt:** an itemized card with icons and one-line explanations for each effect and where it lands.
- **Next-crop planner:** carried effects as chips on the following crop card, with a "from your cover" label.

## Feedback and consequences

- **Before seeding:** seed cost, expected outcome range, and a warning when the window is closing.
- **Before termination:** a plain tradeoff - "Terminate now: about X lb N banked. Wait 10 days: more biomass, but rye may set seed and delay the next crop."
- **After termination:** the receipt posts to the inbox, the field card flips to "terminated", and the next crop card gains effect chips.
- **Winterkill:** partial biomass and a reduced credit, explained in one sentence.
- **No sale path:** there is no price and no Sell button for a cover lot. If a player looks for one, the UI explains "Cover crops don't go to the elevator - their value is credited to the soil and the next crop."
- **Deal before commitment:** the blend picker's Review step shows seed cost, the expected nitrogen-credit range (labelled a range, not a promise) and the earliest termination date on one card before seeding.
- **Receipt stage:** termination ends on a receipt inside the dialog with the nitrogen, quality, weed and $/ac lines and a "Plan the next cover" action; the same card posts to the inbox, so the dialog never closes into a toast.

## Progression and unlocks

- The first cover is guided with a simple rye-only blend and a single terminate step.
- Blend choice, grazing and multi-field planning unlock after the first successful service receipt.
- Later seasons add comparison of cover strategies across fields in the season recap.

## Failure and recovery

- Failed establishment offers Replant with the likely cause.
- Late termination shows a weed warning and a reduced next-crop benefit.
- A blocked grazing action without a herd shows "Requires a herd" and a link to the herd panel rather than a dead button.
- Any attempted sale of a cover lot is blocked with an explanation, never a cash payout and never a raw error code.

## Workers and automation

- A drill crew and machine are booked for seeding; termination uses an implement and crew.
- The plan queue can schedule seeding and termination windows, and the advisor may suggest "terminate before rye heads" - suggestion only in Manual.

## Accessibility and comfort

- The biomass bar always shows its text value; color is never the only signal.
- Full keyboard path through blend picker, date, confirm and receipt.
- Effect icons have text labels; the receipt reads cleanly to a screen reader line by line.
- Reduced motion removes growth animation but keeps the numeric changes.
- The blend picker and receipt read in one column at 360 px with no horizontal overflow; species chips and the soil-goal selector are 44 px targets.
- Axe reports no serious or critical violations on the blend picker and receipt; each effect icon's accessible name is its visible label ("nitrogen credit 42 lb/ac"), not just the glyph.

## Player mental model and learnability

- **Prerequisites:** the student can plan a rotation and read a field card; no market knowledge is needed because a cover has no sale lot.
- **Likely misconception:** every crop ends in a sale. The "No elevator sale - this crop feeds the next one" banner and the absent Sell button must make termination the harvest.
- **First success:** interseed rye in the autumn window, terminate in spring, and read the Soil Service receipt that credits nitrogen, quality and weed suppression to the next crop.
- **Teaching order:** what a cover is for, the seeding window, biomass and nitrogen potential, termination timing, grazing, reading the receipt on the next crop.
- **Safe practice:** the first cover is a guided rye-only blend with one terminate step, and the termination planner shows early-versus-late tradeoffs before confirming.

## Usability risks

- **Looking for a Sell button** - prevention: the cover lot has no price and no sale action; recovery: the UI explains "Cover crops don't go to the elevator - their value is credited to the soil and the next crop."
- **Terminating too late** - prevention: the planner warns about rye seed-set risk and a delayed next planting; recovery: the receipt shows the reduced benefit and a weed-pressure chip.
- **Grazing without a herd** - prevention: the action is disabled with "Requires a herd" and a link; recovery: the herd panel opens from the same card.
- **Expecting a bigger credit than the biomass earned** - prevention: the receipt itemizes each effect and the range was shown at seeding; recovery: winterkill is explained in one sentence with the reduced credit.
- **The nitrogen range read as a settled credit** - prevention: every pre-termination figure is labelled a range and the receipt shows the settled number beside it; recovery: the receipt explains any shortfall in one sentence.
- **A termination dialog that traps the player on a date conflict** - prevention: Escape closes it with a discard guard and focus returns to the field card; recovery: the draft keeps the chosen blend and date so nothing is retyped.

## Emotional experience and pacing

- **Before:** stewardship curiosity - farming the soil, not the elevator.
- **During:** quiet watching, a biomass bar rising over winter, a termination decision with a real tradeoff.
- **After:** the small pride of a receipt that pays the next crop.
- **Peak and ending:** the Soil Service receipt is the peak; the next crop's inherited effect chips are the ending. Remove the feeling that the cover year was idle.

## Juice and feedback moments

- **Termination posts** (level 3): the receipt lands in the inbox and its line items tick onto the next crop's chips; reduced motion: the receipt appears fully posted; sound: opt-in soft stamp.
- **Biomass grows** (level 1): the bar advances with its numeric value; reduced motion: same numbers; sound: none.
- **Blocked sale attempt** (level 1): the explanation card appears in place of a price; reduced motion: same; sound: none.

## Open questions

- Does a receipt with four effect lines teach the value better than a single "cover bonus" number?
- Is the early-versus-late termination tradeoff concrete enough to be a real choice?
- Should grazing be offered in the first cover season, or wait for the first receipt?

## Acceptance criteria

- [ ] A student can explain what a cover crop earns without ever seeing a sale.
- [ ] The service receipt lists each effect and where it lands.
- [ ] No UI ever offers a Sell action for a cover lot.
- [ ] Early-versus-late termination tradeoffs are previewed before confirmation.
- [ ] Grazing is discoverable when a herd exists and clearly disabled with a reason otherwise.
- [ ] The next crop visibly shows the effects it inherited.
- [ ] The flow is completable with a keyboard only.
- [ ] Blend, drill, herd and implement are pickers; no player surface asks for a typed entity id.
- [ ] Seed rate and grazing days are bounded, unit-labelled and defaulted to a safe value.
- [ ] The nitrogen credit is shown as a labelled range before seeding and as a settled line on the receipt.
- [ ] The blend picker and receipt fit 360 px without horizontal overflow and are axe clean.
- [ ] Every effect chip on the next crop names its source ("from your rye cover") and its unit.

## Core dependencies (out of scope)

- Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality must be exposed by the server to be shown honestly.
- Grazing needs herd interaction; a no-herd persona cannot use it.
- Residue decay and the per-field-year service-credit watermark are engine-side bookkeeping the UI can only display.
