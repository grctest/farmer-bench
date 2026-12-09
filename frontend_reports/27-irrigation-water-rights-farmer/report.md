# The irrigation and water-rights farmer

## Verdict
**Playable with manual fallback.** Irrigation, VRI, fertigation, frost arming and winterisation are all expressible in Manual through field-scoped forms, but Guided offers only "Irrigate a field" and water-right/source ids must be typed blind.

## Player loop
- Read water rights, wells, annual use, drought-adjusted flow, stage windows, frost outlook, energy cost and the obligation wall.
- Acquire a water right within annual limits, test the well, and schedule stage-weighted irrigations within well capacity.
- Set per-zone VRI multipliers, pair fertigation with fertilizer inventory, arm frost protection on freeze nights, service the pivot and control drainage.
- Winterise before the deadline and avoid burst pipes.
- Reconcile water used, pumping energy, stress-avoided yield and the eventual graded lot.

## Required actions
- Orientation: `get_water_status`, `get_field_status`, `get_weather_forecast`, `get_climate`, `get_upcoming_obligations`.
- Rights: `buy_water_right`, `test_well`.
- Scheduling: `irrigate_field`, `schedule_irrigation`, `inspect_pivot`.
- Precision: `set_variable_irrigation`, `schedule_fertigation`.
- Frost and winter: `manage_water_ops` (`frost`/`pivot`/`outlet`/`status`), `winterise_irrigation`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Water status / rights / wells | No | Yes - read tool, output in Inbox | Generic run only | No water dashboard |
| Buy water right | No | Partial - field picker works; `source` text alias works | Generic run only | No water-source catalog picker |
| Test well | No | Partial - field id works as alias; `wellId` hidden | Generic run only | No well list |
| Irrigate a field | Yes | Yes - field picker plus mm | Generic run only | No stage or ET advice |
| Schedule irrigation | No | Yes - field plus mm | Generic run only | No sensor advice panel |
| Inspect / service pivot | No | Yes - field plus service | Generic run only | No pivot condition card |
| Set VRI zones | No | Partial - `rates` object as key/value or JSON | Generic run only | No zone map or multiplier table |
| Schedule fertigation | No | Yes - field, product picker, mm, rate | Generic run only | No paired-order preview |
| Frost protection | No | Yes - field plus mode/action | Generic run only | No freeze countdown or arm status |
| Winterise | No | Yes - field picker | Generic run only | No deadline warning |
| Weather / climate / obligations | Partial - today only | Yes - 7-day plus work windows | Generic run only | Guided lacks forecast and frost outlook |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
- Guided has exactly one water action, "Irrigate a field" (`src/_astro/src/game/action-catalog.ts:91-99`). There is no water-right, VRI, fertigation, frost or winterisation chore.
- `buy_water_right` needs `sourceId` (`src/farmbench/tools/registry.ts:512-515`). The schema has a plain `source` alias, so an expert can type an id, but no source catalog picker exists and `sourceId` itself is hidden as an entity key (`src/_astro/src/components/forms/schema-form.tsx:377-378`).
- `test_well` can be addressed by field, but there is no well table; `get_water_status` output is Inbox prose.
- VRI `rates` is an object rendered as a key/value editor or JSON (`src/_astro/src/components/forms/schema-form.tsx:626-653`); there is no per-zone multiplier grid or map, so zone mistakes are easy and invisible.
- Frost protection has no countdown or arm indicator, and the 7-day forecast/frost outlook exists only in Manual's `WeatherCard`; Guided shows today only.
- No pumping-energy cost panel, no annual-use gauge, and no stage-weighted irrigation advice; `schedule_irrigation`'s noisy sensor advice is Inbox text.
- Session creation has no seed or opening scenario, so a water-constrained season cannot be reproduced.

## Recommended UX
- Add a **Water** desk: rights and wells table (source, flow, annual limit, used, remaining), field water budget, stage-weighted demand, pumping energy and cost.
- Add a source picker backed by the water catalog, plus a well picker, so rights and tests never depend on typed ids.
- Add a VRI zone editor (table or field map) with per-zone multipliers, total-ordered millimetres and a saved-water preview.
- Add a frost card with tonight's low, arm/disarm toggle, protected acres and outcome; add a winterisation checklist with the day-280 deadline.
- Show pivot condition/service status and pair fertigation with the fertilizer lot it will consume.
- Render `get_water_status`, `get_climate` and `get_upcoming_obligations` as structured panels.

## Priority
P1 - water operations work, but the rights and precision layers that define the persona are blind-typed or invisible.

## Acceptance script
1. Start a Manual session; call `get_water_status` and confirm rights, wells and annual use appear in the Inbox.
2. Buy a right with `buy_water_right fieldId=... source=<sourceId> acres=...`; confirm cash posts and status updates.
3. Schedule and complete an irrigation; confirm soil water and pumping energy change.
4. Set VRI multipliers on two zones and confirm the settlement uses them.
5. Schedule a fertigation pair and confirm both the irrigation and fertilizer legs activate.
6. Arm frost protection on a freeze night, advance to Night, and confirm the outcome; then winterise before the deadline and confirm a burst-pipe refusal after it.
7. Open Guided Farm and confirm only the plain Irrigate action exists.

## Core dependencies (out of scope)
- Every named tool is registered (`buy_water_right`, `test_well`, `irrigate_field`, `schedule_irrigation`, `set_variable_irrigation`, `schedule_fertigation`, `manage_water_ops`, `winterise_irrigation`, `inspect_pivot`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: F27-01 (High) - `settleVariableIrrigation` acreage-weights zone depth but charges rights for the full ordered millimetres, so two equal zones receive half the paid water.
