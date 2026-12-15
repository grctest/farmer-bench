# Reading the rainfall regime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/02-rainfall-regime-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Weather strip now renders the regime chip, the wet/dry run with its day count and p(wet tomorrow), the work-window verdicts and a 7-day grid that labels every row estimate or settled and says when uncertainty is not published, and the Field environment board shows season rain against the regional normal per field; but the strip is buried inside Run details, there is no Rain book, spell timeline or month-by-month anchor comparison, no 7-day field rain block, the plan queue is not joined to weather-paused orders, and the recap reduces the regime to four rows that pair the wettest field's total with one field's gap.

## What the prompt asks for

- A Rain book on the Weather strip: wet/dry run chip, run length, rain this week, season-to-date rain and the gap to the regional normal, each tagged settled or estimate.
- A 7-day forecast list where every row shows uncertainty - a band when published, an explicit "uncertainty not published" state when not - never a bare number.
- A spell timeline of wet and dry runs with the current run highlighted and the longest marked, plus a month-by-month realized-versus-normal comparison.
- A field rain block: last significant rain, 7-day total, soil moisture band and trafficability with a one-line reason.
- Rain visibly changing work: wet days close fields and pause orders, dry runs reopen them, and the plan queue says what it waits on.
- A season recap regime panel, and settlement that reflects realized rain rather than the forecast.
- Teaching that a wet spell is not a wet season and that a normal year is a distribution.
- Manual forms with field pickers and millimetres; AI cockpit calls with the regime each returned and rejected calls with code and reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wet/dry run chip and regime state | partial | partial | no | The chip row renders regime, run band, run day and p(wet tomorrow) (`src/_astro/src/components/game/weather-strip.tsx:96-114`) from the engine projection (`src/farmbench/engine/observe-views.ts:2357-2371`), but the whole strip lives inside the Run details popover (`components/game/farm-summary.tsx:271-275,366-368`) |
| Season-to-date rain vs anchor | partial | no | no | Per-field text with an estimate disclaimer (`components/game/field-desk.tsx:1269-1283`; `observe-views.ts:3655-3663`); the HUD strip does not show it, and the anchor normal value is never printed |
| Forecast list with uncertainty | partial | partial | no | `WeatherDayView` carries `band` and `basis` (`src/_elysia/app/src/protocol.ts:3177-3204`; `sessions/observation.ts:4745-4813`); the strip labels est./settled and writes "band n/p" (`weather-strip.tsx:37-64,161-178`); Manual's grid prints point values only (`components/play/weather-card.tsx:117-135`) |
| Work-window sequencing | partial | partial | no | Spray/harvest/outdoor chips with cause words (`weather-strip.tsx:22-35,143-159`) from `observe-views.ts:2306-2316`; the strip itself says no future-day verdict is published |
| Plan-queue waiting reason | no | partial | no | `PlanTray` lists chores, calls and rounds only (`components/game/plan-tray.tsx:40-41`); the Work Orders desk shows `pausedReason` and a paused/overdue block with an auto-cancel countdown (`components/game/work-orders-desk.tsx:137-139,384-437`; `protocol.ts:4081-4082`) |
| Field rain block | partial | partial | no | 24h/48h chips (`src/_astro/src/game/crop-plan.ts:76-88`), soil-water chip (`crop-plan.ts:133-147`) and season rain (`field-desk.tsx:1269-1283`); no last significant rain, no 7-day total |
| Spell timeline and month comparison | no | no | no | No past-weather history reaches the client; `TurnContext` carries only today plus the outlook (`protocol.ts:4144-4207`); `MONTHLY_NORMALS` exists only in the engine (`src/farmbench/engine/weather.ts:196`) |
| Season recap regime panel | partial | no | no | Four rows: season rain, gap to regional normal, regime at close, heat dome (`src/_astro/src/game/season-recap.ts:350-415`), rendered under "Weather and environment" (`components/game/season-recap.tsx:119-124`) |
| Empty state | no | n/a | n/a | No rain surface owns one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The weather story is one layer down.** Guided Farm's HUD shows only season word, high/low and rain (`farm-summary.tsx:236-245`); the regime, run, work windows and outlook live in Run details, which a student has no reason to open.
- **There is no Rain book.** The prompt's three tabs, the week figure, the run history and the anchor comparison have no home; the only 7-day view in Guided Farm is the strip's grid.
- **The anchor is a sentence, not a comparison.** The field board prints `mm ahead/behind the regional normal` without the normal itself, the month breakdown, or a bar pair, so the student cannot see what "normal" is.
- **Two season-rain numbers use different bases.** Today's farm gap replays the seed (`observe-views.ts:2221-2233,2286-2298`), while the field board and recap read realized per-field accumulators (`observe-views.ts:3655-3663`); they can disagree silently.
- **The recap mixes fields.** Season rain is `Math.max(...rain)` while the gap is `gaps[0]` (`season-recap.ts:356-390`), so the two rows can describe different fields.
- **The queue cannot say "waiting on a dry window".** The paused reason exists on work orders but is not shown against the plan entries the player staged.
- **The forecast band is thin.** Only three days carry engine bands, and `DayCell` prints the band for minimum temperature only even when a precipitation band exists (`weather-strip.tsx:50-54`).
- **Forecast skill is in another room.** Resolved forecasts and their mean error are grouped in the Info desk's Skill and value tab (`src/_astro/src/game/sensor-plan.ts:539-587`; `components/game/info-desk.tsx:1174,1227`), not beside the forecast they describe.

## Proposed UX

- **Promote a compact weather row into the HUD** (replace the single line, keep Run details for the rest): today's glyph, high/low, rain, a run chip `Wet run · day 4` or `Dry run · day 11`, `Season 214 mm · 54 mm behind regional normal`, and a chevron that expands.
- **Rain book card on the Crop desk** with three tabs, one card rather than one panel per number: `Now` (run chip, rain this week, season-to-date, gap to regional normal), `Season` (month bar pairs realized vs normal with the cumulative gap as a dashed line), `Forecast` (the seven rows plus the work-window verdicts).
- **Spell timeline** in the Season tab: horizontal bars for wet and dry runs, the current run outlined, the longest run of the season marked, and a hover/focus row `4 days · 41 mm · closed 2 fields`.
- **Anchor wording** everywhere: `Season 214 mm · Regional normal 268 mm · 54 mm behind - estimate against a regional average, not a forecast`. When the gap cannot be computed, say so and keep the realized total.
- **Field rain block** in the Field desk: `Last rain 14 mm on day 108 · 7-day 22 mm · Soil water 61 mm (band moist) · Not trafficable: saturated after 38 mm`.
- **Plan queue chip:** each staged entry whose order is weather-blocked reads `Waiting on dry window - next est. day 6` or `Paused by weather`, and stays listed instead of dropping out.
- **Wet-run journal line** when a run crosses five days or breaks: `Wet run ended after 6 days (41 mm). Spraying on North 40 can resume.`
- **Recap regime panel:** realized season rain, the anchor with its normal, wet and dry day counts, and one plain outcome line - `You finished 54 mm behind normal; the July dry spell carried the harvest`.
- **Empty state:** `No rain recorded yet this season. The Rain book fills as days pass.` with a link to the forecast tab.
- **Primary flow:** glance at the HUD run chip -> expand -> read the forecast with its bands -> open the Rain book -> compare the season with the regional normal -> queue a field operation inside the dry window -> watch the queue chip and the journal when the rain returns.

## Data and server needs

- A bounded `desks.weather` projection carrying run state and length, season-to-date mm, anchor gap with the normal, `pWetTomorrow` and the month normals (`MONTHLY_NORMALS`, `weather.ts:196`); the values exist, the projection is the work.
- A past-run history (wet/dry runs with days and mm) for the timeline, or defer the timeline until it exists; `TurnContext` carries no past weather today (`protocol.ts:4144-4207`).
- `WeatherDayView` already has `band` and `basis` (`protocol.ts:3177-3204`); add `isWetDay` and render the precipitation band, not only the minimum-temperature band.
- Join plan entries to their submitted work order's `pausedReason` and block code (`protocol.ts:4081-4082`).
- Pick one season-rain basis and state it: realized field accumulators or the farm-level seeded replay, never both under the same label.
- Fix the recap aggregation so rain and gap come from the same field set, or show the farm figure once with its basis (`season-recap.ts:356-390`).
- Keep `redactSeeds` unchanged; the weather is seed-derived but the seed stays redacted.

## Accessibility

- Keyboard path: HUD weather row -> expand -> day row -> Rain book tabs -> field block -> plan queue, with focus restored on collapse.
- Wet and dry use a letter chip plus shape (`W` / `D`), never colour alone; the anchor line is dashed as well as differently coloured.
- All rain in `mm` with tabular figures; estimates get a dotted underline and the word `est.`.
- The spell timeline has a text list equivalent and an `aria-label` per bar (`Wet run, 4 days, 41 mm`).
- Reduced motion: the strip expands instantly and the timeline renders statically with the current run outlined.
- Plain copy: `normal` is explained as "the long-run average for this region", and `anchor` is always called "regional normal" in the UI.

## Player mental model and learnability

- **Prerequisites:** rain wets soil and stops some field work; a forecast can be wrong.
- **Likely misconception:** a wet week means a wet season, or the season gap predicts the rest of the year. The Rain book puts the gap beside the normal and labels it an estimate.
- **First success:** spotting a dry run and finishing one field order inside it before the next wet day.
- **Teaching order:** today's rain -> run chip -> forecast with uncertainty -> season vs anchor -> trafficability consequence -> recap.
- **Safe practice:** Practice mode; weather-paused orders resume without penalty, and replaying a past season compares the student's window choices with the actual spell sequence.

## Usability risks

- **A forecast row is read as a promise** - prevention: every row carries `est.` and either a band or an "uncertainty not published" chip; recovery: yesterday's estimate sits beside today's realized value.
- **The anchor gap is read as a forecast** - prevention: the label says `compared with regional normal` and never predicts; recovery: the recap explains what the gap did and did not predict.
- **A wet run is blamed for a loss it did not cause** - prevention: the journal names field, rain total and blocked operation; recovery: field history lists each event with its mm.
- **A missing forecast value is read as zero rain** - prevention: the row shows "uncertainty not published" and no millimetres, never a 0; recovery: the next day's realized outcome appears beside it.
- **A blocked order looks silently cancelled** - prevention: it stays listed with its waiting reason; recovery: the queue offers hold or split.
- **Trust risk:** a bare precipitation number implies precision the generator does not have - prevention: no point value without an estimate tag, and unavailable uncertainty stated in words.

## Emotional experience and pacing

- **Before:** curiosity - the sky is doing something and the player wants to name it.
- **During:** a quiet working rhythm while the dry window is open, tightening as the forecast shortens.
- **After:** the satisfaction of a window well used, or the honest weight of a wet run - both attributed to named days.
- **Peak and ending:** the peak is the wet run breaking and the queue waking; the ending is the recap's anchor line. Remove the feeling of being tricked: no surprise rain without a prior estimate.

## Juice and feedback moments

- **Wet run breaks** (level 2): the run chip flips to dry and the plan queue gets one soft pulse; reduced motion: static chip and badge; sound: one distant drip, opt-in.
- **Anchor line updates** (level 1): the gap number steps to its value with the estimate tag held; reduced motion: final number; sound: none.
- **Recap regime panel** (level 3, season milestone): the month bars draw and the anchor line settles; reduced motion: the full panel at once; sound: a light rain bed that fades, opt-in.

## Open questions

- Is a run-length chip the clearest regime unit for students, or do they think in "days since rain"?
- How much anchor history belongs in the Rain book before it becomes a climatology lesson nobody asked for?
- Should a weather-paused order resume automatically on the first dry day or wait for confirmation?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Rain book shows the wet/dry run, season-to-date rain and the anchor gap with an estimate label.
- [ ] Every forecast row shows uncertainty, or an explicit unavailable state when none is published.
- [ ] A wet run visibly pauses fieldwork and a dry run visibly reopens it, with the reason shown.
- [ ] The recap reconciles the outcome against realized rain, not only the forecast.
- [ ] When a regime, band or confidence value is not published, the UI says so instead of estimating it.
- [ ] No raw tool name, JSON or field id appears in the Rain book or plan queue; fields are listed by name.
- [ ] Every rain figure carries `mm` and an estimate or settled tag, and the anchor gap always says "compared with regional normal".
- [ ] A queued order shows the window it claimed and the outlook it used before Confirm, and the receipt keeps the waiting state after.
- [ ] A test names the behaviour: a forecast row without a published band shows the unavailable chip, and no row ever renders a bare number.

## Core dependencies (out of scope)

- The calibrated precipitation generator - Ames anchor, wet/dry Markov chain, Gamma rain bands and whiplash suppression - is engine authority (`calibrated-weather.ts:18-26,53-67`); the UI only reads its output.
- Forecast confidence publication for every horizon and a season-scale regime read are engine concerns; until they exist the UI shows honest unavailable states.
- Yield and marketing settlement from realized weather remain engine authority.
