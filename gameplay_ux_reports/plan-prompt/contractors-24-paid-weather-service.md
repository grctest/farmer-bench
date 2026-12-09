# Paid weather service - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-24-paid-weather-service.md` against the current FarmBench dashboard.

## Verdict

Partially supported - today's weather, a seven-day outlook and spray/harvest/outdoor work-window badges already render in Manual, but the paid/free source comparison, subscription, freshness and forecast-accuracy journal do not exist.

## What the prompt asks for

- Compare the paid service with the extension bulletin and neighbour coffee on cost, lag and accuracy.
- Subscribe with the fee, zero wait, no owner-hours and the three-day freshness window shown.
- Read a day-by-day forecast with temperature, rain, wind, heat/cold index and a work-window badge, each day expandable.
- Plan work around it: a task table with green/amber/red windows, the reason, and a book-crew action.
- Frost, storm, heat and cold alerts that name affected fields, recommend an action and can be dismissed or snoozed.
- Honest quality: a forecast-versus-observed journal, stale forecasts visibly unusable, free sources still available.
- Cancel terms, duplicate-subscription protection and no double charge.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Today's weather | yes | yes | no | Hud line in `farm-summary.tsx:63-69`; `WeatherCard` in `weather-card.tsx:71-114` |
| Seven-day outlook | no | yes | no | `weather-card.tsx:116-134` renders `context.weather.days` |
| Work-window status (spray, harvest, outdoor) | no | partial | no | Badge row with code tooltip in `weather-card.tsx:136-153`; no reasons or booking |
| Compare paid/free weather sources | no | no | no | No source tray in either island |
| Subscribe and cancel with terms | no | no | no | `paid_weather_service` exists in the advice engine (`src/farmbench/engine/info-network.ts:129-137`) but has no UI |
| Frost/storm/heat/cold alerts | partial | partial | no | Guided Farm journal alerts tab shows a summary (`journal-panel.tsx:243-259`); Manual `AlertList` shows severity, category, enabling tool and message (`evidence-lists.tsx:143-239`) |
| Affected fields and recommended action per alert | no | partial | no | `DeadlineList` shows `affectedIds` (`evidence-lists.tsx:342-346`); alerts do not |
| Freshness chip and stale lock | no | no | no | No source/freshness fields in `WeatherView` (`protocol.ts:621-635`) |
| Forecast-accuracy journal | no | no | no | No forecast-versus-observed record in `TurnContext` |

## Gaps

- The seven-day outlook is generated straight from the run seed in the projection (`observation.ts:149-166`), so it is the deterministic future weather rather than a source-specific forecast with fidelity; the UI cannot show paid versus free quality from it.
- No subscription state, no ledger line and no cancel explanation.
- The work-window row is a static badge list; there is no planner, no per-task reason and no crew booking.
- Alerts show a message and enabling tool only: no affected fields, recommended task, dismiss or snooze. Guided Farm's alert tab is weaker than Manual's.
- No weather journal, so the student never sees a forecast miss.

## Proposed UX

- **Weather strip** in the Guided Farm Hud: today plus three days, a source badge ("Paid forecast · fresh 3 days" / "Extension bulletin · 2 days old" / "Neighbour guess"), and **Compare sources** / **Subscribe** buttons.
- **Sources tray**: three cards - Paid ($20, instant, usually right), Extension bulletin (free, 3-day lag, solid), Neighbour coffee (free, 1-day lag, hit or miss) - each with a "what you get" line and an accuracy band.
- **Subscribe dialog**: $20 per period, zero wait, no owner-hours, three-day useful window, cash after purchase, cancel terms ("unused days are not refunded"), and confirm.
- **Forecast reader**: day rows with date, temps, rain, wind, heat/cold index and a work-window badge; each row expands to a one-sentence reason ("spray: amber - wind 6 m/s and rain after noon").
- **Work-window planner** on the Field card: task table (plant, spray, irrigate, harvest) with window color, reason and **Book crew**.
- **Alert cards**: frost/storm/heat/cold, affected fields, recommended action, **Snooze** and **Dismiss**, linking to the planner.
- **Weather journal**: forecast versus observed per day, including honest misses.
- Primary flow: notice a window or alert → compare sources → subscribe → read forecast → plan work → check the journal afterwards.

## Data and server needs

- `TurnContext.weather`: add source provenance and freshness (`sourceId`, issued day, expires day, accuracy band, fidelity), subscription state and forecast-versus-observed history; today only `today` and seven seed-derived days are projected (`protocol.ts:621-635`).
- Protocol: `WeatherSourceView`, `ForecastDayView` with window reasons, `SubscriptionView`, `WeatherJournalEntryView`.
- Routes: `GET /api/sessions/:id/weather` and a subscription endpoint (or a turn call); alerts already flow through `TurnContext.alerts`.
- Redactions: `records.ts` skips `climate` (`records.ts:15-29`); the client should not derive forecast quality from the seed-derived `dailyWeather` helper, only from server-scoped source data.

## Accessibility

- The forecast strip is a table for screen readers: date, temperature, rain, window.
- Alerts pair icon, text and color; color is never the only signal.
- The work-window table sorts by task and day with labeled columns.
- The weather animation stays static under reduced motion; temperatures always carry units.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three sources are comparable on cost, lag and accuracy.
- [ ] The fee, zero lag and three-day freshness are shown before subscribing.
- [ ] A frost or storm alert names the affected fields and a recommended action.
- [ ] A stale forecast cannot be used as if fresh, and the journal shows forecast versus observed.

## Core dependencies (out of scope)

- The weather simulation and the accuracy/bias draw.
- The multiplier chain from sensor, subscription and advice quality; the UI can show a quality meter but not invent the numbers.
- The work-window gating rules in the scheduler.
- Subscription settlement and the freshness clock.
