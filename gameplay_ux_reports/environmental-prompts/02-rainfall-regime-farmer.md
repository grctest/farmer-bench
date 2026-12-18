# Reading the rainfall regime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/02-rainfall-regime-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Guided Farm can name the regime: the Weather strip renders a wet/dry run chip with its day count and p(wet tomorrow), today's spray/harvest/outdoor verdicts with cause words, and a 7-day grid that tags every row `est.` or `settled` (`src/_astro/src/components/game/weather-strip.tsx:106-184`), and the Field environment board prints per-field season rain against the regional normal with an estimate disclaimer (`src/_astro/src/components/game/field-desk.tsx:1271-1283`). The main gaps are structural: the strip is three layers down inside Run details (`src/_astro/src/components/game/farm-summary.tsx:269,365`), there is no Rain book, spell timeline, month-by-month anchor comparison, run history or empty state, the regional-normal value is never printed, `seasonAnchorGapMm` is projected into the very object the strip reads and then ignored (`src/farmbench/engine/observe-views.ts:2306`), the precipitation band the protocol carries is not rendered (`src/_astro/src/components/game/weather-strip.tsx:54-58`; `src/_elysia/app/src/protocol.ts:3702-3705`), and rain never gates a work window or the plan queue (`src/farmbench/engine/work-windows.ts:189-255`).

## What the prompt asks for

- A Rain book on the Weather strip: wet/dry run chip, run length, rain this week, season-to-date rain and the gap to the Ames regional anchor, each with mm and a settled or estimate tag.
- A 7-day forecast list where every row shows a band when published, an explicit "uncertainty not published" state when not, and never a bare number that reads as certain.
- A spell timeline of wet and dry runs with the current run highlighted and the longest marked, plus a month-by-month realized-vs-normal bar pair with the cumulative gap as a line.
- A field rain block: last significant rain, 7-day total, soil-moisture band, and trafficability with a one-line reason.
- Rain visibly changing work: wet days close fields and pause orders, dry runs reopen them, and the plan queue says what it is waiting on and offers hold or split.
- A season recap regime panel that reconnects the season's outcome to the realized rain, not only the forecast.
- Teaching that a wet spell is not a wet season and that a normal year is a distribution, not a promise.
- Manual climate and field-status forms with mm figures and a field picker, and an AI trace showing the regime each weather call returned plus rejected calls with code and reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wet/dry run chip with run length | partial | partial | no | Chip renders `wet run · day N` / `dry run · day N` and `p(wet tomorrow)` (`src/_astro/src/components/game/weather-strip.tsx:106-122`) from `forecastBand` (`src/farmbench/engine/observe-views.ts:2373-2383`), but only inside Run details (`src/_astro/src/components/game/farm-summary.tsx:269,365`). Manual's Weather card shows only the bare `band` word (`src/_astro/src/components/play/weather-card.tsx:110-114`). The trace lists calls, not their returned regime (`src/_astro/src/components/game/decision-trace-panel.tsx:325-350`). |
| Season-to-date rain vs regional normal | partial | no | no | Per-field sentence only, with gap and estimate disclaimer (`src/_astro/src/components/game/field-desk.tsx:1271-1283`); no normal value, no month split. `seasonAnchorGapMm` is in the strip's own payload and unread (`src/farmbench/engine/observe-views.ts:2306`). No tool returns the gap (`rg seasonAnchorGapMm src/farmbench/tools` = none). |
| Forecast rows with uncertainty or an explicit unavailable state | partial | partial | no | `WeatherDayView.band.precipMm` exists (`src/_elysia/app/src/protocol.ts:3702-3705`), but `DayCell` prints only `band.tMinC` and the bare `band n/p` (`src/_astro/src/components/game/weather-strip.tsx:54-58`). Manual's card has no estimate labels at all (`src/_astro/src/components/play/weather-card.tsx:117-135`), and the tool receipt is filtered to settlement keys (`src/_astro/src/game/settlement-preview.ts:42-43`). |
| Spell timeline and month comparison | no | no | no | No past weather reaches the client: `TurnContext.weather` is today plus seven days (`src/_elysia/app/src/protocol.ts:3685-3712,4723-4727`). `MONTHLY_NORMALS` is engine-only (`src/farmbench/engine/weather.ts:240-255`). |
| Work-window sequencing | partial | partial | no | Today-only spray/harvest/outdoor chips with cause words (`src/_astro/src/components/game/weather-strip.tsx:154-170`) from `assessWorkWindow`, which gates on smoke, lightning and trafficability, never rain or the forecast (`src/farmbench/engine/work-windows.ts:189-255`); the strip itself says no future-day verdict is published (`src/_astro/src/components/game/weather-strip.tsx:166-168`). |
| Plan-queue waiting state | no | partial | no | `PlanEntry` has no weather or work-order link (`src/_astro/src/game/plan.ts:4-11`); `PlanTray` shows label and detail only (`src/_astro/src/components/game/plan-tray.tsx:52-99`). `pausedReason` exists on order rows (`src/_astro/src/components/game/work-orders-desk.tsx:137-139`) but the paused/overdue block drops it (`src/_astro/src/components/game/work-orders-desk.tsx:13-49`), and its `resume window` is a due-date check, not a dry window (`src/farmbench/engine/scheduler/carry-over.ts:565-575`). |
| Field rain block | partial | partial | no | 24h/48h chips only when wet (`src/_astro/src/game/crop-plan.ts:78-90`), a soil-water chip (`src/_astro/src/game/crop-plan.ts:135-149`), and the environment board's season rain (`src/_astro/src/components/game/field-desk.tsx:1198-1300`). No last significant rain and no 7-day total; `precipitationMm7d` exists only in scouting (`src/farmbench/engine/scouting.ts:136`). |
| Pause/resume reason in the journal | partial | partial | no | The engine pauses weather-blocked orders (`src/farmbench/engine/scheduler/index.ts:975-1000`) and auto-resumes them (`src/farmbench/engine/scheduler/carry-over.ts:638-700`), but the UI's `WORK_ORDER_PAUSED` copy is generic (`src/_astro/src/game/language.ts:1044`) and `advance_one_day` returns only phase and day (`src/farmbench/tools/registry/labor.ts:873-877`). |
| Season recap regime panel | partial | no | no | Four rows: max field rain, first field gap, regime at close, heat dome (`src/_astro/src/game/season-recap.ts:393-455`), rendered under "Weather and environment" (`src/_astro/src/components/game/season-recap.tsx:172-177`). The recap is Guided Farm only (`src/_astro/src/islands/GameScreen.tsx:1212`). |
| Empty state | no | n/a | n/a | No rain surface owns one (`rg "No rain" src/_astro/src` = none). |
| Field picker with name and acres | n/a | partial | n/a | A picker exists (`src/_astro/src/components/forms/schema-form.tsx:876-879`; `src/_astro/src/islands/PlayScreen.tsx:844`) but labels fields by id only (`src/_astro/src/game/entity-options.ts:143-154,176`) even though acres are observed (`src/farmbench/engine/observe.ts:1036`). |
| Rejected AI calls with code and reason | n/a | n/a | yes | Rejected badge, error code and explanation (`src/_astro/src/components/game/decision-trace-panel.tsx:335-346`); the returned regime state is still absent. |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The weather story is buried twice.** The HUD shows only season word, high/low and rain (`src/_astro/src/components/game/farm-summary.tsx:230-241`); the regime, run and outlook live behind Run details (`:269,365`), while the default Home tray shows a second Weather card with no uncertainty labels at all (`src/_astro/src/islands/GameScreen.tsx:179,1033`).
- **There is no Rain book.** No tabs, no rain-this-week figure, no spell timeline, no month comparison, no empty state (`rg "Rain book|rainBook|spell timeline" src/_astro/src` = none).
- **The anchor is a sentence without a normal.** The field board prints a gap and "regional normal" but never the normal itself, the month split or a bar pair (`src/_astro/src/components/game/field-desk.tsx:1271-1283`); no UI prints the 959 mm anchor (`rg "959" src/_astro/src` = none).
- **Two anchor bases disagree.** The gap is computed against the 959 mm Ames annual anchor (`src/farmbench/engine/calibrated-weather.ts:19-33,63-72`), while the generator is calibrated to monthly normals totalling 805 mm (`src/farmbench/engine/weather.ts:240-255`; `src/farmbench/engine/calibrated-weather.ts:35-40`), so a normal year reads roughly 154 mm "behind" by construction.
- **The forecast list mixes sources under one label.** Banded days use the engine forecast p50, unbanded days use the raw generator truth, and all are tagged `est.` (`src/_elysia/app/src/sessions/observation.ts:5749-5810`; `src/farmbench/engine/weather.ts:419-470`). Days 4-7 have no band even though `get_weather_forecast` can publish confidence for seven days (`src/farmbench/tools/registry/observe.ts:540-620`).
- **The strip receives more regime data than it shows.** `isWetDay`, `dailyAnchorGapMm`, `seasonAnchorGapMm`, `trafficabilityByFieldId` and `worstCase` are all projected in `weather.today` (`src/farmbench/engine/observe-views.ts:2290-2310,2386-2400`) and never read in the client (`rg "isWetDay|dailyAnchorGapMm|trafficabilityByFieldId|worstCase" src/_astro/src` = none).
- **The weather desk is unrendered.** `desks.weather` ships per-field outlooks with a forecast band and `uncertaintyLabel` plus the climate regime (`src/_elysia/app/src/protocol.ts:2637-2690`; `src/_elysia/app/src/sessions/observation.ts:5382-5386`), and no component reads it (`rg "desks\?\.weather" src/_astro/src` = none).
- **Manual receipts drop the weather.** The receipt keeps only settlement-shaped primitive details (`src/_astro/src/game/settlement-preview.ts:42-43`; `src/_elysia/app/src/sessions/manager.ts:337-351,1016-1025`), so forecast rows, regime and even `requestedDays` never reach the player; the preview formatter has no mm unit either (`src/_astro/src/components/play/preview-ticket.tsx:86-95`).
- **One verdict for many fields, and spray ignores them.** The strip assesses the farm with `state.fields.some((field) => field.trafficable)` (`src/farmbench/engine/observe-views.ts:2254-2257`) and spray's trafficability defaults to true (`src/farmbench/engine/work-windows.ts:197-208`), so `spray: open` can display while every field is closed.
- **A blocked order cannot say why.** The carry-over projection drops `pausedReason` (`src/farmbench/engine/observe.ts:3749-3790`), and the "resume window open/closed" chip is the due-date window, not the weather window (`src/farmbench/engine/scheduler/carry-over.ts:565-575`; `src/_astro/src/components/game/work-orders-desk.tsx:422`).
- **The recap mixes fields and reads missing as zero.** Season rain is `Math.max(...rain)` while the gap is `gaps[0]` (`src/_astro/src/game/season-recap.ts:411,415`), and the server coerces a missing season total to `0` (`src/farmbench/engine/observe-views.ts:3631-3638`), so the "not reported" branch is unreachable.
- **The field board truncates silently.** It renders `allRows.slice(0, 6)` (`src/_astro/src/components/game/field-desk.tsx:1200`) with no "showing 6 of N" and labels rows with the raw engine id (`:1215,1220`).
- **Forecast skill is in another room.** Resolved forecasts and their mean error sit in the Info desk's Skill and value tab (`src/_astro/src/game/sensor-plan.ts:539-587`; `src/_astro/src/components/game/info-desk.tsx:1175,1228`), not beside the forecast they judge.

## Proposed UX

- **Promote a compact weather row into the HUD** in place of the single line: glyph, high/low, rain, `Wet run · day 4` or `Dry run · day 11`, `Season 214 mm · 154 mm behind regional normal (est.)`, and a chevron that expands. Keep Run details for provenance only.
- **One Rain book card** on the Crop desk, extending `WeatherStrip` rather than adding a parallel panel: `Now` (run chip, rain this week, season-to-date, gap with the normal printed), `Season` (month bar pairs, cumulative dashed gap line, spell timeline), `Forecast` (the 7 rows plus per-day work windows).
- **Spell timeline** in the Season tab: horizontal wet/dry bars, current run outlined, longest run marked, and a focusable row reading `4 days · 41 mm · closed 2 fields`.
- **Forecast rows** show `est.` or `settled`, the precipitation band when published, `range unavailable - treat as estimate` when not, a wet/dry marker, and a per-day work-window verdict with its cause.
- **Anchor wording everywhere:** `Season 214 mm · Regional normal 268 mm · 54 mm behind - compared with regional normal, an estimate, not a forecast`. If the gap cannot be computed, say so and keep the realized total.
- **Field rain block** on the Field desk: `Last significant rain 14 mm on day 108 · 7-day 22 mm · Soil water 61 mm (band moist) · Not trafficable: saturated after 38 mm`.
- **Plan queue chips:** each staged entry whose order is weather-blocked reads `Waiting on dry window - next est. day 6` and stays listed; the dialog offers hold or split instead of dropping it.
- **Paused/overdue rows** print the pause reason and relabel `resume window` as `due window`, or replace it with the real work-window state.
- **Recap regime panel:** one field set, realized season rain with its normal, wet and dry day counts, a spell histogram, and one outcome line such as `You finished 54 mm behind normal; the July dry spell carried the harvest`.
- **Manual and AI:** render weather tool results as a small table (day, point, band, basis) instead of a settlement receipt, and show the returned regime beside each weather call in the trace.

## Data and server needs

- Publish the regional normal next to the gap (`normalMm`, `monthlyNormals`, `cumulativeNormalMm`) in the weather projection; today only the signed gap exists (`src/farmbench/engine/observe-views.ts:2302-2307`).
- Reconcile the anchor: 959 mm annual (`src/farmbench/engine/calibrated-weather.ts:19-33`) versus the 805 mm monthly-normal total the generator follows (`src/farmbench/engine/weather.ts:240-255`).
- Add `isWetDay`, `wetStreakDays`, `dryStreakDays`, `pWetTomorrow` and `basis` per forecast day to `WeatherDayView` (`src/_elysia/app/src/protocol.ts:3685-3705`); the truth already carries them (`src/farmbench/engine/weather.ts:498-503`).
- Render `band.precipMm` and surface `basis`; for days 4-7 either use the 7-day confidence the forecast tool already computes (`src/farmbench/tools/registry/observe.ts:540-620`) or state the range is unavailable in words.
- Surface `desks.weather.fieldOutlooks` (`uncertaintyLabel`, per-field band) and `desks.weather.climate` (regime id, severity, ends day) or remove them from the projection (`src/_elysia/app/src/protocol.ts:2637-2690`).
- Keep nested weather data in the receipt: either a weather-specific result view or let `primitiveDetails` flatten one level with units (`src/_elysia/app/src/sessions/manager.ts:337-351`).
- Link plan entries to their submitted work-order ids and carry `pausedReason`, status and an engine-published next dry day; today `PlanEntry` has none (`src/_astro/src/game/plan.ts:4-11`).
- Choose one season-rain basis (field accumulators or the seeded replay at `src/farmbench/engine/observe-views.ts:2234-2246`) and stop coercing a missing total to zero (`:3631-3638`).
- Add a bounded past-weather projection (wet/dry runs with days and mm) if the spell timeline is to ship; none reaches the client today (`src/_elysia/app/src/protocol.ts:3685-3712`).

## Accessibility

- Keyboard path: HUD weather row -> expand -> day row -> Rain book tabs -> field block -> plan queue, with focus restored on collapse. Today the only entry is the native `Run details` summary (`src/_astro/src/components/game/farm-summary.tsx:269`), and the strip has no interactive rows.
- 360 px: the Run details popover is `w-80 max-w-[90vw]` holding a fixed 7-column grid of 10 px cells (`src/_astro/src/components/game/farm-summary.tsx:270`; `src/_astro/src/components/game/weather-strip.tsx:176-179`); there is no wrap or stack strategy. The prompt's header figures and month pairs do not exist yet.
- Touch targets: the `Run details` summary is `px-2.5 py-1 text-sm` (`src/_astro/src/components/game/farm-summary.tsx:269`), well under 44 px; no tab targets exist.
- Colour never only: `est.` uses a dotted underline plus the word (`src/_astro/src/components/game/weather-strip.tsx:59-65`), and wet/dry is text, but there is no `W`/`D` shape chip and no anchor line.
- Explanations live in `title` on non-focusable spans (`src/_astro/src/components/game/weather-strip.tsx:54,60,107`): hover-only, unavailable on touch and to keyboard users.
- Plain copy: `p(wet tomorrow) 42%`, `regime normal` and `band n/p` are notation, not 8th-grade words (`src/_astro/src/components/game/weather-strip.tsx:54-57,108,118-120`).
- Reduced motion: the global `prefers-reduced-motion` block covers `fb-rise` (`src/_astro/src/styles/global.css:216-217`); no rain animation exists to reduce. Axe was not run - static risks are the 10 px type, title-only explanations and the unlabelled div (`aria-label` on a role-less div, `src/_astro/src/components/game/weather-strip.tsx:104`).

## Player mental model and learnability

- **Prerequisites:** rain wets soil and stops some field work; a forecast can be wrong; a field can be wet while another is dry.
- **Likely misconception:** a wet week means a wet season; the season gap predicts the rest of the year; a forecast row is a promise; `resume window open` means the weather window is open.
- **First success:** spotting a dry run and finishing one field order inside it before the next wet day.
- **Teaching order:** today's rain -> run chip -> forecast with uncertainty -> season-to-date vs regional normal -> trafficability consequence -> recap replay.
- **Safe practice:** Practice mode exists (`src/_astro/src/islands/PlayScreen.tsx:147,438`); weather-paused orders auto-resume engine-side (`src/farmbench/engine/scheduler/carry-over.ts:638-700`), but the UI neither says so nor offers a replay that compares window choices with the actual spell sequence.

## Usability risks

- **The forecast row is read as a promise** - prevention: every row carries `est.` and either a band or an explicit unavailable chip; recovery: yesterday's estimate sits beside today's realized value.
- **The anchor gap is read as a forecast** - prevention: print the normal and say `compared with regional normal, an estimate`; recovery: the recap explains what the gap did and did not predict.
- **A wet run is blamed for a loss it did not cause** - prevention: the journal names the field, the rain total and the blocked operation; recovery: field history lists each event with its mm.
- **A missing value is read as zero** - prevention: keep a missing season total missing instead of `0` and show `uncertainty not published` instead of `band n/p`; recovery: the next day's realized outcome appears beside it.
- **A paused order looks cancelled, or its due window looks like a dry window** - prevention: keep the order listed with its pause reason and label the due window honestly; recovery: offer hold or split.
- **Trust risk: a bare precipitation number implies precision the generator does not have** - prevention: no point value without an estimate tag, one decimal at most, and unavailable uncertainty stated in words; recovery: show the realized outcome beside the prior estimate.
- **A disabled option with no reason** - `Run plan` disables on `busy`, an empty plan or zero rounds with no visible explanation (`src/_astro/src/components/game/plan-tray.tsx:100-107`); show the reason on the face.

## Emotional experience and pacing

- **Before:** curiosity - the sky is doing something and the player wants to name it; today the naming lives behind Run details.
- **During:** a quiet working rhythm while the dry window is open, tightening as the forecast shortens; the UI currently cannot show the window closing.
- **After:** the satisfaction of a window well used or the honest weight of a wet run - both attributed to named days, which the journal does not do.
- **Peak and ending:** the peak is the wet run breaking and the queue waking; the ending is the recap's anchor line. Remove the feeling of being tricked: no surprise rain without a prior estimate.

## Juice and feedback moments

- **Wet run breaks** (level 2): the run chip flips to dry and the plan queue wakes with a soft pulse; reduced motion: a static chip change and a queue badge; sound: one distant drip, opt-in. Nothing animates today.
- **Anchor line updates** (level 1): the cumulative gap line steps to its value with the number counting up while the estimate tag holds; reduced motion: the final number only; sound: none.
- **Season recap regime panel** (level 3, season milestone): the spell histogram draws run by run, then the anchor line settles; reduced motion: the full panel at once; sound: a light rain bed that fades, opt-in. Today the recap dialog's `fb-rise` is the only motion (`src/_astro/src/components/game/season-recap.tsx:131`).

## Open questions

- Is a run-length chip the clearest regime unit for students, or do they think in "days since rain"?
- Should the 7-day list show yesterday's estimate beside today's realized value, or is that accountability noise on a teaching screen?
- Which "normal" is the teaching anchor: the 959 mm Ames annual figure or the 805 mm monthly-normal total the weather generator actually follows?
- Should a weather-paused order auto-resume at the first dry day (the engine's current behavior) or wait for the player to confirm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Rain book shows the wet/dry run, season-to-date rain, the regional normal and the anchor gap with an estimate label.
- [ ] Every forecast row shows uncertainty, or an explicit unavailable state when none is published, and no row renders a bare number.
- [ ] A wet run visibly pauses fieldwork and a dry run visibly reopens it, with the reason shown.
- [ ] The recap reconciles the season's outcome against realized rain from one field set, not only the forecast.
- [ ] When a regime, band or confidence value is not published, the UI says so instead of estimating it.
- [ ] No raw tool name, JSON or field id appears in the Rain book or plan queue; fields are listed by name (and acres where a picker is used).
- [ ] Every rain figure carries mm and an estimate or settled tag, and the anchor gap always says "compared with regional normal" beside the normal value.
- [ ] A queued order shows the window it claimed and the outlook it used before Confirm, and the receipt keeps the waiting state after.
- [ ] A wet run visibly pauses an order and a dry run visibly resumes it, with the reason in the journal.
- [ ] A test names the behaviour: a forecast row without a published band shows the unavailable chip, and no row ever renders a bare number.
- [ ] A weather tool's receipt keeps its forecast rows, regime and units instead of showing an empty settlement ticket.
- [ ] The field board either lists every field or says how many it hid, and a paused/overdue row names its pause reason.
- [ ] The "resume window" chip is either driven by the work window or relabelled as the due-date window.

## Core dependencies (out of scope)

- The calibrated precipitation generator - Ames anchor, wet/dry Markov chain, Gamma rain bands and whiplash suppression - is engine authority (`src/farmbench/engine/calibrated-weather.ts:1-33`); the UI only reads its output.
- Reconciling the 959 mm annual anchor with the 805 mm monthly-normal generator total is engine calibration, not a UI fix.
- Forecast confidence publication for every horizon, per-day regime/streak fields, a season-scale regime read and bounded past-weather history are engine concerns; until they exist the UI shows honest unavailable states.
- Yield and marketing settlement from realized weather, and the auto-resume policy for weather-paused orders, remain engine authority (`src/farmbench/engine/scheduler/carry-over.ts:638-700`).
