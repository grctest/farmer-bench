# Corn-to-soybean rotation seam - gameplay UX prompt

> Adapted from `prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the long-view planner. The fantasy is seeing the farm as a chain across years: the corn year hands its appetite and its penalties to the soybean year, and the soybean year pays nitrogen forward. Getting the rotation right feels like a puzzle clicked into place - the field's history card tells a story, and you are writing the next chapter.

## Goals

- Make multi-season planning visible: what each field grew, in order, and what it carries forward.
- Show the continuous-corn penalty and its release when soybean intervenes.
- Show the soybean establishment bonus after corn and the legume nitrogen credit at harvest.
- Prove the hand-off is durable: the same rotation works twice, and a broken sequence fails safely.
- Teach why rotation is agronomy, not just a menu choice.

## Where it appears

- **Guided Farm:** a "Rotation story" card on each field, with the last four crops as a timeline and a next-crop suggestion that explains its bonus or penalty.
- **Manual:** the field history panel, crop planner with a rotation-warning chip, and the nutrient reconciliation on the harvest summary.
- **AI cockpit:** a replay view of the rotation over two cycles, showing the penalty, the establishment bonus and the nitrogen hand-off as separate, inspectable events.

## Core loop

1. **Notice:** a field card shows its crop history and a "corn after corn" or "soybean after corn" chip.
2. **Choose:** the next crop from the planner, with a preview of the rotation effect.
3. **Confirm:** the planting dialog shows the expected penalty or bonus before seed is booked.
4. **See:** growth and harvest with the effect attributed in the field log.
5. **Next:** the harvest summary banks or debits nutrients, and the history card adds the new row.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View field history | Field card "History" | - | Last four crop years with effects |
| Plan next crop | Plan queue or planner | Crop, field | Preview of rotation bonus or penalty |
| Plant | Action dialog | Seed, machine | Books seed with the rotation effect applied |
| Harvest | Work order | Field | Debits removal and banks the legume credit |
| Compare rotation | History panel | Two plans | Side-by-side expected yield and nitrogen |

- **Planner controls:** the next crop is a picker whose options carry the rotation effect chip ("soybean after corn: establishment bonus"), seed and machine are pickers, and the comparator selects two plans from the farm's own history rather than typed years.
- **History controls:** each timeline row expands in place, and a history gap is a flagged row with a "repair" action - never an editable year field the player must guess at.

## Screens and panels

- **Field history timeline:** a horizontal four-row strip (corn, soybean, corn, ...) with icons and year labels; each row expands to show what it carried.
- **Rotation chip:** green "Soybean after corn: establishment bonus", amber "Corn after corn: 5/10/15% yield penalty", with a tooltip explaining the cap.
- **Next-crop preview:** expected yield factor, nitrogen credit or debit, and a plain sentence.
- **Harvest reconciliation:** "Corn removed X lb N. Soybean fixed Y lb N. Your soil pool changed by Z."
- **Two-cycle comparator:** a small chart of the same rotation run twice, with the second cycle's outcome.

## Feedback and consequences

- **Before planting:** the rotation effect is shown in the confirm dialog, never discovered after harvest.
- **At harvest:** nutrient removal and fixation are itemized in the summary and the ledger.
- **Penalty release:** when soybean breaks a corn streak, the field card celebrates "rotation reset" and shows the bonus.
- **Out-of-order history:** a missing year is flagged as "history gap" and the effect is explained conservatively rather than silently skipped.
- **Deal before commitment:** the planting dialog restates the rotation effect (the establishment bonus, or the 5/10/15% penalty step and cap), seed cost and the expected yield factor before seed is booked.
- **Receipt stage:** the harvest reconciliation stays in the dialog as a receipt - corn removed, soybean fixed, soil-pool change - with "Plan next year" and a link to the history row it wrote.

## Progression and unlocks

- The history card starts with one year of data and fills as seasons pass.
- The two-cycle comparator unlocks after the first completed rotation.
- Advanced planning (comparing a second field's rotation) unlocks after a full corn-soybean-corn cycle.

## Failure and recovery

- A missing or out-of-order history row produces a non-destructive warning and a "repair history" explanation; it never blocks play.
- A planned corn-after-corn shows the penalty before confirmation, with soybean as a one-click alternative.
- If a harvest fails, no nitrogen is banked; the summary says so and the history row is not written.

## Workers and automation

- No new crew: the seam rides on existing planting and harvest work orders.
- The advisor may flag "third corn year - consider soybean"; the copilot can propose the rotation, and the player approves.

## Accessibility and comfort

- The timeline is keyboard-navigable with each row announced as "Year N: corn, penalty applied".
- Effects use text and icon as well as color.
- Numbers are tabular with units (lb N/ac, %, bu/ac).
- Reduced motion keeps the timeline static.
- The four-year timeline and comparator fit 360 px with no horizontal overflow; each timeline row expands from a 44 px target.
- Axe reports no serious or critical violations in the history panel; each row's accessible name is "Year N: corn, penalty applied", matching the visible row.

## Player mental model and learnability

- **Prerequisites:** the student has grown corn and soybean at least once and can read a field history row.
- **Likely misconception:** rotation is a menu preference. The history timeline and the amber "Corn after corn: 5/10/15% yield penalty" chip must show it as agronomy with a carried effect.
- **First success:** plan soybean after corn, see the establishment bonus in the confirm dialog, and find the legume nitrogen credit in the harvest reconciliation.
- **Teaching order:** reading history, the continuous-corn penalty, the soybean release, the nitrogen hand-off, the two-cycle comparator, repairing a history gap.
- **Safe practice:** the next-crop preview shows the effect before seed is booked, and the comparator replays the same rotation twice without risk.

## Usability risks

- **Repeating corn without seeing the penalty** - prevention: the chip shows the 5/10/15% step and the cap before planting; recovery: soybean is a one-click alternative in the same dialog.
- **Treating a missing history year as zero** - prevention: a "history gap" flag appears with a conservative explanation; recovery: the repair-history flow explains what will be assumed and never blocks play.
- **Expecting nitrogen after a failed harvest** - prevention: the harvest summary states what will be banked before the work order; recovery: it says no nitrogen was banked and no history row is written.
- **The penalty shown as one flat number** - prevention: the chip names the step and the cap ("third corn year, 15%") with the year that triggers it; recovery: the comparator replays the rotation so the curve is visible.
- **A rotation chip read as a guarantee** - prevention: the chip says "expected" and the confirm dialog repeats it as a factor; recovery: the harvest receipt reconciles the settled result.

## Emotional experience and pacing

- **Before:** the long-view satisfaction of seeing the farm as a chain across years.
- **During:** puzzle-solving focus as penalty, bonus and nitrogen hand-off line up.
- **After:** the click of a rotation reset, or a fair explanation when the plan underperforms.
- **Peak and ending:** the "rotation reset" celebration is the peak; the two-cycle comparator is the ending. Remove the feeling that last year's choices are invisible.

## Juice and feedback moments

- **Rotation reset** (level 3): the field card celebrates and the penalty chip flips to the bonus; reduced motion: chip text and colour swap; sound: opt-in soft chime.
- **Harvest reconciliation** (level 1): corn removal, soybean fixation and the soil-pool change itemize line by line; reduced motion: the same table; sound: none.
- **Two-cycle comparator** (level 2): the second cycle settles beside the first; reduced motion: static chart with values; sound: none.

## Open questions

- Does a four-year timeline fit on the field card without crowding it?
- Is the 5/10/15% penalty legible as a curve, or does it need a projected-yield example?
- Should the comparator ever recommend a rotation, or only display outcomes?

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its soybean release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Keyboard-only navigation reaches the history and the planner.
- [ ] Crop, seed and machine are pickers, and the comparator selects real plans rather than typed years.
- [ ] The rotation effect is labelled expected before planting and reconciled to settled harvest numbers.
- [ ] The harvest receipt itemizes removal, fixation and the soil-pool change with units (lb N/ac).
- [ ] The history timeline at 360 px has no horizontal overflow and no serious or critical axe violations.
- [ ] A history gap is announced in words and never rendered as a zero row.

## Core dependencies (out of scope)

- Field history persistence beyond the current year, and the rotation acceptance/bonus, are server-side state.
- The continuous-corn penalty curve must reach harvest yield for the UI to be truthful.
- Legume nitrogen fixation and corn removal settlement must be exposable as itemized values.
