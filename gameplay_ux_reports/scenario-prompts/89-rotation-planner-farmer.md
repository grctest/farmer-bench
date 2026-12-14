# Rotation-planner farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/89-rotation-planner-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk already shows a bounded four-season history, a per-field diversity index and a rotation verdict for the current stand, and tillage is a curated action, but there is no plan board, no farm-wide diversity, no candidate-crop acceptance preview, no zone penalty explainer and no amend or variance surface.

## What the prompt asks for

- See the history: what grew where, years since each crop, current stands and soil constraints.
- Plan and budget: record a crop plan per field and a whole-farm plan, with budgets clearly marked as assumptions.
- Check acceptance: know which plantings are refused and which are only advised against.
- Grow diversity: understand whether diversity changes quality and yield or is only a readout.
- Avoid penalties: root-crop intervals, continuous-corn ceilings, pathogen and weed pressure, zone-weighted.
- Amend transparently: when reality intrudes, re-baseline the plan and see the variance.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field-history view: last four seasons, years since each crop, current stand, constraints | partial | partial | no | `CropDeskView.fieldHistory` (`protocol.ts:1057-1070`) is built at `observation.ts:981-1024` and rendered as a one-line "History A → B → C · N crops · diversity X%" per field card (`crop-desk.tsx:1039-1046`); no grid, no year labels, no years-since per crop |
| Crop plan board with per-field and whole-farm budget, assumptions labelled | no | partial | no | `record_crop_plan` (`field-work.ts:1802-1845`), `get_field_budget` (`field-work.ts:1917-1937`) and `record_farm_plan` (`farm-plan.ts:22`) exist; none is in `action-catalog.ts`; crop plans are stored in `engine/crop-plan.ts:82` but never projected to a desk |
| Acceptance verdict for a candidate crop, advisory versus refused | partial | partial | no | `rotationAcceptance` (`field-history.ts:154`) is projected only for the current stand (`observation.ts:993-1014`); planting is advisory by default and only warns (`registry-work-order-planting.ts:325-331`), strict mode rejects (`registry-work-order-planting.ts:1457-1478`); the desk shows one reason and the penalty factor (`crop-desk.tsx:1048-1066`) |
| Diversity: does it change quality and yield, or is it a readout | partial | no | no | Per-field `diversityIndex` only (`crop-desk.tsx:1043-1045`, `crop-plan.ts:496-498`); no farm number, no band word, no "readout only" label; the engine advisory is `rotationDiversityAdvisory` (`field-history.ts:239`) |
| Avoid penalties: root interval, continuous corn, pathogen and weed pressure, zone-weighted | partial | no | no | Only the penalty factor and first reason appear (`crop-desk.tsx:1054-1065`); continuous-crop hint at `crop-plan.ts:240-246`; zone-level acceptance exists (`crop-zones.ts:1533`, `field-history.ts:488-500`) but no zone rows reach the desk |
| Amend a plan with numbered revisions and a variance view | no | partial | no | `cropPlanVarianceReadout` and revision/supersedes fields exist (`engine/crop-plan.ts:220-250`), and `get_field_budget` returns ledger variance (`field-work.ts:1930`); no UI |
| Set the tillage system | yes | yes | no | `action-catalog.ts:194-199`; tillage also appears as a field stress chip (`crop-plan.ts:161-164`) |
| Planting writes history and journal | yes | yes | partial | The plant action is curated (`action-catalog.ts` plant entry) and writes field history on completion; the journal records the result |
| Empty state that teaches the first rotation step | partial | partial | no | The Crop desk falls back to "No fields reported." (`crop-desk.tsx:920-925`); there is no rotation-specific empty state |

Legend: yes = the surface exists and is specific to the requirement; partial = a generic or inferred version exists; no = no player-facing surface.

## Gaps

- There is no Rotation desk. `office-dialog.tsx:61-66` routes a `crops` tab to `CropDesk`, but the desk is a catalog, a guide, a current-stand grouping and a per-field conditions grid - not a history grid or plan board.
- Field history is a single joined string (`crop-desk.tsx:1041`) with no year labels, even though the projection carries `yearIndex` and `yieldPerAcre` per season (`protocol.ts:1057-1063`).
- The rotation verdict is computed against `field.cropStand?.cropId` (`observation.ts:993-1002`), so the player sees the verdict for what is already planted, never for the crop they are about to choose. The plant form's acceptance check is only reachable after submission.
- Advisory versus enforced is not surfaced before planting: the default policy is advisory (`registry-work-orders.ts:127-143`) and produces a `rotation_interval_short` warning, but the desk has no pre-plant preview and no "advised against - planting is allowed" label.
- Diversity is per-field only and unlabelled. There is no farm-wide number, no band word and no statement of whether it is a readout or a factor.
- No zone-level view: `crop-zones.ts:1533` and `field-history.ts:488-500` compute zone acceptance, and the Field desk lists zone records, but the Crop desk shows nothing per zone.
- No penalty explainer: pathogen pressure, weed pressure, root-crop interval and continuous-corn ceiling are not broken out with the crop that caused each.
- No plan board and no farm plan: `record_crop_plan` (`field-work.ts:1802`), `record_farm_plan` (`farm-plan.ts:22`) and `get_field_budget` (`field-work.ts:1917`) are raw tools with no curated entry (`action-catalog.ts` has only `set_tillage_system` at line 194).
- No assumption markers for crop budgets; the only plan-style preview in the desk is the generic program wizard.
- No amend dialog and no variance view: revision and `supersedes` exist in the plan state (`engine/crop-plan.ts:82`), and ledger variance exists in `get_field_budget` (`field-work.ts:1930`), but neither is displayed.
- The "Rotation & calendar" card (`crop-desk.tsx:918-970`) groups fields by their current crop, which is not crop history and has no calendar.
- `suggestions.ts` has no tight-rotation or continuous-corn suggestion; nothing warns before a third corn year.

## Proposed UX

- **Rotation desk** (Crops tab): a Field-history grid first, then the Plan board, then the Diversity meter and Penalty explainer for the selected field, with the Amend dialog opening from a plan cell. One desk, four earned panels.
- **Field-history grid:** fields as rows, the last four seasons as columns of crop chips with the year in the header, a years-since tooltip per chip, the current stand, and a tight-rotation flag that is a word plus an icon ("Tight rotation - corn 3 years"). Zones expand under a field row when zone data exists.
- **Plan board:** a year-by-field table where each cell is a planned crop with an assumption marker ("your input") and a state - planned, planted or diverged. A whole-farm row totals acres and budget. Clicking a cell opens the crop picker with an inline acceptance note.
- **Acceptance preview:** before recording or planting, show "Advised against - planting is allowed" versus "Refused" as distinct labels, with the reason list (root interval, consecutive years, inoculum) and the penalty factor now versus at the planned crop.
- **Diversity meter:** per field and farm, a band word plus number, a "what moves it" list, and an explicit "readout only" tag when it does not change quality or yield.
- **Penalty explainer:** per field and zone - pathogen pressure, weed pressure, root-crop interval and continuous-corn ceiling - each with its factor, the crop that caused it and the sequence that would clear it.
- **Amend dialog:** current plan versus proposed, variance per field, a numbered revision and a supersedes chip so old and new plans are never confused.
- **Empty state:** "No crop plan yet. Record one field's next crop to see its rotation acceptance."

## Data and server needs

- Extend `CropDeskView` (`protocol.ts:964-966`) beyond `fieldHistory`: zone history, farm diversity, planned crops with revision and supersedes, crop-plan budget and variance, and the acceptance verdict for a candidate crop.
- Project `recordCropPlan`/`latestCropPlan` and `cropPlanVarianceReadout` (`engine/crop-plan.ts:230-264`) into the desk; expose `get_field_budget` (`field-work.ts:1917`) and `record_farm_plan` (`farm-plan.ts:22`) as desk data.
- Add an acceptance endpoint or preview detail for a candidate `(fieldId, cropId)` so the UI can show a verdict before commit; today the check is inside the plant call (`registry-work-order-planting.ts:1457`).
- Publish zone-weighted penalty components separately instead of a single penalty factor.
- Label whether `diversityIndex` feeds any engine calculation or is informational; if it is informational, say so in the projection.
- Return the year index with each history season so the grid can label columns rather than joining crop ids.

## Accessibility

- Full keyboard path: Farm map -> Rotation desk -> field row -> season cell -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only flags: each year cell carries a crop letter, and the tight flag carries a word.
- Units everywhere, tabular figures: acres, bu/ac, $, years.
- The grid has a text-list mode; the diversity meter has a numeric readout and a band word.
- Reduced motion stops the row-highlight animation; the state is final.
- Eighth-grade copy; "rotation", "pathogen pressure", "root-crop interval", "supersedes" and "variance" are explained on first use.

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

## Emotional experience and pacing

- **Before:** curiosity about the farm's history.
- **During:** the satisfying puzzle of fitting crops to fields year after year.
- **After:** confidence when the plan holds, and healthy humility when reality diverges.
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

## Core dependencies (out of scope)

- Rotation acceptance, pathogen and weed pressure, continuous-corn factors and soil memory are engine models.
- Diversity index and zone penalty weighting are engine rules.
- Field history storage and its four-season bounds are engine state.
- Plan budgets are player assumptions; engine yield and price truth come from the crop and market engines.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Rotation desk. `office-dialog.tsx:61-66` routes a `crops` tab to `CropDesk`, but the desk is a catalog, a guide, a current-stand grouping and a per-field conditions grid - not a history grid or plan board.
  - Field history is a single joined string (`crop-desk.tsx:1041`) with no year labels, even though the projection carries `yearIndex` and `yieldPerAcre` per season (`protocol.ts:1057-1063`).
  - The rotation verdict is computed against `field.cropStand?.cropId` (`observation.ts:993-1002`), so the player sees the verdict for what is already planted, never for the crop they are about to choose. The plant form's acceptance check is only reachable after submission.
  - Advisory versus enforced is not surfaced before planting: the default policy is advisory (`registry-work-orders.ts:127-143`) and produces a `rotation_interval_short` warning, but the desk has no pre-plant preview and no "advised against - planting is allowed" label.
  - Diversity is per-field only and unlabelled. There is no farm-wide number, no band word and no statement of whether it is a readout or a factor.
  - No zone-level view: `crop-zones.ts:1533` and `field-history.ts:488-500` compute zone acceptance, and the Field desk lists zone records, but the Crop desk shows nothing per zone.
  - No penalty explainer: pathogen pressure, weed pressure, root-crop interval and continuous-corn ceiling are not broken out with the crop that caused each.
  - No plan board and no farm plan: `record_crop_plan` (`field-work.ts:1802`), `record_farm_plan` (`farm-plan.ts:22`) and `get_field_budget` (`field-work.ts:1917`) are raw tools with no curated entry (`action-catalog.ts` has only `set_tillage_system` at line 194).
  - No assumption markers for crop budgets; the only plan-style preview in the desk is the generic program wizard.
  - No amend dialog and no variance view: revision and `supersedes` exist in the plan state (`engine/crop-plan.ts:82`), and ledger variance exists in `get_field_budget` (`field-work.ts:1930`), but neither is displayed.
  - The "Rotation & calendar" card (`crop-desk.tsx:918-970`) groups fields by their current crop, which is not crop history and has no calendar.
  - `suggestions.ts` has no tight-rotation or continuous-corn suggestion; nothing warns before a third corn year.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
