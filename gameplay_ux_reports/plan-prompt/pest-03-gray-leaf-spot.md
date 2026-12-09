# Gray leaf spot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-03-gray-leaf-spot.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the weather card and the generic scout/spray forms expose most of the raw inputs, but the wetness-driven risk card, fungicide window strip, treatment compare, resistance meter and mistimed-spray feedback do not exist.

## What the prompt asks for

- Make leaf-wetness conditions and canopy density readable as the driver of infection pressure.
- Make the economic threshold and the 18% maximum loss understandable before spending $30/acre.
- Show a fungicide window and PHI, and make a mistimed spray a visible miss rather than a silent success.
- Let resistance accumulate from repeated same-mode use and show it before the next pass.
- Make infection lower real corn yield/grade and follow the lot to sale.
- Keep the 480 degree-day band honestly labelled advisory.
- Provide a weather-driven risk card, pressure gauge with an advisory ghost, window strip, treatment compare, resistance meter, harvest attribution, alerts and automation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gray leaf spot chip on the field card | no | no | no | Field tiles show crop/stage/acres only (`view-model.ts:72-88`); summary line in `selected-entity.tsx:13-42` |
| 7-day wetness/canopy risk strip | no | partial | no | `WeatherCard` shows today plus a seven-day seed-derived outlook (humidity, rain, temperature) (`weather-card.tsx`); no wetness hours or canopy density |
| Read persisted disease pressure and band | partial | yes | no | `get_disease_risk` returns `infectionPressure`, `leafWetnessHours` and a treat/watch/clear band per field, but only as Inbox text/details (`inbox-card.tsx`) |
| Scout the field | yes | yes | no | `Scout a field` chore (`action-catalog.ts:82-90`); `scout_field` in the Manual tool browser |
| Spray fungicide ($30/acre) | partial | yes | no | `Spray a field` chore (`action-catalog.ts:72-81`); schema form and dry-run (`action-dialog.tsx`) |
| Fungicide window strip and PHI status | no | no | no | Work-window and PHI gates exist in the engine and appear only as refusal messages from `spray_field` |
| Treatment compare (spray / rotate / wait) | no | no | no | Separate forms; no compare surface |
| Resistance meter with mode history | no | no | no | Scout returns `resistance` at best as an Inbox primitive |
| Mistimed-spray feedback | no | partial | no | The tool message may explain a missed window; there is no dedicated badge or journal cause |
| Harvest attribution and sale | partial | partial | no | Turn results are summaries (`protocol.ts:681-688`); lots aggregate in Holdings (`holdings-card.tsx`); generic `Sell product` |
| Pest encyclopedia and field history | no | no | no | Records is a flat id list (`records-dialog.tsx:20-30`) |
| AI cockpit decision trace | no | no | no | `AIScreen.tsx` is a job console; `RunDetail.tsx` replays state, not disease decisions |

## Gaps

- The weather data the prompt needs is already in `TurnContext.weather.days` (humidity, rain, temperature) but no component computes or shows wetness-hours or a canopy risk sentence.
- `get_disease_risk` produces exactly the treat/watch/clear band the prompt wants, yet it is buried as one tool among hundreds in More tools and its output is plain Inbox text.
- No fungicide window strip: the green/amber/red state and days remaining are only discoverable by attempting a spray and reading the refusal.
- No treatment compare, so $30/acre, 65% efficacy, 18% max loss and resistance are never in one place.
- No resistance meter or mode history.
- No mistimed-spray badge; the journal records the code and message, not "window missed".
- No harvest attribution, no pest encyclopedia, no alert subscription, no empty state.

## Proposed UX

- **Weather-driven risk card** on the field card: a seven-day strip with wetness-hours bars, canopy density, and the plain sentence "12+ wet hours favours infection" with the current count. Colour is paired with a text value per day.
- **Fungicide window strip** in the spray dialog: green "window open", amber "closing", red "closed / PHI", each with days remaining and the reason.
- **Pressure gauge** with a threshold notch and a hatched "forecast ghost" bar tagged **Advisory**.
- **Treatment compare**: Spray ($30/acre, 65%, resistance +), Rotate mode (slower resistance), Wait (risk up to 18% loss), each with the projected pressure bar.
- **Resistance meter** with mode history and a sentence ("Third same-mode pass - resistance is now high; expect reduced efficacy").
- **Post-spray card**: "Applied outside the infection window - little effect" or "Window met - pressure 48 → 21", plus the ledger line.
- **Harvest attribution**: "Gray leaf spot cost this lot X bu - estimated" beside the settled grade.
- **Alert**: "Wet canopy - disease risk rising" with Scout and Treat buttons; **empty state** "No corn disease pressure recorded yet".
- Primary flow: humid weather banner → field chip → drawer → read wetness and window → compare → spray with PHI/window shown → honest outcome → harvest attribution → sale.

## Data and server needs

- Extend the `FieldPestView` projection with wetness hours, canopy density, window state (`open`/`closing`/`closed`, days remaining), PHI days, resistance and mode history.
- `TurnContext.weather.days` already carries humidity, precipitation and temperature; add a derived `wetnessHours` per day or compute it in the frontend from a documented rule.
- Protocol additions: `DiseaseRiskView`, `SprayWindowView`, `ResistanceView`, `LossAttributionView`; `PreviewResult` needs structured sections rather than primitive-only `details` (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/disease`, reusing the `get_disease_risk` view; previews through `POST /api/sessions/:id/preview`.
- Redactions: Records skips `market`, `climate` and `evidence` (`records.ts:15-29`), so disease history must be projected from field state; `redactSeeds` (`observation.ts:22-36`) does not affect disease fields but is the reason seed-adjacent data cannot be used as a shortcut.

## Accessibility

- Keyboard path through the weather strip, gauge and confirm; focus returns to the field card.
- Wetness bars carry text values; status is icon + word + colour; the seven-day table has a screen-reader table view.
- Units are hours, $, acres, bu and days; the pressure animation is optional under reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see why the weather raises risk and decide without opening the raw payload.
- [ ] The preview shows $30/acre, the window, PHI and resistance.
- [ ] A spray outside the window has an honest, visible outcome.
- [ ] The advisory band is never shown as money.
- [ ] Infection reaches lot grade/yield and every sale outlet.
- [ ] Resistance is visible before the next same-mode spray.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit shows wetness, pressure and the decision.

## Core dependencies (out of scope)

- Infection-pressure math, wetness thresholds, canopy and inoculum terms.
- The 480-degree-day band (advisory-only today) and the threshold formula.
- Resistance constants and settlement/harvest wiring.
- Outlet pricing of the settled grade.
