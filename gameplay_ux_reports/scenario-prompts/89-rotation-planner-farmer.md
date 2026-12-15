# Rotation-planner farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/89-rotation-planner-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk already shows each field's bounded four-season history, distinct-crop count, diversity percentage, a rotation verdict with penalty factor, consecutive years and interval, and a per-field detail card that names its reasons, but there is no plan board, no crop-plan entry, no amendment with variance and no budget-assumption surface, so the player can read rotation but cannot plan it.

## What the prompt asks for

- A Rotation desk with a field-history grid, a Crop plan board, a Diversity meter, a Penalty explainer per field and zone, and an Amend dialog.
- Field history: what grew where, years since each crop, current stands and soil constraints.
- Recording a crop plan per field and a whole-farm plan, with budgets clearly marked as assumptions and defaulted from last season's actuals where published.
- Acceptance feedback that distinguishes refused plantings from advised-against ones.
- A diversity meter that says whether diversity changes quality and yield or is only a readout.
- Penalty explanation for root-crop intervals, continuous-corn ceilings, pathogen and weed pressure, zone-weighted.
- Amendments that re-baseline the plan after reality intrudes and show the variance, with numbered revisions that supersede the old plan.
- Zone-level history and penalty rows, plus crop-guide notes per crop.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field-history grid for the last four seasons | partial | partial | no | The field conditions card prints "History corn → soy → corn · 3 crops · diversity 42%" per field (`crop-desk.tsx:1881-1888`) from the bounded four-season projection (`observation.ts:3789-3830`, `protocol.ts:2795-2797` (`FieldHistoryView` at `:3043`)); no grid, no years-since tooltip |
| Record a crop plan per field and a farm plan | no | partial | no | `record_crop_plan` is an engine tool (`field-work.ts:1802`) with no Guided surface; `record_farm_plan` lives on the Finance desk (`finance-desk.tsx:710-713`, `farm-plan.ts:22`) as a revenue/expense assumption, not a rotation plan |
| Plan board by year and field | no | no | no | The Rotation & calendar card groups only currently planted fields by crop (`crop-desk.tsx:1742-1795`); no future-year cells exist |
| Acceptance verdict, advisory vs enforced | partial | partial | no | The verdict line reads accepted / rejected / penalised with reasons and advice (`crop-desk.tsx:1995-2022`); the words do not separate "refused" from "advised against" consistently |
| Diversity meter with band and what moves it | partial | no | no | A single percentage in a text line (`crop-desk.tsx:1887`, `crop-plan.ts:1018-1050`); no band, no "what moves it" note, no readout-only label |
| Penalty explainer per field and zone | partial | partial | no | Reasons and a penalty factor on the field row (`crop-desk.tsx:1893-1907`); zone rows exist on the Field desk (`field-desk.tsx:725-963`) but carry no rotation penalty |
| Amend dialog with numbered revisions and variance | no | no | no | No plan revisions exist in the UI; `get_farm_plan_variance` is a Finance desk action (`finance-desk.tsx:710-713`) over the financial plan only |
| Plan vs actual divergence | partial | partial | no | The field row shows the current stand and the plan verdict together; there is no divergence list |
| Crop guide notes | yes | yes | no | `ProduceGuideCard` and the Crop guide list render `cropGuide` traits (`crop-desk.tsx:284-385`, `:1686-1740`, `crop-plan.ts:546-585`) |
| Zone-level history | partial | partial | no | Zone Board rows on the Field desk (`field-desk.tsx:725-963`); history is per field, not per zone |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **No plan board.** A crop plan can be recorded through `record_crop_plan` but never appears as a year-by-field cell, so a multi-year sequence is invisible.
- **No plan entry on the Crop desk.** The only Guided route to a plan is the generic tool dialog; `record_farm_plan` sits on Finance with revenue and expense fields only (`action-fields.ts:1054-1086`).
- **No amendments or revisions.** Nothing numbers a revision or strikes through a superseded plan, so the prompt's "old and new plans are never confused" has no surface.
- **Diversity is a percentage with no meaning.** No band word, no "what moves it", no statement of whether it changes quality or yield (`crop-plan.ts:1018-1050`).
- **Verdict wording is ambiguous.** The row says "rejected" when the engine may only penalise; an advisory verdict is not worded as "advised against - planting is allowed".
- **No zone-weighted penalty.** Zone rows show quality and nutrient values, not rotation pressure per zone.
- **No budget assumptions.** A plan has no budget cell, so nothing can be labelled as an assumption against actuals.
- **No years-since readout.** The history list shows crops, not a per-crop years-since count.
- **Per-year penalty in bushels and dollars is not published** - the detail card says so honestly (`crop-desk.tsx:2055-2059`), which leaves the penalty as a factor only.

## Proposed UX

- **Rotation section on the Crop desk** (below the catalog): a **field-history grid** - fields as rows, the last four seasons as crop chips with a years-since tooltip, a tight-rotation flag as word plus icon, and a current-stand chip.
- **Plan board:** a year-by-field table where each cell is a planned crop chip with an assumption marker on its budget; a whole-farm row at the bottom. Cells read planned, planted or diverged.
- **Record / amend dialog:** field and zone pickers, crop from the crop guide, year defaulted to next season, budget as a bounded dollar field with a visible "assumption" marker and a default from last season's actual labelled as such. Amending picks the plan by revision number and shows old versus new per changed cell only.
- **Diversity meter:** a per-field and farm number with a band word and one line of "what moves it", and an explicit line if it is readout-only.
- **Penalty explainer:** per field and zone, pathogen pressure, weed pressure, root-crop interval and continuous-corn ceiling, each with its factor and the crop that caused it.
- **Verdict vocabulary:** "refused" when the engine blocks, "advised against - planting is allowed" when it only advises, used identically here and on the plant dialog.
- **Primary flow:** read the grid -> pick a field -> choose next season's crop -> see acceptance, penalty and diversity deltas -> record -> read the receipt -> amend when the actual planting diverges.

## Data and server needs

- Project `fieldHistoryView` (`observation.ts:3796-3830`) with years-since counts per crop, and the current stand, into a typed crop desk slice (`protocol.ts:2795-2797` (`FieldHistoryView` at `:3043`) is the current carrier).
- Publish `rotationAcceptance` verdicts for a *candidate* crop, not only the current stand (`observation.ts:3789-3830`), so the plan preview can show the verdict before planting.
- Surface `record_crop_plan` (`field-work.ts:1802`) and `get_farm_plan_variance` (`farm-plan.ts`) as plan actions with dry-run previews.
- Publish plan revisions with their supersedes link and variance from the farm-plan state.
- Publish zone-level penalty factors if the engine has them; otherwise the zone rows keep an honest "not published" line (`field-desk.tsx:957-963`).
- Add a diversity advisory band and a flag saying whether it affects quality or yield (`rotationDiversityAdvisory`, `observation.ts:3789`).
- Add crop-plan rejection codes to `language.ts` for plain-language recovery.

## Accessibility

- Full keyboard path: Office -> Crops -> field row -> season cell -> action -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:217-230`).
- No colour-only flags: each year cell carries a crop letter or short name, and the tight flag has a word.
- Units everywhere: acres, bu/ac, $, years - tabular figures.
- The grid has a text list mode; the diversity meter has a numeric readout.
- Reduced motion stops the row-highlight animation; the state is final.
- 360 px: the history grid becomes a per-field list with no horizontal overflow, and the plan board stacks years under each field; 44 px targets on each cell and the amend actions.
- Axe must be clean on the Rotation section and with the amend dialog open; each year cell's accessible name spells out the crop it shows.

## Player mental model and learnability

- **Prerequisites:** crops take different nutrients; pests build up when the same crop repeats; a plan is not a guarantee.
- **Likely misconception:** a plan is a promise; the board must show actual versus planned and an amend path, and label advisory acceptance clearly.
- **First success:** recording a plan and seeing the acceptance verdict explain itself.
- **Teaching order:** read history, plan one field, read acceptance, add a second field for diversity, then penalties and amendments.
- **Safe practice:** practice mode; plans can be amended and are never destructive to history.

## Usability risks

- **An advisory rejection is read as a hard block** - prevention: the verdict label says "advised against" versus "refused"; recovery: the plant dialog shows the same verdict.
- **The plan is assumed planted** - prevention: cells show planned, planted or diverged; recovery: the variance view lists the differences.
- **A budget is trusted as a yield or price forecast** - prevention: every budget figure carries the assumption marker and the source "your input"; recovery: the field budget shows actual results beside it.
- **Old and new plans are confused after an amendment** - prevention: revisions are numbered and the superseded plan is struck through; recovery: the variance chip links them.
- **A missing diversity reading shows as zero** - prevention: "not enough fields planned" is worded instead of 0; recovery: the meter says which fields would move it.
- **A crop is unavailable but the picker does not say why** - prevention: unavailable crops stay listed disabled with the reason (interval not met, not in guide); recovery: the crop guide explains the interval.
- **The budget default is read as a forecast** - prevention: the default is labelled "last season's actual, your assumption to edit"; recovery: the field budget shows actuals beside it.
- **A zone penalty is attributed to the wrong zone** - prevention: each zone row names its zone and its causing crop; recovery: the field total reconciles to the zone sum or says it cannot.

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
