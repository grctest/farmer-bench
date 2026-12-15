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

- **Crop picker:** the next crop is chosen from the crops the planner can plant with their rotation effect shown per option (`Soybean - establishment bonus`), never typed.
- **Field picker:** the planner picks the field by name, acres and current crop; the history strip opens from the field card, not from a field id.
- **Effect numbers:** the expected yield factor is shown as a percent with its baseline year named, the nitrogen credit or debit in `lb N/ac`, and the diversity meter as a 0-100 value with a word - all labelled `est.` until harvest settles them.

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

- **In-dialog receipt:** the planting receipt names the rotation effect applied and the entry written, and the harvest reconciliation is the settled receipt (removal, fixation and the soil pool change on separate lines); a history repair ends with a receipt of what was corrected.
- **Deal before commitment:** the planting confirm shows the expected yield factor, the nitrogen credit or debit and the diversity change before `Plant`, each labelled `est.` because the harvest settles them.
- **Gap honesty:** a missing year is shown as `history gap - effect estimated conservatively`, never as a zero-effect row, and the estimate's basis is one line away.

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

- Keyboard path: field card -> History strip -> timeline row (expands) -> planner -> planting confirm -> receipt, with focus returned to the row; each row announces "Year N: corn, penalty applied".
- At 360 px the four-row strip becomes a vertical list with year labels kept, the comparator stacks its two cycles, axe is clean for serious/critical, and the diversity meter's accessible value matches its visible number and word.

## Player mental model and learnability

- **Prerequisites:** the student knows crops are planted in sequence and that some sequences are better than others.
- **Likely misconception:** the history strip is a record, not a lever. The next-crop preview must show the penalty or credit before the seed is booked.
- **First success:** open the history of a field with three corn years and see the next-crop preview name the penalty and offer a legume alternative.
- **Teaching order:** read the strip, read the rotation chip, preview the next crop, plant with the effect shown, harvest the reconciliation.
- **Safe practice:** the history panel and comparator can be read without changing anything, and a "history needs repair" warning never blocks play.

## Usability risks

- **Discovering the penalty after harvest** - prevention: the planting confirm dialog shows the expected yield factor and nitrogen credit or debit; recovery: the harvest reconciliation itemizes what actually happened.
- **Trusting an average over a divergent zone** - prevention: a zone that diverges is named on the field card; recovery: the zone history is reachable from the same strip.
- **Panicking at a missing year** - prevention: a gap is flagged as an estimate made conservatively; recovery: `Repair history` explains the correction and the timeline stays readable.
- **An estimated rotation effect read as settled** - prevention: the preview's yield factor and nitrogen figure are labelled `est.`, and the harvest reconciliation is the settled receipt; recovery: the reconciliation explains any difference.
- **A duplicated or out-of-order entry trusted** - prevention: the timeline flags the row and the conservative estimate explains itself; recovery: repair shows the cleaned timeline with a receipt.
- **A zone's history hidden by the field average** - prevention: a divergent zone is named on the field card; recovery: the zone entry is one click from the same strip.

## Emotional experience and pacing

- **Before:** curiosity about the field's story.
- **During:** pattern reading - penalty, credit, diversity - and an intentional choice.
- **After:** understanding when the harvest writes the next line.
- **Peak and ending:** the `rotation reset` celebration after a legume breaks a corn streak is the peak; the four-season strip adding a row and dropping the oldest is the ending.

## Juice and feedback moments

- **Rotation preview** (level 1): the chip shows green, amber or grey with the plain sentence; reduced motion: same; sound: none.
- **Rotation reset** (level 3): the field card celebrates the legume bonus and the diversity meter steps up; reduced motion: static badge and meter; sound: none.
- **Harvest reconciliation** (level 2): removal and fixation lines settle into the soil pool change; reduced motion: final lines; sound: none.

## Open questions

- Is four seasons the right memory length to feel a rotation without feeling like a ledger?
- Should the diversity meter change a decision, or only describe it?
- How should the game treat a player who intentionally plants continuous corn for a year or two?

## Acceptance criteria

- [ ] A player can see the last four crops on a field without opening a report.
- [ ] The continuous-corn penalty and its legume release are explained in plain language before planting.
- [ ] The legume nitrogen credit appears in the harvest summary and the ledger.
- [ ] A missing history year produces a gentle warning, not a crash or a silent skip.
- [ ] The same rotation can be run twice and the second cycle shows a consistent story.
- [ ] Per-zone history is visible without losing the field-level view.
- [ ] Keyboard-only navigation reaches the history and the planner.
- [ ] The planting confirm and harvest reconciliation share one shell, and no crop code, tool name or JSON appears on the timeline.
- [ ] The yield factor and nitrogen figures are unit-labelled and labelled `est.` before planting, and a gap is never shown as zero.
- [ ] Harvest ends in a reconciliation receipt, and the diversity meter has a text value and a table.
- [ ] 360 px has no horizontal overflow with the strip as a vertical list, axe is clean for serious/critical, and a test names "the rotation penalty is visible before the seed is booked".

## Core dependencies (out of scope)

- The rotation acceptance curve, nitrogen fixation, removal and diversity index are engine math.
- Field and zone history persistence, bounding to four seasons and the ordering invariant are server-side state.
- Weather and per-zone environmental effects come from the simulation; the UI attributes them, it does not compute them.
