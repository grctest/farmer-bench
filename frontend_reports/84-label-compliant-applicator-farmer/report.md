# The label-compliant applicator farmer

## Verdict
**Playable with manual fallback** - the spray gate is enforced by the dispatcher and the label read exists, but Guided Farm cannot read a label, show drift risk, or set the strict/ticket options that make the gate inspectable before booking.

## Player loop
- Orient before booking: crop and stage, product inventory, rate units, wind, buffer distance, bloom/pollinators, PHI/REI/plant-back clocks, resistance.
- Read the label for the chosen product and confirm rate, crop, stage, buffer, pollinator, re-entry, plant-back, and resistance rules.
- Book the pass only when the label gate passes; if it refuses, read the reason and rebook or re-scout.
- Execute, then absorb REI closure, drift complaints, efficacy loss, resistance accumulation, and PHI harvest handling.
- Rotate modes to stay inside resistance rules and repeat a second cycle.

## Required actions
- Reads/orientation: `get_crop_protection_label`, `get_field_status`, `get_observation`, `get_drift_risk`, `scout_field`, `get_weather_forecast`.
- Booking: `spray_field` (field, product, rate; optional setup and ticket fields; optional `strict`/`strictLabelMode`).
- Execution: `activate_work_order`, `end_phase`, `advance_one_day`.
- Consequences/verification: `get_spray_stop_status`, `verify_field`, `manage_sprayer`, `get_food_safety_status`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Read a product label | No | Yes (`get_crop_protection_label`) | Partial | No label panel in Guided |
| Field status/stage | Yes | Yes | Partial | No PHI/REI/plant-back display |
| Scout | Yes | Yes | Partial | Fine |
| Drift risk / wind | No | Yes (`get_drift_risk`, weather card shows wind) | Partial | Guided HUD omits wind |
| Book spray | Yes (required fields + machine/operator) | Yes (schema fields) | Partial | No buffer/strict/ticket fields in Guided |
| See why a spray was refused | Partial (journal text) | Yes (tool envelope) | Partial | Reasons arrive only after confirm |
| Resistance/mode rotation | No | Partial (tool result text) | Partial | No mode history display |
| Spray-stop status | No | Yes | Partial | Manual only |
| Sprayer hygiene | No | Yes (`manage_sprayer`) | Partial | No hygiene card |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools, but it cannot load this persona prompt or take over the current session; the human protocol accepts only `mode: 'manual'`.

## Critical gaps
1. **Guided cannot inspect the label before spraying.** `get_crop_protection_label` is not in the Guided catalog, so the player books blind and learns about a PHI/REI/plant-back/buffer block from the rejection.
2. **Guided spray cannot set optional legal controls.** The action dialog renders only missing required fields plus `machine_id`/`operator`. Setup (`nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `tankMixIds`), ticket (`bufferM`, `stopRule`), and `strict`/`strictLabelMode` are invisible. Manual renders those under "More options", but `mapRef`, `rateCardId`, and `readBack` are absent from the generated form schema.
3. **No drift or pollinator context in Guided.** The HUD shows temperature/rain but not wind; `get_drift_risk` is Manual-only. The player cannot judge the buffer or the bee-hazard exposure before booking.
4. **Resistance rotation has no memory.** Mode history and resistance factors are only in tool result text; there is no field or product mode display.
5. **Rejection language is thin.** `language.ts` has no entries for label codes such as `LABEL_VIOLATION`, `LABEL_RATE_EXCEEDED`, or buffer/PHI codes, so they fall back to a humanized code string rather than an explanation and next step.
6. **No sprayer hygiene status.** `manage_sprayer` is Manual-only and buried in the tool list; a contaminated or unregistered load only surfaces when a pass blocks.
7. **No structured inbox.** Label and drift reads land as prose/raw JSON, so comparing rate limits or stage ladders means reading text.

## Recommended UX
- Add a **Spray check panel** (Guided crops verb): pick field + product, then show the label limits (rate, crop, stage, buffer, pollinator, PHI/REI/plant-back, resistance), drift risk, and today's wind before the Book button.
- Add a `strict` toggle and a collapsible "Ticket" section to the Guided spray dialog; render the setup fields that already exist in the Manual schema.
- Add `get_drift_risk` and `get_crop_protection_label` as Guided read actions with structured result cards rather than inbox text.
- Show mode/resistance history per field and product.
- Add an inline sprayer-hygiene card with `manage_sprayer` actions.
- Map label rejection codes to plain language with the next enabling action in `language.ts`.

## Priority
**P1** - the gate already blocks bad passes, but the player cannot see the rules before booking. The Spray check panel plus strict/ticket fields converts a trial-and-error flow into a legible one.

## Acceptance script
1. Start Guided Farm; choose "Spray a field" and pick a field, product, and rate. Confirm the dialog has no label, buffer, strict, or ticket controls.
2. Confirm the pass; if it is refused, read the journal line and observe the code is humanized but not explained.
3. Open Manual mode; run `get_crop_protection_label` for the same product and `get_drift_risk` for the field; compare the limits with the booking.
4. Re-open `spray_field` in Manual, expand "More options", set `bufferM`, `stopRule`, and `strictLabelMode=true`, and submit; observe the different outcome for a pollinator/high-wind case.
5. Run `get_spray_stop_status` and `manage_sprayer`; confirm both are Manual-only.
6. Open `/ai` and launch a run; confirm no persona prompt can be loaded.

## Core dependencies (out of scope)
- No core tool is missing: `get_crop_protection_label`, `get_drift_risk`, `spray_field`, `get_spray_stop_status`, `verify_field`, and `manage_sprayer` all exist in `src/farmbench`.
- Known core issue from the scenario notes (not a frontend fix): L-02 numeric caller values still override state-derived `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, and `distanceToSensitiveM` at the gate.
