# The lime-and-pH farmer

## Verdict
Playable with manual fallback. Guided Farm can soil-test a field and apply a flat lime rate, but it cannot choose precision-grid sampling, show nutrient sufficiency, recommend a rate or order lime; those are Manual-only tools with free-text zone ids.

## Player loop
- Read field pH, soil class, nutrient pools, lime history and sufficiency; sample soil (standard or precision grid, optionally by zone).
- Turn test results into a lime recommendation against a target pH (and buffer pH), compare per-zone prescriptions, and order lime.
- Apply lime with the right spreader/machine/operator, respecting inventory reservation and queueing; verify sufficiency and yield response.
- Reconcile test, lime, spreader, fuel/wear and queued-order costs against the field budget and actual yield; repeat next cycle.

## Required actions
Reads: `get_field_status`, `get_soil_report`, `get_soil_status`, `get_nutrient_status`, `get_field_budget`.
Testing and recommendation: `soil_test` (`sampling_mode`, `zone_id`), `recommend_lime` (`targetPh`, `bufferPh`), `variable_rate_apply` (redirects lime to `apply_lime`).
Purchase and application: `order_input`, `apply_lime` (`tonsPerAcre`, `zoneId`/`zones`, `spreaderId`, machine/operator).
Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field/soil status (`get_field_status`, `get_soil_status`) | Field-status button | Yes | Partial: model only, no brief | No pH/lime card; values are raw text |
| Nutrient status (`get_nutrient_status`) | No | Yes: Inbox text | Partial | Not surfaced in Guided |
| Soil test (`soil_test`) | Button "Soil test a field": target field only | Yes: sampling mode, zone id | Partial | Guided cannot choose `precision_grid` or a zone |
| Lime recommendation (`recommend_lime`) | No | Yes: declared schema (`targetPh`, `bufferPh`) | Partial | No recommendation screen or per-zone table |
| Variable-rate lime (`variable_rate_apply`) | No | Yes: returns unsupported for lime and redirects | Partial | Redirect is text-only; no link to `apply_lime` |
| Order lime (`order_input`) | Button "Order supplies": empty unless Shop prefill | Yes: product picker, quantity | Partial | Shop is unreachable; Guided cannot order lime |
| Apply lime (`apply_lime`) | Button "Apply lime": field target and tons/acre | Yes: zone ids, spreader, machine/operator, many options | Partial | No inventory check, zone selector or spreader picker in Guided |
| Field budget (`get_field_budget`) | No | Yes | Partial | No cost/return view |

## Critical gaps
- **No lime workspace.** pH, buffer pH, lime status/history, sufficiency, recommended t/ac and last test are not shown together anywhere.
- **Precision-grid path is Guided-inaccessible.** `samplingMode` and `zoneId` are hidden because only required args are rendered.
- **No zone entity picker.** `zone_id` is a free-text id (and optional zone fields are hidden when no zone records exist), so zone-specific work is not discoverable.
- **Ordering is effectively unavailable in Guided.** The Shop never opens and `order_input` has no required fields to render.
- **No recommendation-to-application handoff.** `recommend_lime` output does not pre-fill `apply_lime`; the redirect from `variable_rate_apply` is plain text.
- **No budget/return feedback.**
- **AI cockpit cannot be briefed** with the pH-correction strategy.

## Recommended UX
- Add a **Soil pH** card per field: pH, buffer pH, soil class, sufficiency, lime history, last test age, recommended t/ac, and buttons Test / Recommend / Order / Apply.
- Make `soil_test` a small wizard: sampling mode (standard vs precision grid), optional zone multi-select, cost and turnaround preview.
- Join `recommend_lime` output to the `apply_lime` form as a pre-filled per-zone rate table with checkboxes.
- Add zone entity options and a spreader/machine picker; show inventory reservation and queued work-order status.
- Show `get_nutrient_status` and `get_field_budget` in the same card as pH.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: lime recommendation → application handoff and zone support. P1: soil-test wizard and ordering. P2: budget/return view and AI brief.

## Acceptance script
1. Start a Guided farm. Open "Soil test a field" and confirm there is no sampling-mode or zone control.
2. Confirm "Apply lime" has a rate field but no zone, spreader or inventory context; confirm there is no recommendation action.
3. Switch to Manual, run `get_soil_status`/`get_nutrient_status` for a field and note pH and sufficiency.
4. Run `soil_test` with `sampling_mode=precision_grid` and confirm zone prescriptions appear (or the documented result).
5. Run `recommend_lime` with a target pH, then `order_input` for lime, then `apply_lime` with the rate and zone; confirm the work order queues or activates.
6. Advance days and confirm pH/sufficiency change in `get_field_status`.
7. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- `variable_rate_apply` intentionally does not settle lime prescriptions; `apply_lime` is the supported path.
- The prompt notes the three-season lime staleness window can exceed a 365-day horizon; that is an engine horizon property.
- Opening-scenario/ruleset selection and fixed-seed entry are not available in human modes.
