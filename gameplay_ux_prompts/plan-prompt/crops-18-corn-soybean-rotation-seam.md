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

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its soybean release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Keyboard-only navigation reaches the history and the planner.

## Core dependencies (out of scope)

- Field history persistence beyond the current year, and the rotation acceptance/bonus, are server-side state.
- The continuous-corn penalty curve must reach harvest yield for the UI to be truthful.
- Legume nitrogen fixation and corn removal settlement must be exposable as itemized values.
