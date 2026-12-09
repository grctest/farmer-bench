# Farm weather station - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-02-farm-weather-station.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The Manual weather card already shows today, a seven-day outlook and work-window flags, but there is no station-backed chip, error band, forecast-skill audit or Shop entry for the station itself.

## What the prompt asks for

- Buy and install one farm-wide station (no field picker) with price, accuracy, install hours and lifetime visible.
- Tighten the published weather and forecast error band and label affected reads as station-backed.
- Change at least one real decision: work-window flags, forecast-skill review, scouting timing or irrigation timing.
- Post the expense once, persist through the year boundary, count residual in NAV once, and show the enabling tool when absent.
- Refuse duplicates kindly, explaining that one station covers the farm.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Station Shop card | no | partial | no | `ShopDialog` has no Sensors tab; `buy_sensor` generic tool only |
| Install farm-wide, no field | no | partial | no | `buy_sensor` schema handles it, but no UI explains the farm-wide case |
| Forecast with error band and station badge | partial | partial | no | `WeatherCard` shows today + 7-day outlook; no band or badge; `Hud` shows a one-line weather summary |
| Work-window flags with reasons | no | partial | no | `WeatherCard` renders spray/harvest/outdoor status chips with a title code |
| Forecast-skill audit | no | no | no | No history of forecast vs actual is projected |
| Duplicate refusal | no | partial | no | Engine result code only |
| NAV residual counted once | no | no | no | No sensor asset in NAV breakdown |

## Gaps

- The station is discoverable only by searching the tool list; the Shop implies sensors do not exist.
- `WeatherCard` shows raw values without an error band, so the station's value cannot be felt.
- Work-window chips have a status but no reason text, next good window or station attribution.
- No forecast-skill review exists even though `weather.days` is already available.
- Installed station status, lifetime and residual are not projected.

## Proposed UX

- **Shop → Sensors & Information:** station card with price, accuracy ("weather and forecast reads error ×0.Y"), focus chips, install hours, lifetime and `covers the whole farm`.
- **Weather panel:** today and next days with temperature, rain chance/amount and wind, each with an error band and a `Station-backed` badge; a `No station - default band` empty state with a Shop link.
- **Work-window card:** each operation with a flag (good / marginal / blocked), the reason ("wind too high for spraying") and the next good window.
- **Forecast-skill audit:** a small table of forecast vs actual for past days with bias/error summaries and an honest small-sample note.
- **My sensors row:** station with install date, lifetime, status and no field column.
- **Primary flow:** notice a default-band forecast → buy and install → band narrows with a badge → a work-window decision changes → review the skill audit later.

## Data and server needs

- Extend the `sensors` projection with farm-wide devices (`fieldId: null`) and their accuracy multiplier.
- Extend `WeatherView` with an error band per value, a `stationBacked` flag, forecast-vs-actual history and work-window entries `{operation, status, reason, nextGoodWindow}`.
- Return structured `details` on purchase and duplicate refusal (`existingSensorId`, `installedDay`).
- Include sensor residual value in `navBreakdown`.
- Keep hidden weather, forecast generation and noise multipliers server-side.

## Accessibility

- Forecast values are numbers with units and bands, not colour-only.
- Work-window flags use text + icon + colour.
- The skill-audit table has a caption and text summary.
- Dialogs trap focus; purchase receipts are announced.
- Reduced motion disables weather icon animation.

## Acceptance criteria

- [ ] A student can buy and install a farm-wide station without picking a field, and without reading JSON or a tool name.
- [ ] The tightened error band and station-backed label appear on affected reads.
- [ ] At least one real decision (work window, timing or audit) visibly changes.
- [ ] A duplicate purchase is refused without taking cash.
- [ ] The station persists through the year boundary and is counted once in NAV.
- [ ] The forecast never exposes hidden weather truth.

## Core dependencies (out of scope)

- Hidden weather, forecast generation, noise draws and accuracy multipliers are engine-owned; the UI displays the published band and flags.
- Sensor catalog rows are content; the UI reads them.
- The exact effect of the station on each downstream decision is a core rule; the UI shows which decisions cite it.
