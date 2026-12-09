# The planting-window farmer

## Verdict
**Playable with manual fallback.** Every timing stage has an invokable Manual path - microclimate, replant advice, planting/replant, insurance, acreage filing, prevented planting and status - but Guided shows only generic plant/harvest and no calendar or coverage meter.

## Player loop
- Watch soil temperature, GDD, forecasts and frost before the final-planting date.
- Plant each field inside its optimum window, then evaluate crusting, frost, heat and population for a replant decision.
- File insurance coverage and acreage so late planting never voids protection, and claim prevented planting only with a real policy and filed acres.
- Track flowering heat risk into grade and yield.
- Repeat an equivalent season path and compare on-time versus late outcomes.

## Required actions
- Orientation: `get_field_status`, `get_field_microclimate`, `get_weather_forecast`, `get_crop_guide`, `get_replant_advice`.
- Planting: `plant_field` (`plantingDay`, `replant`, frost overrides), `activate_work_order`.
- Coverage: `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting`, `get_insurance_status`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Field status / microclimate | Partial - Check a field | Yes - read tools, output in Inbox | Generic run only | No GDD or soil-temperature gauge |
| Weather / frost forecast | Partial - today only | Yes - 7-day plus work windows | Generic run only | Guided lacks forecast |
| Crop guide / windows | No | Yes - read tool | Generic run only | No per-field window calendar |
| Replant advice | No | Yes - field and crop pickers | Generic run only | No decision card or trigger summary |
| Plant a field | Yes - with suggested seed units | Yes | Generic run only | No final-planting warning before submit |
| Replant | No | Yes - `replant` boolean on `plant_field` | Generic run only | No failed-stand context in the form |
| Enroll insurance | No | Yes - crop, coverage, acres; policy id optional | Generic run only | No deadline or premium preview |
| File acreage report | No | Yes - crop, filed acres, year | Generic run only | No reminder that coverage depends on it |
| Claim prevented planting | No | Yes - field picker, crop, acres, factor | Generic run only | No policy/event context |
| Insurance status | No | Yes - read tool | Generic run only | Inbox prose only |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
- No planting-window surface exists. Guided Farm offers Plant, Scout, Soil test, Harvest and Check a field (`src/_astro/src/game/action-catalog.ts:41-163`), but nothing shows optimum versus late versus void dates, GDD remaining, soil temperature or predicted flowering.
- The field observation carries zones, stand stage, GDD accrued/target and soil evidence (`src/farmbench/engine/observe.ts:3275-3310`), but the play UI never renders the observation; `FarmMap` and Holdings show only id, crop, stage and acres (`src/_astro/src/components/play/farm-map.tsx:65-79`).
- The Plant dialog gives no final-planting warning, frost gate explanation or insurance consequence; the schema fields are raw booleans (`finalPlantingOverride`, `frostOverride`) and are not even rendered unless required.
- Insurance deadlines and coverage status appear only as generic deadline rows or Inbox text; there is no policy card, acreage-report checklist or prevented-planting workflow.
- No seed field exists at session creation, so the same window cannot be replayed; `plantingDay` is a raw number field with no calendar input.
- The AI cockpit has no scenario or persona field; it cannot be told to chase optimum planting windows (`src/_astro/src/islands/AIScreen.tsx:173-265`).

## Recommended UX
- Add a **Planting window** desk per field: a season bar with optimum, late and void dates, soil-temperature and GDD gauges, predicted flowering, and frost risk for the next 7 days.
- Put a window warning and the coverage consequence directly in the Plant/Replant dialog, with an explicit override reason field.
- Add a replant decision card: emergence loss, stand count, frost/heat damage, remaining GDD and cost of replant versus expected yield.
- Add an insurance card: policy status, sales-closing and acreage-report countdowns, filed acres by crop, prevented-planting eligibility and indemnity preview.
- Show flowering heat risk and its projected grade/yield effect on the field card.
- Add seed and opening-scenario controls to session creation.

## Priority
P1 - the actions are all reachable in Manual, but a timing specialist cannot see the timing.

## Acceptance script
1. Start a Manual session; call `get_field_microclimate` and `get_replant_advice` for a field and confirm the outputs in the Inbox.
2. Plant a field before the optimum window and confirm `plantingDay`, seed units and machine/operator are accepted.
3. After a damaging event, use `plant_field replant=true` and confirm the failed attempt is non-destructive.
4. Enroll insurance before the sales-closing deadline, file an acreage report, and read `get_insurance_status`.
5. Claim prevented planting with a real policy and filed acres; confirm the ledger/NAV indemnity posts once.
6. Plant after the final-planting date and confirm coverage is voided and the UI warned you (today: it does not).
7. Open Guided Farm and confirm there is no window, replant or insurance action.

## Core dependencies (out of scope)
- Every named tool is registered (`get_field_microclimate`, `get_replant_advice`, `plant_field`, `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting`, `get_insurance_status`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: V28-02 (Medium) - `getReplantAdvice` prefers caller `plantingDay`/`rainMmLast48h` over persisted stand values.
