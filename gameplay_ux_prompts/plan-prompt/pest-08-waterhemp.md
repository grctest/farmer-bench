# Waterhemp - gameplay UX prompt

> Adapted from `prompts/plan-prompt/pest-08-waterhemp.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Waterhemp is the weed that outsmarts you. You walk the row, see escapes above the canopy, and realize your herbicide choice is also a bet on next year's seedbank and this year's resistance. The fantasy is being a weed scientist with a wallet: cheap $18/acre control now, or a resistant mess later.

## Goals

- Make weed pressure visible in the field and in the **seedbank trend**.
- Let the player choose a tool from a published ladder (herbicide, cultivation, mechanical options) with honest cost and 85% efficacy.
- Make resistance a first-class, visible consequence of repeated same-mode choices.
- Warn about carryover/plant-back restrictions before the player commits to next season's crop.
- Make waterhemp competition cost up to 30% of yield on corn, early corn and soybean.
- Keep the 250 degree-day band advisory, not a guarantee.

## Where it appears

- **Guided Farm:** field weed map with patches; "Waterhemp" chip; Inbox "Waterhemp escapes spotted"; Plan-queue "Cultivate field" / "Herbicide pass"; suggestion "Resistance is rising - rotate your tool"; plant-back warning when choosing next crop; journal.
- **Manual:** More Tools -> Weed management; tool ladder table; spray/cultivate work order; seedbank chart; resistance panel; pest encyclopedia; field history.
- **AI cockpit:** pressure/seedbank chart, tool decision trace, resistance trajectory, yield-loss attribution.

## Core loop

1. **Notice** weeds in a scout or an alert.
2. **Inspect** pressure, growth stage, seedbank and resistance.
3. **Choose** a tool from the ladder with its cost and mode.
4. **Confirm** with cost, efficacy, resistance effect and any plant-back restriction.
5. **See** pressure fall and seedbank/resistance change.
6. **Harvest** and read yield loss.
7. **Plan** next season's rotation with carryover warnings visible.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field card -> Scout | Field | Pressure, stage, patches, seedbank note |
| Read profile | Weed chip -> Details | - | Hosts, band, $18/acre reference, 85% efficacy, 30% max loss |
| Choose tool | Weed drawer -> Tool ladder | Tool | Shows cost, mode, efficacy, resistance effect |
| Apply | Confirm -> Apply | Field, acres | Work order; cost charged from state |
| Cultivate | Ladder -> Cultivation | Field | Mechanical control; different resistance profile |
| Inspect seedbank | Seedbank chart | - | Trend and drivers |
| Set alert | Drawer -> Bell | Pressure or resistance | Inbox alert |
| Plant next crop | Planner | Crop | Plant-back check runs first |
| Set acres | Tool ladder -> Apply | Whole-number stepper, 1 to field acres, default the whole field | $/acre x acres, resistance delta and plant-back preview update live |
- **Picker over id:** tools are chosen from labelled ladder rows with mode, efficacy and plant-back beside each, never a product id; the plant-back crop picker lists allowed crops first and blocked ones with the wait period.

## Screens and panels

- **Weed map:** field grid with patch intensity; a legend (light / moderate / heavy).
- **Seedbank chart:** multi-year line with "this season's deposits" and "removed by control".
- **Tool ladder table:** tool, mode, $/acre, efficacy, resistance effect, plant-back restriction, notes.
- **Resistance panel:** mode history, resistance level, and a plain sentence about what it reduces.
- **Plant-back dialog:** "This herbicide can restrict next season's crop" with allowed crops and a wait period.
- **Treatment preview:** cost x acres, expected pressure drop, resistance delta, carryover warning.

## Feedback and consequences

- **Before:** cost, efficacy, resistance delta and any plant-back restriction.
- **After:** pressure and seedbank delta, resistance change, ledger line and journal.
- **Carryover refusal:** "You cannot plant soybean here yet - the herbicide's plant-back window has not passed." Offer a valid crop or wait.
- **Resistance:** "Waterhemp resistance is high; the same tool now controls far less."
- **Seedbank:** "Your seedbank fell by 12% - fewer escapes next year."
- **Advisory band** never money.
- **Receipt:** applying a tool ends in-dialog with the settled deltas - "Cultivated 40 acres - $720 - pressure 70 -> 18, seedbank -8%, resistance unchanged" - plus any plant-back note for next season, with "Apply another tool" and "Done".
- **Deal line:** Review shows the tool, the cost and the two future costs - "Herbicide A - 40 acres - $720 - resistance +1, soybean plant-back 10 months" - so this year's spend and next year's constraint are one glance.

## Progression and unlocks

- Basic scouting and one herbicide tool from the first crop season.
- Cultivation and tool rotation after the first resistance warning.
- Seedbank panel after the first harvest with weeds present.
- Plant-back planner after owning a second crop option.
- Mastery: lower the seedbank over three seasons, keep resistance low, and keep yield loss under a target.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Wrong stage | "Waterhemp is too large for this tool." | Choose a stronger tool or cultivate |
| No cash | "The pass needs $720; you have $200." | Sell, borrow or treat fewer acres |
| Plant-back blocked | "This crop cannot follow that herbicide yet." | Choose an allowed crop or wait |
| Resistant escapes | "The same mode is failing - resistance is high." | Rotate mode or cultivate |
| Duplicate | "Already applied today - no double charge." | Field history |
| Forged cost/efficacy | No editable cost or efficacy | Read-only ladder values |

## Workers and automation

- Crew duty "Scout for weeds weekly"; sprayer/cultivator work orders.
- Automation: "Alert on resistance threshold", "Queue cultivation for approval", "Block planting when plant-back is not met" (guard, not action).
- No auto-application without confirmation.

## Accessibility and comfort

- Keyboard path through map, ladder and confirm.
- Patch intensity uses pattern + text, not color alone.
- Units: $/acre, %, seeds or index, days, acres.
- Charts have text summaries and reduced-motion options.
- Plant-back dialog reads as a clear list of allowed/blocked crops.
- At 360 px the weed map, ladder table and seedbank chart stack without horizontal overflow; the ladder becomes one card per tool that keeps every column as a labelled line.
- 44 px targets on the ladder rows and the apply footer; axe clean with the drawer open; the patch legend's accessible name matches its words (light / moderate / heavy).

## Player mental model and learnability

- **Prerequisites:** the student has scouted a field and knows weeds compete with the crop.
- **Likely misconception:** one good herbicide solves weeds. The tool ladder shows cost, efficacy, resistance effect and plant-back for each tool, and the seedbank chart shows the multi-year bill.
- **First success:** scout a patchy field, pick one tool from the ladder, and see pressure fall with the resistance and seedbank deltas reported.
- **Teaching order:** the weed map, the tool ladder, resistance, the seedbank, then plant-back.
- **Safe practice:** a refused application is specific and recoverable, and the ladder can be browsed before committing.

## Usability risks

- **Repeating one mode until it fails** - prevention: the resistance panel warns and the ladder flags the mode history; recovery: cultivation offers a different resistance profile.
- **Planting a crop behind a carryover herbicide** - prevention: the plant-back dialog runs first with allowed crops and a wait period; recovery: "Choose an allowed crop or wait" keeps the plan.
- **Judging control by this season only** - prevention: the seedbank line shows this season's deposits and removals; recovery: the multi-year trend explains fewer escapes next year.
- **Treating the advisory degree-day band as a guarantee** - prevention: the band is tagged advisory; recovery: the settled pressure is the decision input.
- **A tool disabled by plant-back without the reason** - prevention: the ladder row says "Blocked: soybean plant-back 4 months" in text; recovery: an allowed crop or cultivation is offered in the same row.
- **A missing seedbank at season one read as an empty bank** - prevention: "no seedbank history yet" with the first deposit shown after harvest; recovery: the chart explains the first data point rather than drawing zero.

## Emotional experience and pacing

- **Before:** annoyance at escapes above the canopy.
- **During:** strategic thinking - this year's cost against next year's resistance and seedbank.
- **After:** satisfaction when the seedbank falls, or a clear lesson when resistance rises.
- **Peak and ending:** the first season where the seedbank visibly drops is the peak; the plant-back-aware rotation plan is the ending.

## Juice and feedback moments

- **Tool applied** (level 2): the weed map patches fade and the ledger line posts; reduced motion: static patch change; sound: sprayer or cultivator, opt-in.
- **Seedbank chart** (level 1): the line updates with deposits and removals labelled; reduced motion: static values; sound: none.
- **Resistance rise** (level 1): the panel sentence explains what is reduced; reduced motion: same; sound: none.
- **Plant-back refusal** (level 1): the dialog lists allowed and blocked crops clearly; reduced motion: same; sound: none.

## Open questions

- Do students plan across three seasons well enough for the seedbank chart to pay off?
- Is the plant-back rule understood as a future constraint, or only as an error?
- Which tool should be the tutorial default so the first choice teaches rotation?

## Acceptance criteria

- [ ] A student can scout waterhemp, pick a tool and understand the cost without JSON.
- [ ] The ladder shows efficacy (85%), resistance effect and plant-back restriction.
- [ ] Resistance visibly rises with repeated same-mode use and reduces control.
- [ ] Seedbank trend responds to control choices.
- [ ] Plant-back is refused with a specific, recoverable message.
- [ ] Yield loss up to 30% reaches the harvested lot and sale.
- [ ] The advisory band is never money.
- [ ] The AI cockpit explains the tool choice and resistance bet.
- [ ] No tool id, mode code or JSON appears on the ladder or receipt; each tool has a plain name and a one-line mode.
- [ ] Acres is bounded and defaults to the field; $/acre, %, months and days carry units, and the reference cost is labelled as one.
- [ ] The Review step shows cost, resistance delta and plant-back together before Apply, and the receipt settles the same lines.
- [ ] A missing seedbank history reads "no history yet", not zero; a blocked tool names its plant-back reason in text.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the plant-back refusal.

## Core dependencies (out of scope)

- Weed species charge economics, tool ladder contents and efficacy values.
- Seedbank and resistance models, carryover plant-back windows.
- Degree-day band (advisory-only today), threshold and settlement wiring.
