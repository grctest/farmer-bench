# Herbicide carryover - gameplay UX prompt

> Adapted from `prompts/plan-prompt/weed-02-herbicide-carryover.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Last year's spray is still in the soil, and you can almost feel it when you walk the field in spring. You want to see the residue clock ticking down, know which crops are safe to plant now, and never lose a stand because you planted into a chemical you forgot about.

## Goals

- Show herbicide residue as a field meter that decays over time, faster on soils with more organic matter.
- Make the plant-back restriction concrete: which crops are allowed, how many days remain, and why.
- Refuse a risky planting with a specific reason and a useful alternative, without destroying anything.
- Keep the spray that caused it traceable: product, date, field and cost in one history list.
- Teach patience and rotation as tools, not punishment.

## Where it appears

- **Guided Farm:** `Residue` chip on field cards after a spray, a Soil detail card, a planting warning in the action dialog, journal and inbox.
- **Manual:** field detail `Soil` tab; `More Tools` -> `Crops` planting forms with the residue check; spray history in Records.
- **AI cockpit:** a `Planting decision` view showing the residue value, the required wait and the model's choice.

## Core loop

1. **Notice** the residue chip after a herbicide pass and the plant-back warning when planning the next crop.
2. **Open** the Soil card: residue level, organic matter, days to safe planting, and the crop table.
3. **Choose** a safe crop now, wait, or plant a tolerant crop.
4. **Confirm** a planting that passes, or read the refusal and pick the suggested alternative.
5. **Watch** the countdown fall each day and the chip clear when the field is safe.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View residue | Field card > Soil | Field | Meter, days to safe, crop table |
| Plant crop | Field action | Field, crop, date | Passes or refuses on the plant-back gate |
| Choose a tolerant crop | Planting dialog | Crop | Shows crops allowed today |
| Wait for clearance | Planting dialog | - | Shows the date the field becomes safe |
| View spray history | Records | Field, year | Product, date, area and cost |
| Scout field | Field card | Field | Confirms visible carryover injury |

## Screens and panels

- **Residue card:** meter with band (`clear`, `low`, `caution`, `restricted`), organic matter %, days remaining, and the last spray.
- **Crop table:** crop rows with `safe today`, `safe in N days`, or `not recommended`, and a short reason.
- **Planting dialog:** the chosen crop, the seed cost, and a residue row that is green `Plant-back met` or red `Plant-back not met - 28 days required, 9 days left`.
- **Spray history:** date, product, field, acres, cost, and a link to the residue it created.
- **Empty state:** "No herbicide residue recorded on this field."

## Feedback and consequences

- **Before planting:** the residue check is shown with the required days and the earliest safe date.
- **After a spray:** the residue appears immediately on the field card and the history.
- **After a legal planting:** the receipt confirms the check passed and the residue at planting.
- **Warnings:** residue high for the intended crop, planting date within the restriction, organic matter low (slow decay).
- **Never hide:** which crop is restricted and why; the wait is always presented with an end date, not just a number of days.

## Progression and unlocks

- **New player:** introduced after the first herbicide pass, with a short "wait before planting" tutorial.
- **Mid game:** rotation planning around residue; tolerant crops.
- **Later:** cover crops and organic matter management as a way to speed clearance, and mastery badges ("No stand lost to carryover").

## Failure and recovery

- `Plant-back not met for canola: 28 days required, 9 remaining.` -> `Plant a tolerant crop` or `Wait until day 157`.
- `This crop is not recommended after the last product.` -> shows the safe list.
- `Not enough cash for the seed` -> shows the gap.
- The refusal is a dialog row, not a crash; the field is unchanged and the plan can be edited.

## Workers and automation

- Planting is a work order; the crew panel shows who is booked and the field's residue status on the order card.
- The AI planner can propose a rotation that respects residue; every proposal shows the crop table.
- AI mode: the cockpit explains why a planting was refused.

## Accessibility and comfort

- Keyboard path through the Soil card, the crop table and the planting dialog.
- Bands use words and icons; the meter is also numeric.
- The crop table is a real table with headers and row descriptions.
- Units: days, %, ¢.
- Reduced motion: the countdown updates without animation.

## Player mental model and learnability

- **Prerequisites:** the student knows a spray can persist in soil and that crops differ in tolerance.
- **Likely misconception:** once the spray is done, planting is free. Carryover residue keeps a plant-back window open, and it decays faster on soils with more organic matter.
- **First success:** read the residue chip, open the Soil card, and plant a tolerant crop (or wait) with the plant-back row green.
- **Teaching order:** the residue chip after a spray, the Soil card and crop table, the planting gate, then rotation and organic matter.
- **Safe practice:** the first tainted field is small and the crop table suggests a tolerant crop, so the student can still plant something.

## Usability risks

- **Planting into the restriction window** - prevention: the planting dialog shows a red `Plant-back not met - 28 days required, 9 days left` row before confirm; recovery: the dialog offers `Plant a tolerant crop` or `Wait until day 157`.
- **Reading the wait as a bare number** - prevention: every wait is shown with an end date; recovery: the Soil card counts the days down and clears the chip.
- **Forgetting which spray caused the residue** - prevention: the residue card names the last spray; recovery: the spray history links each entry to the residue it created.
- **Trusting low organic matter as safe** - prevention: the card warns that low organic matter slows decay; recovery: the crop table recalculates the days.

## Emotional experience and pacing

- **Before:** mild anxiety at the residue chip in spring.
- **During:** careful comparison of crops and dates.
- **After:** relief when the planting row turns green; patience when waiting is the right call.
- **Peak and ending:** a legal planting with a receipt is the peak; the chip clearing is the ending. Remove the feeling that the game is punishing a past, forgotten mistake.

## Juice and feedback moments

- **Planting passes the gate** (level 2): the plant-back row turns green and the seed icon lands on the field; reduced motion: instant row change; sound: none.
- **Countdown day ticks** (level 1): the days-left number decreases and the band may step down; reduced motion: same; sound: none.
- **Chip clears** (level 1): the residue chip fades from the field card; reduced motion: instant removal; sound: none.

## Open questions

- Does the crop table answer "what can I plant today" fast enough, or should it sort safe-today crops first?
- Is waiting ever engaging, or does it need a parallel task to fill the days?
- Do students connect organic matter to decay speed without a lesson?

## Acceptance criteria

- [ ] A student can see residue and the earliest safe planting date without reading JSON or a tool name.
- [ ] The planting dialog shows the plant-back check and the crop's status before confirming.
- [ ] A restricted planting is refused with the required days and an alternative.
- [ ] A safe planting succeeds and is receipted.
- [ ] Residue decays visibly over days and clears the chip.
- [ ] The spray that caused the residue is traceable in history.
- [ ] The refusal appears in the journal and changes nothing.

## Core dependencies (out of scope)

- Residue decay rates, plant-back days per unit and crop tolerance lists are engine and catalog rules.
- Organic matter effects on decay are engine calibration.
- Injury to a planted crop from carryover is engine yield modelling.
