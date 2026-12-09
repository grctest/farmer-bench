# Soil-moisture probe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-01-soil-moisture-probe.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Irrigation is a Guided Farm chore and the probe can be bought through a generic tool form, but there is no sensor shop tab, installed-sensor list, moisture gauge with an error band or feasibility-checked mm target.

## What the prompt asks for

- Discover, buy and install a probe on a real field with price, accuracy, install time and lifetime visible in the Shop.
- One probe per field with a unique identity; duplicates or unbound installs fail without taking cash.
- An honest error band derived from published accuracy, never false precision.
- The reading turned into an actionable irrigation target in millimetres, with gates (water right, burst pipe, saturated soil) named.
- Water and energy settled once, the probe persisted through the year boundary, and residual value in NAV at most once.
- The sensor changes a decision; if it changes none, the card says so.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sensor Shop card (price, accuracy, lifetime) | no | partial | no | `ShopDialog` has no Sensors & Information tab; `buy_sensor` is a generic tool in `PlayScreen` |
| Installed-sensor list per field | no | partial | no | `get_sensors` / `list_sensors` prose in `InboxCard`; `RecordsDialog` lists opaque sensor ids |
| Moisture reading with error band | no | no | no | No moisture projection; `FarmMap` shows fields without moisture |
| Irrigation advice with mm target | no | no | no | `irrigate_field` form asks for an amount; no advice card |
| Feasibility gates named | no | partial | no | Engine refusals (water right, pipe, saturated) surface as tool errors |
| Water/energy receipt | no | partial | no | Irrigation result text in inbox; no receipt card |
| NAV residual counted once | no | no | no | No sensor asset in NAV breakdown |

## Gaps

- `ShopDialog` omits sensors entirely, so discovery depends on knowing the `buy_sensor` tool name.
- `HoldingsCard` has no sensors section; installed devices are only findable through the Records directory.
- No moisture value or error band is projected, so the gauge and confidence word cannot be drawn.
- The irrigation form has no advice, no expected moisture after, and no gate chips before submitting.
- Sensor residual value is invisible in the single-line NAV.

## Proposed UX

- **Sensor Shop tab** (`Sensors & Information`) in `ShopDialog`: probe card with price, accuracy ("reduces moisture-read error to 62% of default"), focus chips, install hours, lifetime and details.
- **My sensors** section: field, install day, age/lifetime, status (active / needs service / expired) and last reading.
- **Field sensors strip** on the field card: probe chip with a sparkline and band, plus a text summary ("moisture fell from 34% to 28% over 6 days").
- **Irrigation advice card:** current moisture, target mm, expected moisture after, feasibility chips (water right / pipe / saturated / no probe) with pass/fail and enabling actions, and `Irrigate`.
- **Receipt:** mm applied, water volume, kWh, cost and moisture delta.
- **Primary flow:** notice "Moisture unknown" → buy in the Shop → install on one field → read the band → get the mm target → clear or see gates → run → receipt.

## Data and server needs

- Add a `sensors` projection to `TurnContext`: installed devices `[{sensorId, kind, fieldId, installDay, lifetimeDays, status, accuracyMultiplier, lastReading}]` and sensor catalog rows with price, accuracy, focus, install hours and lifetime.
- Add an `irrigationAdvice` projection per irrigated field: current moisture, band, targetMm, expectedAfter, gates `[{gate, ok, reason, enablingTool}]`.
- Return structured `details` for irrigation receipts (mm, water volume, kWh, costCents).
- Include sensor residual value in `navBreakdown`.
- Keep hidden moisture, noise draws, feasibility rules and settlement engine-side.

## Accessibility

- Moisture is a number plus band plus word, never colour alone.
- Millimetres, kWh and dollars carry units and tabular figures.
- The sparkline has a text summary; feasibility chips are text + icon + colour.
- Dialogs trap focus; the install receipt is announced.
- Reduced motion disables the gauge animation; the band stays.

## Acceptance criteria

- [ ] A student can buy, install and read a probe without reading JSON or a tool name.
- [ ] The probe's accuracy is shown as an error band, not false precision.
- [ ] A duplicate install is refused without taking cash.
- [ ] The advice gives a mm target and names every failed feasibility gate.
- [ ] Irrigation water and energy post once and appear in the journal.
- [ ] The probe persists through the year boundary and its residual value is counted in NAV at most once.
- [ ] An expired or missing probe falls back to the default band and says so.

## Core dependencies (out of scope)

- Hidden soil moisture, noise draws, accuracy multipliers, feasibility rules, water rights, pivot condition and settlement are engine-owned; the UI displays what is published.
- Sensor catalog rows (price, accuracy, focuses, lifetime) are content; the UI reads them.
- Whether a sensor can be resold or reassigned is a core capability; the UI exposes it only if it exists.
