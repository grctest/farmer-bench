# Farm weather station - gameplay UX prompt

> Adapted from `prompts/plan-prompt/sensor-02-farm-weather-station.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"A station on the barn roof makes the sky readable." The player buys a farm-wide weather station and feels the forecast get sharper: the work-window flags for spraying, baling and irrigating stop flip-flopping, and the player can check how good the forecast has actually been.

## Goals

- Let the player buy and install one farm-wide station - no field picker, because it covers the whole farm - with price, accuracy, install hours and lifetime visible.
- Tighten the published weather and forecast error band from the station's accuracy, and label every affected read as station-backed.
- Change at least one real decision: work-window flags, forecast-skill review, scouting timing or irrigation timing - not just a prettier prompt.
- Post the purchase expense once, persist the station through the year boundary, count its residual value in NAV once, and show the enabling tool when it is absent.
- Refuse duplicate installs kindly and explain that one station covers the farm.

## Where it appears

- **Guided Farm:** a Weather card in the header/plan queue with a "station-backed" chip and the forecast confidence; work-window chips for spray / bale / irrigate; a "Buy a weather station" suggestion when forecasts are default-quality.
- **Manual:** Shop → Sensors & Information; My sensors; Weather panel (forecast, confidence, skill audit); field work forms that read work-window flags.
- **AI cockpit:** the trace shows the model reading the forecast, noting the confidence band, and choosing a work window - or deferring because of a flag.

## Core loop

1. **Notice** - the Weather card shows "Forecast confidence: default" with the error band, and the Shop suggests a station.
2. **Buy** - the station card shows price, accuracy, install hours, lifetime and "farm-wide - no field needed". Purchase posts once.
3. **Install** - one click; the station appears in My sensors, farm-wide.
4. **Read** - the forecast panel shows the tightened band and a station-backed chip; the work-window flags update.
5. **Decide** - the player plans spraying, baling or irrigation using the flags, and can open the forecast-skill audit to see past forecast error.
6. **Keep it** - the station persists, ages and stays in NAV; duplicated purchases are refused.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse station | Shop → Sensors & Information | None | Price, accuracy, focuses, lifetime |
| Buy station | Card | Confirmation | Cash posted once |
| Install station | My sensors | None | Farm-wide station active; no field binding |
| Read forecast | Weather panel | None | Forecast with tightened error band |
| Check work windows | Weather card | Crop/operation | Spray / bale / irrigate flags with reasons |
| Review forecast skill | Weather panel → Skill | None | Past forecast vs actual summary |
| View NAV | Holdings | None | Station residual counted once |
| Read work-window detail | Work-window card | Operation picker (spray / bale / irrigate) with each flag's reason and next good window | Flag updates from the station-backed band |

## Screens and panels

- **Shop card:** name, price, accuracy ("weather and forecast reads error ×0.Y"), focus chips ("weather", "forecast"), install hours, lifetime, "covers the whole farm".
- **Weather panel:** today and next days, temperature, rain chance and amount, wind, with an error band per value and a station-backed badge.
- **Work-window card:** each operation with a flag (good / marginal / blocked), the reason ("wind too high for spraying"), and the next good window.
- **Forecast-skill audit:** a simple table - forecast vs actual for past days, with bias and error summaries and an honest "small sample" note.
- **My sensors row:** station with install date, lifetime, status, and no field column.
- **Empty state:** "No weather station. Forecasts use the default band; a station costs $X and sharpens them."

## Feedback and consequences

- **Before buying:** price, accuracy improvement, install hours, and the NAV note.
- **After buying:** receipt, station chip on the weather panel, and the band visibly narrower.
- **Warnings:** duplicate station, insufficient cash, station expired, forecast beyond the known horizon.
- **Honesty:** the station improves the band; it does not reveal the hidden weather draw. The UI never shows a suspiciously exact number.
- **Deal visible before commitment:** the shop card shows price, the accuracy multiplier, install hours and cash after before the purchase; the work-window card shows the flag, its reason and the next good window before the player plans the operation.
- **In-dialog receipt:** the purchase keeps its receipt on the shop card with the NAV line, and the weather panel shows the station-backed chip and the narrower band in place rather than a toast.

## Progression and unlocks

- Appears early, when weather first gates field work.
- First task: buy and install the station, then notice one work-window decision change.
- Later layers: combining with rain gauges and probes, reading the skill audit, and planning multi-day operations.
- Teaching beat: "a forecast is a range, and better instruments narrow it".

## Failure and recovery

- **Duplicate station:** "You already have a farm weather station (installed day X). One covers the whole farm." with a link; no cash taken.
- **Insufficient cash:** the price and current cash are shown.
- **Expired station:** forecasts revert to the default band with a "replace" CTA.
- **No forecast available:** explain the horizon and offer the best available outlook.
- Every failure leaves cash and sensor state untouched.

## Workers and automation

- Installation consumes owner hours shown in the crew panel.
- Weather flags feed automation controllers (irrigation, ventilation) and the plan queue; the automation cards show which decisions read the station.
- In the AI cockpit, the model's weather read and the work window it chose are shown together.

## Accessibility and comfort

- Forecast values are numbers with units and bands, not colour-only.
- Work-window flags use text plus icon plus colour.
- The skill audit table has a caption and text summary.
- Dialogs trap focus; purchase receipts are announced.
- Reduced motion disables weather icon animation.
- **Keyboard and width:** the shop card, the work-window chips and the skill table are reachable by Tab in order; Escape closes the purchase dialog and returns focus to the card; at 360 px the forecast rows and skill table stack without horizontal overflow and every target is 44 px.
- **Axe and names:** the weather panel is axe-clean for serious/critical violations, and each work-window chip's name matches its visible text plus reason ("Spraying blocked - wind 24 km/h").

## Player mental model and learnability

- **Prerequisites:** the student knows weather gates spraying, baling and irrigation.
- **Likely misconception:** the station reveals exact weather. It only narrows the band, so the honesty note and the confidence word must stay beside every value.
- **First success:** install the station and watch one work-window flag change with a station-backed chip.
- **Teaching order:** the forecast band, the station, the work-window flags, then the forecast-skill audit.
- **Safe practice:** there is no field binding and the purchase preview shows the NAV note before the one-click install.

## Usability risks

- **Trying to install per field** - prevention: "farm-wide - no field needed" on the card; recovery: there is no field picker at all, install is one click.
- **Buying a second station** - prevention: My sensors shows the existing one; recovery: the duplicate message with a link and no cash taken.
- **Mistaking the band for certainty** - prevention: band plus confidence word; recovery: the skill audit shows past forecast error.
- **Ignoring the skill audit** - prevention: a link from the weather panel; recovery: a summary with an honest small-sample note.
- **A missing forecast value read as zero rain** - prevention: "not published" for a value outside the horizon, never 0 mm; recovery: the best available outlook.
- **The station-backed band mistaken for certainty** - prevention: the confidence word stays beside the number; recovery: the skill audit shows the past error.

## Emotional experience and pacing

- **Before:** mild curiosity about sharper forecasts.
- **During:** satisfaction as the band narrows and the flags stabilize.
- **After:** confidence in the day's work-window choices.
- **Peak and ending:** the first changed work-window decision is the peak; the season's skill audit is the ending. Remove flip-flopping decision fatigue.

## Juice and feedback moments

- **Station installed** (level 2): the weather panel band narrows and the station-backed chip appears; reduced motion: instant; sound: none.
- **Work-window flag changes** (level 1): the flag flips with its reason line; reduced motion: same; sound: none.
- **Forecast confirmed by rain** (level 3): the panel matches forecast against actual; reduced motion: final comparison; sound: rain, opt-in.

## Open questions

- Does one station per farm feel like a real decision, or too automatic?
- What makes a student open the skill audit without being told?
- Is the default band wide enough to make the purchase feel worth it?

## Acceptance criteria

- [ ] A student can buy and install a farm-wide station without picking a field, and without reading JSON or a tool name.
- [ ] The tightened error band and station-backed label appear on affected reads.
- [ ] At least one real decision (work window, timing or audit) visibly changes.
- [ ] A duplicate purchase is refused without taking cash.
- [ ] The station persists through the year boundary and is counted once in NAV.
- [ ] The forecast never exposes hidden weather truth.
- [ ] No raw tool name, JSON or station id appears on the shop or weather surface; the device is named "Farm weather station".
- [ ] The station is farm-wide with no field picker, and a duplicate purchase is refused without cash taken.
- [ ] Every forecast value carries a unit and a band; a missing value is "not published", not zero.
- [ ] The work-window flag shows its reason and the next good window before an operation is planned.
- [ ] A test names the honesty behaviour: the station narrows the published band and never exposes the hidden weather draw.

## Core dependencies (out of scope)

- Hidden weather, forecast generation, noise draws and accuracy multipliers are engine-owned. The UI displays the published band and flags.
- Sensor catalog rows are content; the UI reads them.
- The exact effect of the station on each downstream decision is a core rule; the UI shows which decisions cite it.
