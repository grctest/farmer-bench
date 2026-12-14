# Paid weather service - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-24-paid-weather-service.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the weather strip, a seven-day outlook, work-window badges, the frost watch and the subscription list already exist, but the paid-versus-free source choice, the subscribe preview, the freshness chip and the forecast-accuracy journal do not.

## What the prompt asks for

- A comparison of the paid service, the extension bulletin and neighbour coffee on cost, lag and accuracy.
- A subscribe flow that shows the fee, zero wait, no owner-hours and the three-day useful window before purchase.
- A forecast card with day-by-day temperature, rain, wind, heat/cold index and a work-window badge, each day expandable.
- A work-window planner for plant, spray, irrigate and harvest with green/amber/red windows, the reason and a "book crew" action.
- Frost, storm, heat and cold alert cards naming affected fields, a recommended action and dismiss/snooze.
- A sensor-quality explainer as a simple meter, not a formula.
- A freshness chip and a weather journal comparing forecast with observed weather.
- Failure recovery for no cash, stale forecast, wrong forecast, an alert with no field and a duplicate subscription.
- Automation for "alert me before a frost" and "only spray when the window is green", with a trigger preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare paid, bulletin and coffee sources | no | no | no | No source tray; `subscribe` is an uncurated specialist tool, absent from `action-catalog.ts` |
| Subscribe with fee and freshness preview | no | partial | no | Generic form for `subscribe` (`info-economy.ts:453-520`); catalog entry `weather_premium` at $180 (`info-subscriptions.ts:46-58`); no preview surface |
| Forecast card with confidence and work windows | partial | yes | no | HUD strip shows high/low/rain today (`farm-summary.tsx:83-89`); Manual card shows 7 days and spray/harvest/outdoor statuses (`weather-card.tsx:71-150`); engine forecast has 80% bands (`observe.ts:496-612`) |
| Work-window planner per task | no | partial | no | Work-window badges in the weather card (`weather-card.tsx:137-150`); field operations read trafficability and window gates (`field-desk.tsx:160-230`, `work-windows.ts:304`) but no planner table |
| Alert cards for frost/storm/heat/cold | partial | partial | no | Suggestions turn alerts into "Protect the crop from frost/heat" cards (`suggestions.ts:154-195`); water desk frost watch (`water-desk.tsx:345-365`, `895-915`); no field list or snooze |
| Sensor-quality explainer | no | no | no | Sensor coverage matrix exists (`info-desk.tsx:538-578`); no quality meter or explanation |
| Freshness chip | no | no | no | Subscription expiry is text (`info-desk.tsx:579-644`); no forecast freshness state |
| Forecast-accuracy journal | no | partial | no | Forecast-skill audit scores the student's own submitted forecasts (`info-desk.tsx:733-792`), not source reliability |
| Failure recovery | no | partial | no | `explainCode` maps codes to sentences (`language.ts:3-38`); duplicate and no-cash paths exist only in the engine (`info-economy.ts:490-505`) |
| Automation for frost/spray triggers | no | no | no | No weather automation in the client; `automation-plan.ts` covers farm automation records |

Legend: `yes` = the surface exists and is usable; `partial` = some evidence or only a generic form; `no` = not represented in that surface.

## Gaps

- The paid service is a name in a generic tool list: `weather_premium` never appears in the client, and its $180 fee, noise multiplier and waived visit fees are invisible (`info-subscriptions.ts:46-58`).
- `get_weather_forecast` already distinguishes coarse free bands from premium 80% bands (`observe.ts:496-612`), but the UI's weather card reads `context.weather.days`, which carries no confidence interval (`protocol.ts:1152-1166`).
- Today's card never says a forecast is a probability; the band exists in the engine (`weather.ts:179-186`) and is discarded in the view.
- Work windows appear as three badges, not as a planner with reasons; `assessWorkWindow` (`work-windows.ts:189`) has more detail than the card shows.
- Frost handling is buried in the Water & Energy desk (`water-desk.tsx:880-915`) rather than an alert that names fields.
- No paid-source freshness, no weather journal, and the existing skill audit judges the student's forecasts, not the service (`info-desk.tsx:733-792`).
- No subscription comparison, so the student cannot see that the bulletin is free and slow or that coffee is free and noisy (`info-network.ts:54-134`).
- No automation preview for frost or spray triggers.

## Proposed UX

- Weather strip in the HUD stays one line, but gains a "Go pro?" chip when no weather subscription is active; clicking opens the Info desk.
- Info desk gets a compact "Weather sources" tray of three cards in a stable order: Paid ($20/season, instant, usually right), Extension bulletin (free, three-day lag, solid), Neighbour coffee (free, one-day lag, hit or miss). Each card states cash, lag and accuracy in words, with a "not selling you anything but the forecast" note on the paid card.
- Subscribe dialog: $20, zero wait, no owner-hours, useful for three days, what happens to remaining days on cancel, and a confirm sentence. Duplicate attempts open the active subscription with no charge.
- Forecast card: a seven-day table with date, low/high with p10-p90 in words, rain, wind, heat/cold index and a window badge. Each row expands to a one-sentence reason ("too wet for spray", "lightning window").
- Work-window planner table: task, day, window, reason and "book crew"; a red window cannot be booked, an amber one asks for approval.
- Alert card for frost, storm, heat and cold: affected fields, recommended action, "plan work" and snooze. A missed frost is reported after the damage, honestly.
- Sensor-quality meter: one bar with a sentence about how sensors tighten the band, never a formula.
- Freshness chip: "Fresh - 3 days left", "Use today", "Stale - subscribe again".
- Weather journal: per day, forecast band versus observed low/high/rain, with a plain note that one miss is not proof the source is bad.
- Automation: a rule preview ("on frost alert, notify and open the frost card"), one-time confirmation.

## Data and server needs

- `WeatherDayView` (`protocol.ts:1152-1161`) needs optional `tMinBand`, `tMaxBand`, `precipBand` and a `source` label; `WeatherView` (`1163-1166`) needs the active source and freshness.
- Today's `workWindow` already exists as unknown on `weather.today` (`weather-card.tsx:75`) but should be a typed slice with per-task status, reason and enabling tool from `assessWorkWindow` (`work-windows.ts:189-230`).
- A `WeatherSourceView` from `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:54-135`) plus the active `weather_premium` record (`info-subscriptions.ts:46-58`).
- The `AdviceRead.minTempC` field is already published for frost reads (`info-advice.ts:622-624`).
- Journal reconciliation must be computed server-side from seeded weather and the issued forecast; never leak future weather before the day resolves.
- Redaction: no hidden weather truth, no noise draw, only the published intervals.

## Accessibility

- The forecast strip is a real table for screen readers, each day read as date, temperature band, rain and window.
- Alerts pair icon, text and color; color is never the only signal.
- The work-window table is sortable by task and day with labeled columns.
- Reduced motion keeps weather glyphs static and readable; no full-screen weather effects.
- All temperatures carry the unit and all money the grouped $ format.

## Player mental model and learnability

- **Prerequisites:** the student reads the weather strip, knows a work window gates planting, spraying, irrigation and harvest, and has seen a forecast miss.
- **Likely misconception:** a forecast is the weather. Each day is marked as a probability and observed weather stays visually separate.
- **First success:** compare the three sources, subscribe for $20, and plan one spray into a green window the same day.
- **Teaching order:** the weather strip, source comparison, work windows, frost and storm alerts, heat and cold indices, the accuracy journal.
- **Safe practice:** free sources stay available and a planned task can be rescheduled without penalty.

## Usability risks

- **Spraying on a stale forecast** - prevention: the freshness chip reads "Stale - subscribe again" and the planner refuses the window; recovery: renew in one click and re-plan.
- **Reading a green window as no risk** - prevention: the row states its reason and remaining risk; recovery: the alert card links to the affected fields.
- **Paying twice** - prevention: the subscribe button shows the active period; recovery: a duplicate attempt opens the existing subscription with no charge.
- **Reading a probability as a promise** - prevention: the band is always in words beside the point value; recovery: the journal shows the miss without blame.

## Emotional experience and pacing

- **Before:** morning-ritual curiosity, a glance at the sky strip.
- **During:** a calm, quick decision - is this window good enough to commit the crew?
- **After:** confidence when the window holds; honest acceptance when the forecast misses.
- **Peak and ending:** a frost alert resolving into a saved field is the peak; the weekly accuracy journal is the ending. Remove alarm fatigue from repeated alerts.

## Juice and feedback moments

- **Work window turns green** (level 2): the row fills with the task chip; reduced motion: color plus a text label; sound: none.
- **Frost alert** (level 3, Guided milestone): the alert card pulses once and field tiles take a frost tint; reduced motion: static badge and field list; sound: opt-in bell.
- **Forecast accuracy review** (level 1): predicted and observed temperatures line up; reduced motion: the same table values; sound: none.

## Open questions

- Is $20 per season low enough to subscribe without hesitating, yet high enough to feel real?
- Do students read the heat/cold index, or only the work-window color?
- Should a missed frost alert appear before or after the field damage is visible?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] A student can compare the three weather sources on cost, lag and accuracy.
- [ ] The subscription fee, zero lag and three-day freshness are shown before subscribing.
- [ ] A frost or storm alert names the affected fields and a recommended action.
- [ ] A stale forecast cannot be used as if it were fresh.
- [ ] The work-window planner explains why a window is green, amber or red.
- [ ] The journal shows forecast versus observed so reliability can be judged.
- [ ] Free sources remain usable without the subscription.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.

## Core dependencies (out of scope)

- The weather simulation and the accuracy/bias draw.
- The multiplier chain from sensors, subscription and advice quality; the UI can show a meter but cannot invent the numbers (`info-sensors.ts`, `info-subscriptions.ts`).
- The work-window gating rules in the scheduler (`work-windows.ts`).
- The subscription settlement and freshness clock (`info-subscriptions.ts`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - The paid service is a name in a generic tool list: `weather_premium` never appears in the client, and its $180 fee, noise multiplier and waived visit fees are invisible (`info-subscriptions.ts:46-58`). - still open
  - `get_weather_forecast` already distinguishes coarse free bands from premium 80% bands (`observe.ts:496-612`), but the UI's weather card reads `context.weather.days`, which carries no confidence interval (`protocol.ts:1152-1166`). - still open
  - Today's card never says a forecast is a probability; the band exists in the engine (`weather.ts:179-186`) and is discarded in the view. - still open
  - Work windows appear as three badges, not as a planner with reasons; `assessWorkWindow` (`work-windows.ts:189`) has more detail than the card shows. - still open
  - Frost handling is buried in the Water & Energy desk (`water-desk.tsx:880-915`) rather than an alert that names fields. - still open
  - No paid-source freshness, no weather journal, and the existing skill audit judges the student's forecasts, not the service (`info-desk.tsx:733-792`). - still open
  - No subscription comparison, so the student cannot see that the bulletin is free and slow or that coffee is free and noisy (`info-network.ts:54-134`). - still open
  - No automation preview for frost or spray triggers. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
