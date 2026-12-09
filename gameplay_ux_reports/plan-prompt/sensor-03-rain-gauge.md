# Rain gauge - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-03-rain-gauge.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Scouting and spraying are first-class actions and the gauge can be bought through the generic sensor tool, but no field-local rainfall, source label, coverage explainer or scouting band is shown anywhere.

## What the prompt asks for

- Buy and install a field-bound rain gauge with price, accuracy, scope, install hours and lifetime visible.
- One gauge per field with a unique id; duplicate or unbound installs fail without taking cash.
- Explicit coverage: the gauge sharpens scouting reads; it is not a moisture probe or a weather station.
- The reading changes at least one real scouting or intervention decision.
- Honest NAV residual at or below cost, persistence through the year boundary, purchase posted once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with scope and accuracy | no | partial | no | `ShopDialog` has no Sensors tab; `buy_sensor` generic tool |
| Install bound to one field | no | partial | no | `buy_sensor` requires `field_id`; no picker explanation |
| Field-local rainfall chip | no | no | no | `FarmMap` shows fields only; no gauge reading |
| Coverage explainer (covers / does not cover) | no | no | no | No UI describes the scope |
| Scouting read with source label and band | no | no | no | `scout_field` form has no source or band output |
| NAV residual counted once | no | no | no | No sensor asset in NAV breakdown |

## Gaps

- Sensors are absent from the Shop and from the Holdings card, so a rain gauge is invisible unless the player already knows the tool name.
- No rainfall value is projected per field; `WeatherView` is farm-wide only.
- The scouting action gives no indication whether it used a gauge or the farm estimate.
- The scope distinction (gauge vs probe vs station) has no in-game explanation, so the three products look interchangeable.
- Duplicate installs surface as a bare tool code.

## Proposed UX

- **Sensor Shop tab:** gauge card with price, accuracy, focus chips ("pest, weed, stand scouting"), `field device - one field`, install hours and lifetime.
- **Field sensors strip:** gauge chip with last rain amount, days since and a band, labelled `field-local`.
- **Coverage explainer:** a small table of what the gauge covers (pest, weed, stand scouting) and what it does not (soil moisture, weather forecast), with links to the probe and station cards.
- **Scouting card:** before/after band, `source: rain gauge on this field` or `source: farm estimate`, and the action it supports (`Scout` / `Defer`).
- **My sensors:** gauge rows with field, install day, status and lifetime.
- **Primary flow:** a scouting suggestion appears with a farm-wide estimate → the card offers a gauge → buy and install → scout the field → the source label and narrower band are visible in the result.

## Data and server needs

- Extend the `sensors` projection with field devices and per-field local rainfall `{mm, band, daysSince, source}`.
- Add a scouting read projection `{focus, band, source, recommendation}` so the card can show before/after.
- Return structured `details` on purchase/duplicate refusals.
- Include sensor residual value in `navBreakdown`.
- Keep hidden rainfall draws, noise multipliers and scouting math server-side.

## Accessibility

- Rainfall is shown in mm with a band and a text label.
- Coverage is a real table, not a colour legend; chips are text + icon + colour.
- Dialogs trap focus; purchase receipts are announced.
- Reduced motion stops the gauge animation.

## Acceptance criteria

- [ ] A student can buy, install and use a gauge without reading JSON or a tool name.
- [ ] The gauge's scope is explicit: scouting covered, moisture and forecast not covered.
- [ ] A duplicate or unbound install is refused without taking cash.
- [ ] A reading visibly improves at least one scouting or intervention decision.
- [ ] The purchase posts once, persists through the year boundary, and is counted once in NAV.
- [ ] The gauge never publishes hidden field truth.

## Core dependencies (out of scope)

- Hidden rainfall draws, noise multipliers, scouting math and residual valuation are engine-owned; the UI displays the published band and scope.
- Sensor catalog rows are content; the UI reads them.
- Moisture and forecast truth belong to the probe and station; this prompt only points at them.
