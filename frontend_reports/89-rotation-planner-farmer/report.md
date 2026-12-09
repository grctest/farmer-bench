# The rotation-planner farmer

## Verdict
**Playable with manual fallback** - planning and history tools exist and render in Manual, but Guided has no plan surface, and neither mode shows a field-by-year rotation history or the acceptance/diversity result that the persona is built on.

## Player loop
- Orient: field/zone crop history, years since each crop, current stands, soil constraints, planting prerequisites.
- Record a crop plan and tillage strategy; read back budgets and latest plan.
- Before each planting, check each field's history, acceptance, and diversity; pick a sequence that avoids tight-rotation penalties.
- Amend the plan with re-baselined variance when reality intrudes.
- Compare diverse versus tight sequences under the same seed and repeat the next season.

## Required actions
- Reads/orientation: `get_field_status` (`include_zones`), `get_zone_detail`, `get_crop_guide`, `get_observation`.
- Planning: `record_crop_plan`, `set_tillage_system`, `get_field_budget`, `record_farm_plan`, `get_farm_plan_status`, `get_farm_plan_variance`.
- Execution: `plant_field`, `harvest_field`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field/zone history | No | Yes (inbox via `get_field_status`) | Partial | No history matrix |
| Record crop plan | No | Yes (field/crop/acres and budget fields) | Partial | No plan editor or revision view |
| Set tillage system | Partial (action exists, no system field) | Yes | Partial | Guided dialog cannot choose the system |
| Read plan budget | No | Yes (`get_field_budget`) | Partial | Inbox prose only |
| Whole-farm plan/amend | No | Yes (`record_farm_plan`) | Partial | No variance comparison view |
| Acceptance/diversity | No | Partial (tool text) | Partial | No acceptance badge before planting |
| Zone detail | No | Yes (`get_zone_detail`, zone id typed) | Partial | Zone ids not entity options |
| Plant/harvest | Yes | Yes | Partial | No rotation warning at plant time |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools, but it cannot load this persona prompt or take over the current session.

## Critical gaps
1. **No rotation history matrix.** The UI never renders field × year crop history or years-since. `get_field_status include_zones` output is inbox prose, and `get_zone_detail` requires a zone id that is not an entity option.
2. **No plan editor.** `record_crop_plan` is Manual-only and is a flat form; there is no per-field plan row, revision list, supersedes chain, or amend flow. `record_farm_plan` is a separate, even larger form.
3. **Acceptance and diversity are invisible.** `rotationAcceptance` and `rotationDiversityIndex` results are not shown as badges or warnings before planting; the Guided plant dialog has no rotation hint.
4. **Penalty risk is invisible.** Tight-rotation pathogen/weed pressure, root-crop intervals, and continuous-corn ceilings are not surfaced at plan or plant time.
5. **Zone parity is hard to use.** Zone ids must be copied from inbox output; there is no zone picker or zone map.
6. **Plan variance is a tool call, not a view.** `get_farm_plan_variance` output is prose; there is no planned-versus-actual table.
7. **Guided has no planning verb.** The crops group has plant/till/fertilize/spray/scout/irrigate/harvest/terminate/status/soil-test/lime/amend/tillage/pasture, but no plan. The tillage chore is also a shell: `set_tillage_system` is schema-less with no required args, so the dialog offers only the field selector and cannot choose no-till/strip-till/reduced/conventional/ridge.

## Recommended UX
- Add a **Rotation planner** screen (Guided crops verb): a field × year grid with history, planned crop selector, years-since badges, diversity index, acceptance warnings, and tight-rotation risk. Save/Amend buttons.
- Add zone drill-down from the grid, with zone ids as pickers.
- Show a rotation warning in the plant dialog when the selected crop conflicts with history.
- Add a planned-versus-actual variance table after `record_farm_plan` amend.
- Prefill `record_crop_plan` from the grid rows and show the latest plan/revision.

## Priority
**P1** - the persona is about sequence, and the UI shows no sequence. The planner grid is the single highest-value screen.

## Acceptance script
1. Start Guided Farm; confirm there is no plan or history action.
2. Open Manual mode; run `get_field_status` with `include_zones=true`; read the inbox.
3. Run `record_crop_plan` for two fields, then `get_field_budget`; run `record_farm_plan` and `get_farm_plan_variance`.
4. Plant a crop that follows the same family and observe whether any rotation warning appears before or after the call.
5. Run `get_zone_detail` with a zone id copied from the inbox.
6. Open `/ai` and launch a run; confirm no persona prompt or rotation cockpit exists.

## Core dependencies (out of scope)
- No core tool is missing: planning, history, zone, crop-guide, budget, and farm-plan tools all exist in `src/farmbench`.
- Known core issues from the scenario notes (not frontend fixes): R-01 `rotationAcceptance` never refuses a planting; R-02 the live harvest call drops the continuous-corn ceiling context.
