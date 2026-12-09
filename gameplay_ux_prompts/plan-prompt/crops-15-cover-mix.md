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

## Acceptance criteria

- [ ] A student can explain what a cover crop earns without ever seeing a sale.
- [ ] The service receipt lists each effect and where it lands.
- [ ] No UI ever offers a Sell action for a cover lot.
- [ ] Early-versus-late termination tradeoffs are previewed before confirmation.
- [ ] Grazing is discoverable when a herd exists and clearly disabled with a reason otherwise.
- [ ] The next crop visibly shows the effects it inherited.
- [ ] The flow is completable with a keyboard only.

## Core dependencies (out of scope)

- Biomass-driven nitrogen credit, weed-pressure reduction and rotation quality must be exposed by the server to be shown honestly.
- Grazing needs herd interaction; a no-herd persona cannot use it.
- Residue decay and the per-field-year service-credit watermark are engine-side bookkeeping the UI can only display.
