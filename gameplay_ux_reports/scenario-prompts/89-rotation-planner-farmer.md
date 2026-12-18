# Rotation-planner farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/89-rotation-planner-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Crops desk gives a field-by-year crop history table and a single labelled "engine rotation verdict" with accepted / rejected / penalised wording, a penalty factor, consecutive years, required interval, reasons and advice, plus an honest note that per-year penalty in bushels/dollars is not published. It also has `record_farm_plan` and `get_farm_plan_variance` actions and a `set_tillage_system` action. Missing are the planning objects the prompt centres on: no crop-plan board (there is no `record_crop_plan` catalog entry), no diversity meter, no amendment dialog with numbered revisions and variance, no budget-assumption markers, and no distinguishability between "advised against" and "refused" - the current verdict says "rejected/penalised".

## What the prompt asks for

- Field history: what grew where, years since each crop, current stand and soil constraints.
- Plan and budget: a per-field crop plan and whole-farm plan, with budgets marked as assumptions.
- Acceptance: which plantings are refused and which are only advised against, worded identically in preview and plant dialog.
- A diversity meter that says whether it changes anything or is readout-only.
- Penalty explainer per field/zone: pathogen, weed, root-crop interval, continuous-corn ceiling with factors and causes.
- Amendment dialog creating a numbered revision that supersedes the old plan with a variance view.
- Plan previews with verdict, penalty change, diversity change and budget effect; receipts with revision number and `Do another`.
- Advisory verdicts worded "advised against", never as a refusal; unavailable crops disabled with a reason.
- Missing readings worded, never zero; 360 px grid fallback to a per-field list.
- A multi-season recap.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field history by year | partial | partial | partial | `src/_astro/src/components/game/crop-desk.tsx:1939-1984` Year/Crop/Yield table |
| Years since each crop / current stand | partial | partial | no | rotation hint `src/_astro/src/game/crop-plan.ts:516-570`; field conditions `src/_astro/src/components/game/crop-desk.tsx:1814-1843` |
| Rotation verdict with penalty factor and reasons | yes | partial | partial | `src/_astro/src/components/game/crop-desk.tsx:1985-2025` accepted/rejected/penalised, ×factor, consecutive years, interval |
| Advisory vs enforced wording | no | no | no | verdict uses "rejected"/"penalised" (`:1998-2002`) |
| Crop plan board per field/year | no | no | no | no `record_crop_plan` in `src/_astro/src/game/action-catalog.ts` (grep = 0) |
| Whole-farm plan | partial | partial | no | `record_farm_plan` `src/_astro/src/game/action-catalog.ts:1414-1420`; variance `:1422-1427` |
| Diversity meter | no | no | no | no diversity component in Crops desk |
| Penalty explainer per zone | partial | partial | no | factors/reasons in rotation timeline `:2013-2024`; no zone view |
| Amendment with numbered revision | no | no | no | no revision UI; `AmendmentDrawer` `src/_astro/src/components/game/crop-desk.tsx:480-509` is soil amendments, not plan revisions |
| Budget assumptions marked | no | no | no | no budget field in the rotation surfaces |
| Tillage system | partial | partial | no | `set_tillage_system` `src/_astro/src/game/action-catalog.ts:358-363` |
| Honest unpublished penalty money | yes | no | no | `src/_astro/src/components/game/crop-desk.tsx:2027-2030` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |
| Multi-season recap | no | no | no | `src/_astro/src/components/game/season-recap.tsx` has no rotation section |

## Gaps

- No crop-plan board: `record_crop_plan` has zero catalog entries; the Crops desk groups current fields by crop (`src/_astro/src/components/game/crop-desk.tsx:1749-1797`), which is not a multi-year plan.
- No diversity meter exists in `src/_astro/src/components/game/crop-desk.tsx`, so the prompt's central "does diversity change anything?" question is unanswerable.
- The rotation verdict uses "rejected" and "penalised" (`src/_astro/src/components/game/crop-desk.tsx:1998-2002`) rather than "advised against - planting is allowed" versus "refused"; a student cannot tell enforced from advisory.
- No amendment dialog with revisions, supersedes chip or variance view. `AmendmentDrawer` (`src/_astro/src/components/game/crop-desk.tsx:480-509`) handles soil amendments, not plan revisions - reusing it without relabelling would mislead.
- No budget assumption marker anywhere; a budget figure, if published in a form, would read as a forecast.
- Zone-level penalty views are absent from the rotation timeline; zone data appears in the Field desk's ZoneBoard (`src/_astro/src/components/game/field-desk.tsx:726-870`) but is not joined to the verdict.
- No multi-season rotation recap.
- Field and crop ids are used as primary labels in the history table (`src/_astro/src/components/game/crop-desk.tsx:1970-1974`); names are resolved through `names.get` where available but fall back to `titleCase(cropId)`.
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1133`) with no revision number or variance line.
- A missing reading is printed "not reported" (`:1959-1960, 1976-1978`), which is good, but there is no "not enough fields planned" wording for diversity since diversity does not exist.

## Proposed UX

- **Rotation desk as a tab in the existing Office dialog** (not a new top-level screen): field-history grid (fields as rows, last four seasons as columns of crop chips) with a per-field list fallback at 360 px.
- **Crop plan board**: a year-by-field table where each cell is a planned crop with an assumption marker; a whole-farm row reuses `record_farm_plan` and `get_farm_plan_variance`. Cells show planned / planted / diverged.
- **Diversity meter**: per-field and farm number with a band word and "what moves it" note; explicitly labelled "readout only" if the engine does not let it affect quality or yield.
- **Penalty explainer**: per field and zone rows for pathogen, weed, root-crop interval and continuous-corn ceiling, each with factor, cause and "advised against" vs "refused", matched word-for-word in the plant dialog.
- **Amend dialog** reusing `ActionDialog`: plan picker with revision number, old vs new per changed cell, a supersedes chip that strikes through the old plan, and a variance chip linking the two.
- **Plan preview** shows current history and stand beside the chosen crop with verdict, expected penalty factor and budget effect; budgets are always marked "your assumption, last season's actual where published".
- **Receipt** names field, crop, year, verdict, penalty/diversity change and the new revision number, with `Do another` and an in-place cell update.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Expose `record_crop_plan` in the Guided Farm catalog with field, zone, crop, year and budget-assumption keys; publish revision numbers and supersedes links.
- Publish a diversity index with a band and an `affectsOutcome` flag so the UI can say "readout only" when true.
- Publish zone-level pathogen/weed pressure, root-crop interval and continuous-corn factor with the causing crop and an advisory-vs-enforced flag.
- Publish budget defaults with their source ("last season's actual") and keep them visibly separate from engine yield/price truth; the current honest "not published" note at `src/_astro/src/components/game/crop-desk.tsx:2027-2030` is the model to follow.
- Publish planned vs actual divergence per field for the variance view.
- Field and crop names are published labels; ids stay secondary text through `src/_elysia/app/src/redact.ts:47-95`.

## Accessibility

- Keyboard: map → Rotation desk tab → field row → cell → action → dialog → confirm; focus trapped and restored (`src/_astro/src/components/game/office-dialog.tsx:643`).
- No colour-only flags: each year cell has a crop letter and the tight flag has a word.
- Units everywhere: acres, bu/ac, $, years, tabular figures (`src/_astro/src/components/game/crop-desk.tsx:1939`).
- Grid has a text list mode; diversity meter has a numeric readout; reduced motion stops row highlight (`src/_astro/src/styles/global.css:216`).
- 360 px: grid becomes a per-field list, plan board stacks years under each field, no horizontal overflow; 44 px cells; accessible names spell out crop letters; axe clean.
- Unavailable crops stay listed disabled with the interval reason; missing readings are worded, not zero.

## Player mental model and learnability

- **Prerequisites:** crops take different nutrients; pests build up when the same crop repeats; a plan is not a guarantee.
- **Likely misconception:** a plan is a promise. Show actual vs planned and an amend path, and label advisory acceptance clearly.
- **First success:** record a plan and see the acceptance verdict explain itself.
- **Teaching order:** history → one field plan → acceptance → second field for diversity → penalties → amendments.
- **Safe practice:** practice mode; plans amendable and never destructive to history.

## Usability risks

- **An advisory rejection is read as a hard block** - prevention: "advised against" vs "refused" wording; recovery: plant dialog uses the same verdict.
- **The plan is assumed planted** - prevention: cells show planned / planted / diverged; recovery: variance view lists differences.
- **Trust risk: a budget is trusted as a yield or price forecast** - prevention: assumption marker and "your input" source; recovery: field budget shows actuals beside it.
- **Old and new plans are confused after amendment** - prevention: numbered revisions and struck-through superseded plan; recovery: variance chip links them.
- **A missing diversity reading shows as zero** - prevention: "not enough fields planned" wording; recovery: meter says which fields would move it.
- **A crop is unavailable but the picker does not say why** - prevention: unavailable crops listed disabled with the interval reason; recovery: crop guide explains it.

## Emotional experience and pacing

- **Before:** curiosity about the farm's history.
- **During:** the satisfying puzzle of fitting crops to fields year after year; decision surfaces at level 1.
- **After:** confidence when the plan holds, humble clarity when reality diverges.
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
- [ ] Acceptance verdicts distinguish advisory from enforced in identical words everywhere.
- [ ] Budgets are labelled as assumptions wherever they appear.
- [ ] Amendments create numbered revisions with a variance view.
- [ ] Plan vs actual divergence is shown per field.
- [ ] No raw tool name, JSON, field id or crop id is a primary label.
- [ ] Field, zone, crop and year are pickers; budget figures bounded, dollar-labelled and marked assumptions.
- [ ] The plan preview shows history and stand beside the crop with verdict, penalty and diversity effect.
- [ ] The desk and amend dialog render at 360 px without overflow and pass axe clean.
- [ ] A test names the behaviour: third-year corn records with the continuous-corn penalty shown, and an amendment increments the revision and links variance.

## Core dependencies (out of scope)

- Rotation acceptance, pathogen/weed pressure, continuous-corn factors and soil memory are engine models.
- Diversity index and zone penalty weighting are engine rules; if diversity cannot affect outcome it must be labelled readout-only.
- Field history storage and its four-season bounds are engine state.
- Plan budgets are player assumptions; engine yield and price truth come from the crop and market engines.
- Exposing `record_crop_plan` in the Guided Farm catalog is a frontend/server action-surface change; the engine tool already exists.
