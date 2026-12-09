# Field rotation history - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-08-field-rotation-history.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The field remembers. Every season writes a line in its story, and the next crop inherits the consequences - nitrogen banked by a legume, a yield hit from corn after corn, a diversity bonus for mixing things up. You are the keeper of that memory, reading the last four seasons like chapters and writing the next one on purpose.

## Goals

- Make the four-season crop memory always visible on the field, never buried in a report.
- Show the rotation penalty or credit before the seed is booked.
- Keep history honest: a missing year is flagged, an out-of-order entry is explained, and nothing is silently skipped.
- Carry per-zone histories alongside the field history.
- Prove durability: the memory survives the year boundary and drops the oldest season at five.
- Teach why rotation is agronomy, not a menu preference.

## Where it appears

- **Guided Farm:** a "History" strip on every field card; a next-crop rotation chip in the plan queue; a harvest reconciliation card; a suggestion when a rotation is at risk.
- **Manual:** the field history panel, a rotation-aware crop planner, and a "repair history" explanation; Records directory > Fields > History.
- **AI cockpit:** a two-cycle rotation replay showing the penalty, the legume credit and the diversity bonus as separate events.

## Core loop

1. **Notice** the history chip on a field ("3rd corn year") or a "history gap" flag.
2. **Open** the timeline and read the last four seasons, including zone detail.
3. **Compare** next-crop options with their predicted effect.
4. **Confirm** the planting dialog, which shows the expected yield factor, nitrogen credit or debit and a plain sentence.
5. **Harvest** and see the entry written with its removal or fixation itemized.
6. **Next season:** the strip adds a row and drops the oldest, and the diversity meter updates.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View history | Field card > History | - | Four-season timeline with effects |
| Plan next crop | Plan queue or planner | Crop, field | Preview of rotation bonus or penalty |
| Compare rotations | History panel | Two plans | Side-by-side expected yield and nitrogen |
| Plant | Action dialog | Seed, machine | Seed booked with the rotation effect applied |
| Harvest | Work order | Field | Entry written; nutrient removal or fixation banked |
| Repair history | History panel > Repair | Explanation | Gap flagged or entry corrected conservatively |

## Screens and panels

- **History timeline:** a horizontal four-row strip with crop icons, year labels and effect badges; each row expands to show planting and harvest detail, including per-zone entries.
- **Rotation chip:** green "Soybean after corn: establishment bonus", amber "Corn after corn: yield penalty, capped", grey "History gap: effect estimated conservatively".
- **Next-crop preview:** expected yield factor, nitrogen credit or debit, diversity change and one plain sentence.
- **Harvest reconciliation:** "Corn removed X lb N. Soybean fixed Y lb N. Your soil pool changed by Z." with each term on its own line.
- **Diversity meter:** a simple 0-100 gauge with words ("monoculture / mixed / diverse") and the crops that count.
- **Two-cycle comparator:** the same rotation run twice, aligned by year, with the second cycle's outcome.

## Feedback and consequences

- **Before planting:** the rotation effect appears in the confirm dialog - never discovered after harvest.
- **At harvest:** nutrient removal and fixation are itemized in the summary and the ledger.
- **Penalty release:** when a legume breaks a corn streak, the field card celebrates "rotation reset" and shows the bonus.
- **Out-of-order history:** a non-destructive "history needs repair" warning explains the conservative estimate; play is never blocked.
- **Zone history:** a zone that diverges from the field is named ("Zone 4 has two years of continuous corn").

## Progression and unlocks

- The history strip starts with one year of data and fills as seasons pass.
- The two-cycle comparator unlocks after the first completed rotation.
- Comparing rotations across two fields unlocks after a full corn-soybean-corn cycle.

## Failure and recovery

- A missing or out-of-order row produces a warning and a "repair history" explanation, not a crash.
- Planned corn-after-corn shows the penalty before confirmation, with a legume alternative one click away.
- If a harvest fails, no nitrogen is banked; the summary says so and no history row is written.
- "This entry is duplicated; the oldest copy was ignored." -> view the cleaned timeline.

## Workers and automation

- No new crew: the feature rides on existing planting and harvest work orders.
- The advisor can flag "third corn year - consider soybean"; the copilot can propose the rotation, and the player approves.
- AI mode: the replay shows which calls a model made and what each one did to the memory.

## Accessibility and comfort

- The timeline is keyboard-navigable; each row is announced as "Year N: corn, penalty applied".
- Effects use text and icon as well as color.
- Numbers are tabular with units (lb N/ac, %, bu/ac).
- The diversity gauge has a text value and a data table.
- Reduced motion keeps the timeline static.

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its legume release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Per-zone history is visible without losing the field-level view.
- [ ] Keyboard-only navigation reaches the history and the planner.

## Core dependencies (out of scope)

- The rotation acceptance curve, nitrogen fixation, removal and diversity index are engine math.
- Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state.
- Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them.
