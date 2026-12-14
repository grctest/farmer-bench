# Reading the rainfall regime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/02-rainfall-regime-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already publishes the wet/dry state, a three-day band outlook, the per-field season total and its gap to the Ames anchor, plus seven days of weather and work-window verdicts, but Guided Farm shows only today's high/low/rain, so the regime, the forecast list and the anchor comparison are invisible where the player plans.

## What the prompt asks for

- A Rain book on the Weather strip: wet/dry run chip, run length, rain this week, season-to-date rain and the gap to the regional normal, each tagged settled or estimate.
- A 7-day forecast list where every row shows uncertainty - a band when published, an explicit "uncertainty not published" state when not - never a bare number.
- A spell timeline (wet and dry runs, current run highlighted, longest run marked) and a month-by-month realized-versus-normal comparison.
- A field rain block: last significant rain, 7-day total, soil moisture band and trafficability with a one-line reason.
- Rain visibly changing work: wet days close fields and pause orders, dry runs reopen them, and the plan queue says what it is waiting on.
- A season recap regime panel, and a settlement that reflects realized rain rather than the forecast.
- Teaching that a wet spell is not a wet season and that a normal year is a distribution.
- Manual forms with field pickers and millimetres; AI cockpit calls with the regime each returned and rejected calls with code and reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wet/dry run chip and regime state | no | partial | no | Today's weather carries `forecastBand` with wet/dry/transition, `wetStreakDays`, `dryStreakDays`, `pWetTomorrow` and `regime` (`observe-views.ts:1885-1898`); the HUD renders only high/low/rain (`farm-summary.tsx:83-89`) |
| Season-to-date rain vs anchor | partial | no | no | Per field `seasonPrecipMm` and `seasonAnchorGapMm` are projected (`observe-views.ts:3036-3044`) via `amesPrecipitationAnchorGapForSeason` (`calibrated-weather.ts:54`); no component reads either key |
| Forecast list with uncertainty | no | partial | no | `weather.days` has seven rows of point values (`observation.ts:1118-1139`, `protocol.ts:1152-1161`); the only 7-day grid is the Play-mode `WeatherCard` (`components/play/weather-card.tsx:117-135`), which labels nothing as an estimate; the 3-day `forecastOutlook` bands (`observe-views.ts:1860-1884`) are not rendered anywhere |
| Work-window sequencing | partial | partial | no | Today's `workWindow` spray/harvest/outdoor verdicts and per-field trafficability map exist (`observe-views.ts:1836-1845,1901-1917`); HUD ignores them; harvest refuses untrafficable ground by default (`field-work.ts:650`) |
| Plan queue waiting reason | no | no | no | `PlanTray` lists chores, calls and rounds only (`plan-tray.tsx:38-91`); machine statuses include `paused_weather` (`machine-dossier.ts:516-517`) but are not linked to plan entries |
| Field rain block | partial | partial | no | Rain 24h/48h chips (`crop-plan.ts:76-88`), soil-water chip (`crop-plan.ts:133-147`) and Field-desk agronomy hints (`field-desk.tsx:184-195`) exist; no 7-day total, no last-significant-rain, and trafficability is a chip not a reason line with a named block |
| Season recap regime panel | no | no | no | `buildSeasonRecap` has summary, money, score, decisions (`season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No rain surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The Weather strip is one line.** `Weather {high}°/{low}° · rain {mm}` (`farm-summary.tsx:83-89`) is the whole weather UX in Guided Farm, while the payload already holds the run band, the regime, the anchor gap and seven forecast days.
- **Forecast honesty is unaddressed.** `weather.days` comes straight from the seeded generator in the Elysia app (`observation.ts:1118-1139`) with no band and no estimate tag; the play grid prints `precipMm.toFixed(1)` (`weather-card.tsx:132-134`), which reads as a promise.
- **No anchor comparison anywhere.** The per-field anchor gap is projected but never rendered; the term "anchor" never appears in the UI.
- **No run or spell view.** There is no wet/dry timeline, no longest-run marker and no history of past runs in `TurnContext`.
- **The plan queue cannot say "waiting on a dry window".** Plan entries are local chores, and nothing joins them to the work-order status that is actually blocked.
- **The recap reconnects nothing.** It reports money and score, not the rain that produced them.

## Proposed UX

- **Weather strip in the HUD** (shared by the six environmental prompts): today's glyph, high/low, rain, and a run chip `Wet run · day 4` or `Dry run · day 11` from `forecastBand`; a chevron expands a 7-row list where each row is icon, high/low, mm and an `est.` tag, and a footer line states `Uncertainty not published for days 4-7 - treat as estimate`.
- **Rain book card** in the Crop desk, three compact tabs: `Now` (run chip, rain this week, season-to-date, gap to regional normal with a `vs regional normal` label), `Season` (month bars realized vs normal once the projection exists), `Forecast` (the same 7 rows plus the work-window verdicts). One card, not one panel per number.
- **Anchor line** worded as `Season 214 mm · Regional normal 268 mm · 54 mm behind - estimate against a regional average, not a forecast`. When the gap cannot be computed, say so and keep the realized total.
- **Field rain block** in the Field desk detail: `Last rain 14 mm on day 108 · 7-day 22 mm · Soil water 61 mm (band moist) · Not trafficable: saturated after 38 mm` with the reason taken from the engine's `trafficabilityReason`.
- **Plan queue chip**: each entry whose work order is blocked shows `Waiting on dry window` or `Paused by weather`, with the next estimated dry day only when the outlook has one.
- **Wet run event line** in the journal when a run crosses five days or breaks: `Wet run ended after 6 days (41 mm). Spraying on North 40 can resume.`
- **Recap regime panel**: realized season rain, anchor gap, wet/dry day counts and a one-line outcome - `You finished 54 mm behind normal; the dry spell in July carried the harvest`.

## Data and server needs

- A bounded `desks.weather` projection: run state and length, season-to-date mm, anchor gap, and the month normals needed for the realized-versus-normal bars. The values exist in the observation and in `MONTHLY_NORMALS`; only the projection is missing.
- Add uncertainty to `WeatherDayView` (`protocol.ts:1152-1161`) or keep the explicit `est.` tag. The detailed 80% bands are a premium feature of `get_weather_forecast` (`observe.ts:496-560`); the free coarse band is the honest default.
- Project the wet/dry history for the spell timeline (or defer the timeline until it exists); `TurnContext` currently carries no past weather.
- Add `waitingOn` to plan entries by joining the chore's submitted work order to its status and block code; the machine status vocabulary already has `paused_weather` (`machine-dossier.ts:516-517`).
- Keep `redactSeeds` unchanged (`observation.ts:69`); the weather is seed-derived but the seed itself stays redacted.

## Accessibility

- Keyboard path: Weather strip -> expand -> day row -> Rain book tabs -> field card -> plan queue, with focus restored on collapse.
- Wet and dry use a letter chip plus shape (`W` / `D`), never colour alone; the anchor line is dashed as well as a different colour.
- All rain in `mm` with tabular figures; estimates get a dotted underline and the word `est.`.
- Reduced motion: the strip expands instantly and the spell bars (when they exist) render statically with the current run outlined.
- Plain copy: `normal` is explained as "the long-run average for this region" and `anchor` is always called "regional normal" in the UI.

## Player mental model and learnability

- **Prerequisites:** rain wets soil and stops some fieldwork; a forecast can be wrong.
- **Likely misconception:** a wet week means a wet season, or the season gap predicts the rest of the year. The Rain book puts the gap beside the normal and labels it an estimate.
- **First success:** spotting a dry run and finishing one field order inside it before the next wet day.
- **Teaching order:** today's rain -> run chip -> forecast with uncertainty -> season vs anchor -> trafficability consequence -> recap.
- **Safe practice:** Practice mode; weather-paused orders resume without penalty, and a replayed season shows the student's window choices against the actual spell sequence.

## Usability risks

- **A forecast row is read as a promise** - prevention: every row carries `est.` and either a band or an "uncertainty not published" chip; recovery: yesterday's estimate sits beside today's realized value.
- **The anchor gap is read as a forecast** - prevention: the label says `vs regional normal` and never predicts; recovery: the recap explains what the gap did and did not predict.
- **A wet run is blamed for a loss it did not cause** - prevention: the journal names field, rain total and blocked operation; recovery: field history lists each event with its mm.
- **Trust risk:** a bare precipitation number implies precision the generator does not have - prevention: no point value without an estimate tag; unavailable uncertainty is stated in words.

## Emotional experience and pacing

- **Before:** curiosity - the sky is doing something and the player wants to name it.
- **During:** a quiet working rhythm while the dry window is open, tightening as the forecast shortens.
- **After:** the satisfaction of a window well used, or the honest weight of a wet run - both attributed to named days.
- **Peak and ending:** the peak is the wet run breaking and the queue waking; the ending is the recap's anchor line. Remove the feeling of being tricked: no surprise rain without a prior estimate.

## Juice and feedback moments

- **Wet run breaks** (level 2): the run chip flips to dry and the plan queue gets one soft pulse; reduced motion: static chip and badge; sound: one distant drip, opt-in.
- **Anchor line updates** (level 1): the gap number steps to its value; reduced motion: final number; sound: none.
- **Recap regime panel** (level 3, season milestone): the month bars draw and the anchor line settles; reduced motion: full panel at once; sound: a light rain bed that fades, opt-in.

## Open questions

- Is a run-length chip the clearest unit for students, or do they think in "days since rain"?
- How much anchor history belongs in the Rain book before it becomes a climatology lesson nobody asked for?
- Should a weather-paused order resume automatically on the first dry day or wait for a confirmation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Rain book shows the wet/dry run, season-to-date rain and the anchor gap with an estimate label.
- [ ] Every forecast row shows uncertainty, or an explicit unavailable state when none is published.
- [ ] A wet run visibly pauses fieldwork and a dry run visibly reopens it, with the reason shown.
- [ ] The recap reconciles the outcome against realized rain, not only the forecast.
- [ ] When a regime, band or confidence value is not published, the UI says so instead of estimating it.

## Core dependencies (out of scope)

- The calibrated precipitation generator - Ames anchor, wet/dry Markov chain, Gamma rain bands and whiplash suppression - is engine authority; the UI only reads its output.
- Forecast confidence publication for every horizon and a season-scale regime read are engine concerns; until they exist the UI shows honest unavailable states.
- Yield and marketing settlement from realized weather remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The Weather strip is one line.** `Weather {high}°/{low}° · rain {mm}` (`farm-summary.tsx:83-89`) is the whole weather UX in Guided Farm, while the payload already holds the run band, the regime, the anchor gap and seven forecast days. - likely addressed - verify (matches delivered: weather strip)
  - **Forecast honesty is unaddressed.** `weather.days` comes straight from the seeded generator in the Elysia app (`observation.ts:1118-1139`) with no band and no estimate tag; the play grid prints `precipMm.toFixed(1)` (`weather-card.tsx:132-134`), which reads as a promise.
  - **No anchor comparison anywhere.** The per-field anchor gap is projected but never rendered; the term "anchor" never appears in the UI.
  - **No run or spell view.** There is no wet/dry timeline, no longest-run marker and no history of past runs in `TurnContext`.
  - **The plan queue cannot say "waiting on a dry window".** Plan entries are local chores, and nothing joins them to the work-order status that is actually blocked.
  - **The recap reconnects nothing.** It reports money and score, not the rain that produced them.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: `WeatherStrip` now renders the 7-day outlook in Guided Farm (`farm-summary.tsx:282`, `weather-strip.tsx`), which addresses the 'one line' gap for the forecast list; the regime and anchor comparison were not verified.
