# Hidden pressure threshold - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/16-hidden-pressure-threshold-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk renders a pressure/threshold meter, a plain pressure sentence and wildlife-control rows from published records (`pest-desk.tsx:759-812`, `:120-134`, `:625-670`), but there is no money-labelled economic threshold, no first-class sighting row with confidence and age, no scouting history drawer and no treatment recommendation with cost versus expected benefit.

## What the prompt asks for

- Noisy sightings shown with a source, a confidence and an age - never a hidden count.
- The economic threshold explained in money and damage, not just as a number.
- A treatment recommendation when the threshold is crossed, with the cost and the expected benefit.
- The pressure sign and crop risk visibly changing after treatment.
- Same seed reproduces the same pressure and decisions.
- No tooltip, alert or journal line that leaks the hidden pressure draw.
- A wildlife board, field scouting card, threshold meter on the treatment dialog and a scouting history drawer.
- Brief Manual forms for `scout_wildlife`, `scout_field`, `get_wildlife_status` and `get_scouting_history` with a field picker.
- Brief AI-cockpit scouting calls with noisy sightings and the treatment decision with the threshold cited.
- Warnings for an old sighting and for a threshold that is close, plus honest empty, failure and recovery states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wildlife board with band, sighting age and recommendation | no | no | no | `DeskViews.ecology.wildlife` is an untyped `unknown` slice (`protocol.ts:945-948`); `PestDeskView` carries only field pest profiles (`protocol.ts:986-992`) and no board component renders wildlife bands |
| Sighting row with species, band, confidence, age and source | partial | partial | partial | Selected records render generic fields (`pest-desk.tsx:347-358`); wildlife rows show efficacy, days left, habituation and damage (`:637-665`), but there are no band, confidence or age chips |
| Threshold meter with a money label | partial | partial | partial | `ThresholdMeter` draws pressure against threshold (`pest-desk.tsx:759-812`); it has no currency, no damage estimate and no "pays above this line" label |
| Threshold explained in money and damage | no | no | no | `thresholdStatus` compares any raw pressure and threshold numbers (`pest-plan.ts:145-190`); nothing converts to dollars |
| Treatment recommendation with cost and expected benefit | partial | partial | partial | Wildlife control rows show cost per acre and total (`pest-desk.tsx:607-618`, `pest-plan.ts:521-575`); no recommendation card ties them to the threshold |
| Effect visible after treatment | partial | partial | partial | Damage share and efficacy appear on control rows (`pest-desk.tsx:655-664`); there is no before/after record or band change.
| Determinism explained | partial | partial | partial | Pressure is seeded (`wildlife.ts:204-231`), but the UI never states that the same seed reproduces the same sighting.
| Hidden draw never leaked | partial | partial | partial | No raw count is shown today, but the sighting is not labelled an estimate, so a noisy value can read as exact.
| Scouting history drawer | no | no | no | Only resistance history exists (`pest-desk.tsx:717-729`); there is no sighting/treatment timeline.
| Empty state with a scout action | no | no | no | "No wildlife control records reported" (`pest-desk.tsx:631-634`) is a dead end with no scout button.
| Manual forms with a field picker | partial | partial | partial | Scout is a catalog action (`action-catalog.ts:116-121`); wildlife tools are reachable only through the raw tool set.
| Cockpit scouting calls with threshold cited | no | no | partial | The decision trace lists calls and rejections (`decision-trace-panel.tsx:158-160`, `:282-285`); no threshold is cited.

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The wildlife slice is untyped and unrendered: `protocol.ts:945-948` declares `ecology.wildlife` as `unknown`, so no component can promise a band, an age or a recommendation.
- The threshold meter is a bare ratio. `pest-plan.ts:145-190` compares numbers with no unit, no money, and no explanation that the line is economic rather than legal.
- `thresholdStatus` treats any field matching `/pressure|infestation|level|severity/` as pressure and `/threshold|limit/` as threshold (`pest-plan.ts:140-141`), so unrelated records can populate the meter with incomparable quantities.
- No confidence or age is shown as a chip; the engine ages observations out at 30 days (`wildlife.ts:146-154`) and publishes an age (`:594-630`), but the UI only shows whatever scalar fields happen to be on the record.
- There is no treatment dialog: no recommended action, no cost, no expected reduction, no withdrawal or safety note, and no "wait" recommendation when the threshold is not crossed.
- The economic threshold the engine computes (`wildlife.ts:320-331`, `:345-392`) appears only in tool output for controls (`tools/registry/wildlife.ts:115-160`), not on the desk.
- No history: the only timeline is resistance modes (`pest-desk.tsx:717-729`), so a treated field cannot be audited later.
- The estimate is not labelled. The tool calls the return a "seeded noisy per-species pressure estimate" (`tools/registry/wildlife.ts:31-78`), but the desk presents it like any other fact.
- The triage wizard repeats the same meter (`pest-triage-wizard.tsx:108`, `:250-256`) without the money explanation, so the concept is taught twice and explained never.
- No empty state offers the scout action, and no warning distinguishes an old sighting from a fresh one.

## Proposed UX

- **Wildlife board** at the top of the Pest desk: per-field rows with a band chip ("low", "watch", "over threshold") as a word plus a shape, the latest sighting age ("2 days old"), and a one-line recommendation ("Scout again before treating").
- **Sighting row** when a field is selected: species or sign, a band rather than a count, a confidence chip ("medium confidence"), an age chip, and the source scout. Every row carries the word "estimate".
- **Threshold meter** upgraded from a bare bar: a gauge with the economic line marked and a money label, "treatment pays above this line - about $180/acre", plus a text value and the threshold in cents.
- **Treatment dialog** opened from the board: the recommended action (spray, install control, or wait), its cost, the expected pressure reduction labelled "expected", and a withdrawal or safety note when one applies.
- **Treatment result**: the field card shows the installed control and a cost stamp, and the board's recommendation changes to "re-scout in 3 days".
- **Scouting history drawer**: a timeline of sightings, threshold crossings and treatments, with the band at each point and no raw counts.
- **Empty state**: "No sightings yet. Scout a field in the morning phase to start a history." with a Scout button.
- **Warnings** inline: "This sighting is old" and "The threshold is close - a second sighting would help".

## Data and server needs

- Type and extend `DeskViews.ecology.wildlife` (`protocol.ts:945-948`) instead of leaving it `unknown`; the Pest desk needs per-field `band`, `observationAgeDays`, `confidence`, `economicThresholdCentsPerAcre`, `recommendation` and installed controls.
- Extend `PestDeskView` (`protocol.ts:986-992`) with a wildlife section, or add a sibling `WildlifeDeskView`, so the board reads one typed projection.
- The engine already publishes the pieces: noisy observation and status (`wildlife.ts:233-272`, `:594-630`), per-species economic thresholds and the treat decision (`:320-331`, `:345-392`), controls and efficacy (`:96-136`), and tool payloads (`tools/registry/wildlife.ts:31-78`, `:115-160`, `:164+`).
- Publish only the observed band, never the hidden seeded pressure (`wildlife.ts:204-231`); a `withheldFields` list makes that explicit.
- `get_scouting_history` is named by the prompt but not registered; the history drawer needs a bounded projection of observations and treatments, or the tool must exist first.
- Seed visibility stays governed by `SessionView.seedVisible` (`protocol.ts:572-600`); the determinism note should say "same seed, same sighting" without printing the seed when it is hidden.

## Accessibility

- The threshold meter has a text value and the threshold line is labelled in words, not only by position.
- Bands are words plus a shape, never colour alone; confidence and age are text chips with units.
- Costs carry currency units and the expected effect carries its unit ("attempts per night").
- Reduced motion: the meter needle moves without a spring; the band change is a static swap; sound is opt-in.
- The board and history are keyboard navigable, and closing a drawer returns focus to the field card.
- "Economic threshold" is explained once as "the pressure level where treating costs less than the damage".

## Player mental model and learnability

- **Prerequisites:** the student knows signs are not the same as counts, and that treatment costs money.
- **Likely misconception:** "A sighting is the true number of pests." Every sighting row must say "estimate" and show a band and confidence.
- **First success:** scouting one field, crossing the threshold, and seeing a treatment pay off in the history.
- **Teaching order:** what signs mean → how noisy they are → what the threshold is → what treatment costs → what changes after.
- **Safe practice:** Practice mode (`PlayScreen.tsx:136`, `:400-403`) with fixed sightings and free treatments, so the threshold can be explored without cash risk.

## Usability risks

- **A noisy sighting is read as an exact count** - prevention: every sighting is a band with confidence and age; recovery: a second scout narrows it.
- **The threshold is treated as a hard rule** - prevention: the meter explains it as an economic line, not a law; recovery: the dialog shows cost versus expected benefit.
- **Treatment is chosen before scouting** - prevention: the meter is empty until a sighting exists; recovery: the dialog offers a scout.
- **Trust risk: the hidden draw leaks through a hint** - prevention: no UI element shows a raw count and the history stores bands only; recovery: the player can report a suspicious value with the sighting id.

## Emotional experience and pacing

- **Before:** the alert attentiveness of a walk at dusk along the fence line.
- **During:** the judgment call between waiting and spending, with the money line in view.
- **After:** either relief when the sign drops or an honest lesson when it does not.
- **Peak and ending:** the peak is a field just over threshold where treatment clearly saves the crop; the ending is a history that reads like a season of good calls. Remove the feeling that the game is hiding a number you deserve to see.

## Juice and feedback moments

- **Threshold crossed** (level 2): the meter marker lights and the recommendation card appears; reduced motion: static marker; sound: one low alert tone, opt-in.
- **Treatment applied** (level 2): the field card shows the control and a cost stamp; reduced motion: static stamp; sound: a soft mechanical thunk, opt-in.
- **Pressure drops after re-scout** (level 3, earned milestone): the band falls with the old band ghosted behind it; reduced motion: static comparison; sound: a short relieved chord, opt-in.

## Open questions

- Should students see a numeric band, or only low/watch/high words?
- Is the threshold easier to understand as money or as a damage estimate?
- How long should a treated field take to show a change before it feels broken?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every sighting shows its source, confidence and age as a band, never a hidden count.
- [ ] The economic threshold is visible and explained in money terms.
- [ ] A treatment changes the pressure sign and the crop risk in the history.
- [ ] The same seed reproduces the same sightings and treatment decisions, and the UI says so.

## Core dependencies (out of scope)

- Hidden pressure, noisy observation, the economic threshold and the seeded wildlife stream are engine-owned (`wildlife.ts`); the UI displays only the published bands and never derives the draw.
- Treatment effects and their settlement are engine-owned; the UI shows the cost and the resulting sign.
- A `get_scouting_history` tool and any per-season history retention need engine support before the drawer can promise them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The wildlife slice is untyped and unrendered: `protocol.ts:945-948` declares `ecology.wildlife` as `unknown`, so no component can promise a band, an age or a recommendation.
  - The threshold meter is a bare ratio. `pest-plan.ts:145-190` compares numbers with no unit, no money, and no explanation that the line is economic rather than legal.
  - `thresholdStatus` treats any field matching `/pressure|infestation|level|severity/` as pressure and `/threshold|limit/` as threshold (`pest-plan.ts:140-141`), so unrelated records can populate the meter with incomparable quantities.
  - No confidence or age is shown as a chip; the engine ages observations out at 30 days (`wildlife.ts:146-154`) and publishes an age (`:594-630`), but the UI only shows whatever scalar fields happen to be on the record.
  - There is no treatment dialog: no recommended action, no cost, no expected reduction, no withdrawal or safety note, and no "wait" recommendation when the threshold is not crossed.
  - The economic threshold the engine computes (`wildlife.ts:320-331`, `:345-392`) appears only in tool output for controls (`tools/registry/wildlife.ts:115-160`), not on the desk.
  - No history: the only timeline is resistance modes (`pest-desk.tsx:717-729`), so a treated field cannot be audited later.
  - The estimate is not labelled. The tool calls the return a "seeded noisy per-species pressure estimate" (`tools/registry/wildlife.ts:31-78`), but the desk presents it like any other fact.
  - The triage wizard repeats the same meter (`pest-triage-wizard.tsx:108`, `:250-256`) without the money explanation, so the concept is taught twice and explained never.
  - No empty state offers the scout action, and no warning distinguishes an old sighting from a fresh one.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
