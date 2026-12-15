# Rotation-planner farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/89-rotation-planner-farmer.md`. Focus: the Guided Farm experience of sequencing crops across fields and years so every field stays healthy.

## Player fantasy

You are the farm's chess player. Each field is a board that remembers: last year's crop, the year before, the pest that waited in the residue. You want to feel the plan come together - a multi-year sequence that spreads diversity, dodges tight-rotation penalties, and keeps every field acceptable every year.

## Goals

- **See the history**: what grew where, years since each crop, current stands, soil constraints.
- **Plan and budget**: record a crop plan per field and a whole-farm plan, with budgets clearly marked as assumptions.
- **Check acceptance**: know which plantings are refused and which are only advised against.
- **Grow diversity**: understand whether diversity changes quality and yield or is only a readout.
- **Avoid penalties**: root-crop intervals, continuous-corn ceilings, pathogen and weed pressure, zone-weighted.
- **Amend transparently**: when reality intrudes, re-baseline the plan and see the variance.

## Where it appears

- **Guided Farm:** a Rotation desk with a field-history grid; a Crop plan board; a Diversity meter; a Penalty explainer per field and zone; an Amend dialog; suggestion cards ("Field 4 has had corn 3 years running"); journal and inbox.
- **Manual:** the field-work, farm-plan and observability tool groups - field status with zones, zone detail, crop guide, record crop plan, record farm plan, set tillage system, field budget - with field and zone pickers.
- **AI cockpit:** a rotation view of calls and deltas - plan revisions, history writes, acceptance results, penalty factors, rejected calls with codes.

## Core loop

1. **Notice** the field grid: last crops by year, years since each crop, current stand, and a tight-rotation flag.
2. **Choose** a crop for a field, amend a plan, or change tillage.
3. **Confirm** after a preview: rotation acceptance, expected penalty change, budget effect, and diversity change.
4. **See** the plan row update, the variance note, and the journal line.
5. **Plan** the next season's sequence on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read field history | Rotation desk > Field grid | Field, include zones | Years since each crop, current stand, constraints |
| Read a zone | Field grid > Zone | Field, zone | Zone-level history and penalty |
| Read crop guide | Desk > Crop guide | Crop | Rotation notes, root-crop interval, companion cautions |
| Record a crop plan | Plan board > Record | Field, crop, year, budget assumptions | Stores the plan with an assumption label |
| Record a farm plan | Plan board > Farm plan | Whole-farm allocation | Stores the multi-field plan and variance |
| Amend a plan | Plan board > Amend | Plan, changes | Creates a revision that supersedes the old one |
| Set tillage system | Field card > Tillage | Field, system | Records whole-field strategy |
| Plant | Field card > Plant | Field, crop, seed units, machine, operator | Writes history on completion |

- **Plan form controls:** field and zone are pickers; crop is a picker from the crop guide; year is a select of plannable years defaulted to next season; budget figures are bounded numbers with a $ unit and a visible "assumption" marker, defaulted from last season's actuals where the engine publishes them.
- **Amend dialog:** the plan to amend is a picker with its revision number; each changed cell shows old versus new, and a field left unchanged is not re-submitted.

## Screens and panels

- **Field-history grid:** fields as rows, the last four seasons as columns of crop chips, with a years-since tooltip and a coloured-by-word tight-rotation flag.
- **Plan board:** a year-by-field table where each cell is a planned crop with its budget assumption marker, plus a whole-farm row.
- **Diversity meter:** a per-field and farm number with a band word and a "what moves it" note; labelled if it is readout-only.
- **Penalty explainer:** per field and zone - pathogen pressure, weed pressure, root-crop interval, continuous-corn ceiling - each with its factor and the crop that caused it.
- **Amend dialog:** current plan versus proposed, variance per field, and a supersedes chip so old and new plans are never confused.
- **Empty state:** "No crop plan yet. Record one field's next crop to see its rotation acceptance."

## Feedback and consequences

- **Before commitment:** acceptance verdict and reason, penalty change, diversity change, budget assumption effect.
- **After commitment:** the plan row saves, a journal line posts ("Field 2 plan amended: soy -> corn; expected pathogen factor 1.08 -> 1.14"), and the variance note updates.
- **Warnings:** tight rotation, root-crop interval not met, continuous corn, plan conflict with an actual planting.
- **Honest gaps:** when acceptance is advisory only, the UI says "advised against - planting is allowed" rather than implying a refusal.
- **Never hide:** that a budget is a caller assumption, not engine yield or price truth.

- **In-dialog receipt:** recording or amending a plan ends with a receipt: the field, crop, year, the acceptance verdict, the penalty and diversity change, and the new revision number - plus `Do another`; the plan cell updates on the same board.
- **Deal before commitment:** the preview shows the current history (years since each crop, current stand) beside the chosen crop, with the acceptance verdict, expected penalty factor and budget effect together - an advisory verdict is worded identically here and on the plant dialog.

## Progression and unlocks

- **New player:** one field, two crops, one plan for next season.
- **Mid game:** multi-field plans, diversity, and the first penalty.
- **Later:** zones, amendments with variance, and a multi-year rotation calendar.
- **Unlock rule:** the diversity meter appears after two fields are planned; zone rows appear with zone data.

## Failure and recovery

- "This plan plants corn on corn for a third year. Continuous-corn penalty applies." -> show the penalty and alternatives.
- "The plan was superseded by revision 3." -> link the two plans and the variance.
- "The actual planting differs from the plan for Field 5." -> show the variance and an amend action.
- "Zone acres do not sum to the field." -> highlight the mismatch.
- Every rejection stays in the journal with the reason and the next valid action; the plan entries are kept.

## Workers and automation

- Planting work orders bind machines and operators; the plan board shows which planned crops are already planted.
- The plan queue stages "amend plan -> plant -> harvest".
- No automation changes the plan without a visible revision.

## Accessibility and comfort

- Full keyboard path: map -> Rotation desk -> field row -> cell -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only flags: each year cell has a crop letter, and the tight flag has a word.
- Units everywhere: acres, bu/ac, $, years - tabular figures.
- The grid has a text list mode; the diversity meter has a numeric readout.
- Reduced motion stops the row-highlight animation; the state is final.
- 8th-grade copy; "rotation", "pathogen pressure", "root-crop interval", "supersedes" and "variance" are explained on first use.
- 360 px: the field-history grid becomes a per-field list with no horizontal overflow, and the plan board stacks years under each field; 44 px targets on each cell and the amend actions; axe has no serious/critical violations on the Rotation desk and with the amend dialog open; each year cell's accessible name spells out the crop it shows as a letter.

## Player mental model and learnability

- **Prerequisites:** crops take different nutrients; pests build up when the same crop repeats; a plan is not a guarantee.
- **Likely misconception:** a plan is a promise. The board must show actual versus planned and an amend path, and must label advisory acceptance clearly.
- **First success:** recording a plan and seeing the acceptance verdict explain itself.
- **Teaching order:** read history, plan one field, read acceptance, add a second field for diversity, then penalties and amendments.
- **Safe practice:** practice mode; plans can be amended and are never destructive to history.

## Usability risks

- **An advisory rejection is read as a hard block** - prevention: the verdict label says "advised against" versus "refused"; recovery: the plant dialog shows the same verdict.
- **The plan is assumed planted** - prevention: cells show planned, planted or diverged; recovery: the variance view lists differences.
- **A budget is trusted as a yield or price forecast** - prevention: every budget figure carries the assumption marker and the source "your input"; recovery: the field budget shows actual results beside it.
- **Old and new plans are confused after an amendment** - prevention: revisions are numbered and the superseded plan is struck through; recovery: the variance chip links them.
- **A missing diversity reading shows as zero** - prevention: "not enough fields planned" is worded instead of 0; recovery: the meter says which fields would move it.
- **A crop is unavailable but the picker does not say why** - prevention: unavailable crops stay listed disabled with the reason (interval not met, not in guide); recovery: the crop guide explains the interval.
- **The budget default is read as a forecast** - prevention: the default is labelled "last season's actual, your assumption to edit"; recovery: the field budget shows actual results beside it.

## Emotional experience and pacing

- **Before:** curiosity about the farm's history.
- **During:** the satisfying puzzle of fitting crops to fields year after year.
- **After:** confidence when the plan holds, and a healthy humility when reality diverges.
- **Peak and ending:** the peak is a full-farm plan with high diversity and no tight flags; the ending is the multi-season recap. Remove guilt: a tight rotation is explained, not scolded.

## Juice and feedback moments

- **Plan recorded** (level 1): the cell fills with the crop chip and the acceptance note appears; reduced motion: static cell; sound: none.
- **Diversity rises** (level 2): the meter steps up a band with the fields that moved it; reduced motion: static meter; sound: none.
- **Penalty avoided** (level 2): the explainer shows a factor falling to 1.0 with the sequence that did it; reduced motion: final factor; sound: none.
- **Season recap** (level 3): each field's sequence settles with its final quality factor; reduced motion: final table; sound: none.

## Open questions

- Is a rotation plan best as a year-by-field table or as per-field timelines?
- Should diversity be a readout first, or hidden until it changes something?
- How much of the pathogen and weed modelling should the explainer expose?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Field history for the last four seasons is visible before a plan is recorded.
- [ ] Acceptance verdicts distinguish advisory from enforced.
- [ ] Budgets are labelled as assumptions wherever they appear.
- [ ] Amendments create numbered revisions with a variance view.
- [ ] Plan versus actual divergence is shown per field.
- [ ] No raw tool name, JSON, field id or crop id appears on the Rotation desk; fields read by name and crops by common name.
- [ ] Field, zone, crop and year are pickers or selects; budget figures are bounded, dollar-labelled and marked as assumptions.
- [ ] The plan preview shows the field's history and current stand beside the chosen crop, with the acceptance verdict, penalty change and diversity effect before commitment.
- [ ] Recording or amending ends in an in-dialog receipt with the new revision number and `Do another`.
- [ ] An advisory verdict is worded "advised against" everywhere, never as a refusal; an unavailable crop is disabled with its reason.
- [ ] A missing reading is worded, not zero; the diversity meter says whether it is readout-only.
- [ ] The desk and amend dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: corn on corn for a third year records with the continuous-corn penalty shown, and an amendment increments the revision and links the variance.

## Core dependencies (out of scope)

- Rotation acceptance, pathogen and weed pressure, continuous-corn factors and soil memory are engine models.
- Diversity index and zone penalty weighting are engine rules.
- Field history storage and its four-season bounds are engine state.
- Plan budgets are player assumptions; engine yield and price truth come from the crop and market engines.
