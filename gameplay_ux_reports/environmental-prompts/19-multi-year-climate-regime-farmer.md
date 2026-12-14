# Multi-year climate regime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine persists a catalog-backed multi-year regime with duration, severity, precipitation/temperature shifts and whiplash suppression, and `get_climate` reports it, but no dashboard component reads it: there is no climate desk, regime ribbon, almanac sentence, persistence explanation, regime-fit hint or regime recap.

## What the prompt asks for

- Read the baseline: this year's regime label (wet, dry, heat, cool) and the catalog-backed outlook, with the years behind it visible.
- See persistence: the regime advances as a run, with wet/dry persistence and whiplash suppression, not a fresh random label each spring.
- Connect baseline to weather: the regime's effect on daily rain and temperature is visible, so the label is not decoration.
- Plan against it: crop and planting-window choices respond to the regime, with an expected-fit estimate carried into yield.
- Use the advanced controls: inspect or pin a regime run when the player wants to test a hypothesis.
- Learn whiplash: a wet-to-dry flip is explained as a damped swing and what it means for the plan.
- Score the run: the season recap compares the regime's promise with the farm's result.
- Three modes: a Guided Farm climate desk; Manual reads and regime forms; an AI cockpit that shows the sequence, inputs, calls and weather deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Current regime label and prior years | no | partial | partial | `get_climate` returns regime, history, catalog definition and last update (`src/farmbench/tools/registry/advanced-systems.ts:2697-2728`); it is only reachable as a generated specialist form (`src/_astro/src/game/action-catalog.ts:1249-1265`, `src/_astro/src/components/game/tool-index-dialog.tsx:22-40`) and its result is raw text/JSON in the inbox (`src/_astro/src/components/play/inbox-card.tsx:132-156`) |
| Persistence and whiplash as a run | no | no | no | `advanceClimateState` keeps history (capped at 12) and neutralizes whiplash triples (`src/farmbench/engine/weather.ts:1224-1278`; `src/farmbench/engine/calibrated-weather.ts:95-128`), and `get_climate` ships the history, but no component reads it |
| Regime connected to daily weather | no | partial | no | The Hud shows only today's high/low/rain/season (`src/_astro/src/components/game/farm-summary.tsx:83-89`; `src/_astro/src/game/view-model.ts:267-280`); the 7-day strip is computed with regime-blind `dailyWeather` (`src/_elysia/app/src/sessions/observation.ts:1118-1135`) |
| Regime-fit hint while planting | no | no | no | `cropPlan` shows soil temperature and trafficability only (`src/_astro/src/game/season-plan.ts:30-109`); no action or hint mentions a regime |
| Inspect/pin a regime run | no | partial | partial | `get_climate` is read-only and there is no pin tool; `climateRegimeSequence` (`src/farmbench/engine/weather.ts:1051-1074`) has no tool wrapper |
| Whiplash explained in plain language | no | no | no | The suppression is silent: `advanceClimateState` rewrites the candidate to neutral without a notice or journal line (`src/farmbench/engine/weather.ts:1253-1268`); no glossary entry for regime, persistence or whiplash (`src/_astro/src/game/glossary.ts`) |
| Season recap scores the regime | no | no | no | `buildSeasonRecap` has only summary, money, score, decisions and next (`src/_astro/src/game/season-recap.ts:295-303`; `src/_astro/src/components/game/season-recap.tsx:86-152`) |
| Empty and unavailable states | no | n/a | n/a | No climate surface owns one |
| Accessibility: keyboard ribbon, non-colour chips, band, reduced motion | no | no | no | No ribbon exists; the roving-tabindex tab pattern exists to reuse (`src/_astro/src/components/game/animals-desk.tsx:645-674`), and reduced motion is already honoured in CSS (`src/_astro/src/styles/global.css:216-220`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The climate is in the payload but not on the screen.** `TurnContext.observation` carries the active regime id, kind, severity, end date and extreme pack (`src/farmbench/engine/observe.ts:2615-2625`), and `weather.today.forecastBand.regime` is included too (`observe.ts:2588-2594`), yet `DeskViews` has no climate projection (`src/_elysia/app/src/protocol.ts:931-962`) and nothing under `src/_astro/src` reads either field.
- **Entity records deliberately drop it.** `climate` is in the record walk's skip list (`src/_elysia/app/src/sessions/records.ts:20-36`), so the "All records" desk cannot even show it accidentally.
- **The forecast strip contradicts the regime.** `WeatherView.days` calls `dailyWeather(seed, day)` with no climate state (`observation.ts:1118-1135`), so a wet regime can be displayed beside a dry-looking 7-day strip.
- **Persistence is invisible.** The player sees one year's weather and cannot tell whether last year's regime is still running, what its duration draw was, or that a whiplash triple was replaced by neutral.
- **History is bounded and unlabeled.** History is sliced to 12 (`weather.ts:1242`) and each record carries start/end years, severity and multipliers (`src/farmbench/engine/state/advanced-systems-state.ts:245-266`), but the only consumer is raw JSON.
- **No planning consequence.** There is no fit chip, no regime-aware planting window and no note when a crop is poorly matched to the baseline.
- **No recap lesson.** The year-end screen never says whether the baseline held, flipped or whiplashed, so the multi-year fantasy ends at day 365.
- **Naming burden.** `get_climate` returns keys such as `precipitationMultiplier`, `temperatureDeltaC` and `growingSeasonShiftDays` - exactly the jargon the lens warns against for Guided Farm.

## Proposed UX

- **Climate desk in the Farm Office** (a new `Climate` entry beside Fields and Water) plus a compact **weather strip** in the Guided HUD. The strip keeps today's `18°/6° · rain 4 mm` and adds a regime chip: `🌧 Wet run · year 2 of 3`. Clicking it opens the desk. Manual and the cockpit get the same desk with denser tables, never a second concept.
- **Regime ribbon** at the top of the desk: one chip per year from history plus the current year, ordered oldest to newest. Each chip carries an icon, the word (`Wet`, `Dry`, `Heat`, `Cool`, `Neutral`) and the year number; the current chip is outlined with a 2px focus ring rather than merely brighter. A wavy connector joins chips where a whiplash triple was damped, with a text label under it: `swing damped`.
- **Almanac card** beneath the ribbon: one plain sentence (`A wet run, year 2 of 3: more rain days and softer heat`), the catalog source line (`Source: climate catalog · wet regime`), and an **outlook band** - `rain 80-120% of normal · temp -1.0 to 0.0 °C` with a confidence word - never a point forecast. If no outlook is published: `Outlook unavailable - the catalog has no band for next year.`
- **Year detail drawer** (one layer down): regime kind, start/end, severity as a word plus number, the persistence inputs (`last two years: Wet, Wet`), the whiplash note (`the swing from Wet to Dry would have whiplashed, so this year was damped to Neutral`), and the two shifted fields with their multipliers (`rain ×1.35`, `temperature -0.5 °C`, `growing season +5 days`).
- **Planting hint** in the Crop season wizard: a small fit chip `Good fit` / `Neutral` / `Poor fit` with one reason (`Heat regime: early window risks flowering heat`) and an `estimate` tag. It never blocks planting; it explains.
- **Regime change journal entry** when the year's regime id changes between turns: `The run turned wet after three dry years; the swing was damped by whiplash suppression.` with a link to the year detail.
- **Season recap section** `The climate you farmed`: regime days by kind, the fit hints you acted on, and one line comparing what the baseline promised with the settled result.
- **Empty state:** `No regime history yet. The first year is drawn from the catalog; the ribbon fills as years turn.` **Unavailable state:** `Outlook unavailable` with the reason, never an invented band.
- **Primary flow:** read the chip in the HUD -> open the desk -> read the almanac sentence and band -> open last year's detail -> plant with the fit chip in view -> see the regime-change journal line -> review the climate section of the recap.

## Data and server needs

- Add a typed `ClimateView` beside `WeatherView` (`src/_elysia/app/src/protocol.ts:1152-1166`) and an optional `climate?: ClimateView` on `TurnContext` (`protocol.ts:1191-1219`) or `DeskViews` (`protocol.ts:931-962`): current regime, history, last update and catalog source. Every field already exists in `ClimateRegimeState`/`ClimateState` (`src/farmbench/engine/state/advanced-systems-state.ts:245-266`) and is published by `get_climate` (`advanced-systems.ts:2697-2728`).
- Project the outlook band from the engine's published forecast (`weather.today.forecastBand` - band, wet/dry streak, `pWetTomorrow`, regime - `src/farmbench/engine/observe.ts:2588-2594`) and say `Outlook unavailable` when absent rather than deriving a band client-side.
- Make `WeatherView.days` regime-aware: replace `dailyWeather(seed, day)` (`src/_elysia/app/src/sessions/observation.ts:1118-1135`) with the same `weatherForRunDay` call that uses `state.climate`, so the strip and the almanac agree.
- Add a read-only `preview_climate_sequence` tool that wraps `climateRegimeSequence` (`src/farmbench/engine/weather.ts:1051-1074`) and returns labels plus transition notes for Manual and the cockpit; keep it out of the Guided chore list.
- Emit a regime-change notice from `advanceClimateState` (or a structured `lastUpdate` diff) so the journal line has an engine cause rather than a client guess.
- Respect seed policy: the run seed is redacted from the observation (`src/_elysia/app/src/sessions/observation.ts:69`) and only shown when `SessionView.seedVisible` is true (`protocol.ts:572-591`); the trust copy must not promise a seed the run hides.

## Accessibility

- Keyboard path: HUD regime chip -> desk -> ribbon (arrow keys, Home/End, roving tabindex) -> year detail -> close returns focus to the chip. Reuse the tab pattern in `animals-desk.tsx:645-674`.
- Each chip reads `Year 2, Wet, whiplash no`; the regime is never colour alone - icon, word and shape vary together.
- The outlook is text: band numbers with units, a confidence word, and an `estimate` badge; no sparkline-only encoding.
- Reduced motion: the ribbon updates in place with no slide; the connector appears statically (`prefers-reduced-motion` is already supported at `global.css:216-220`).
- Plain language first: `regime` -> "the climate's mood for a run of years", `persistence` -> "similar years tend to follow each other", `whiplash` -> "a sharp flip the model damps". All three need glossary entries (`src/_astro/src/game/glossary.ts` has none).
- Tables use tabular figures and units; the year detail is a definition list with headers, not a JSON block.

## Player mental model and learnability

- **Prerequisites:** weather varies year to year, and a run of similar years is different from a single forecast.
- **Likely misconception:** "The label tells me this year's weather." It shifts the baseline; daily weather still varies inside it, and the almanac must say so.
- **First success:** reading the ribbon and correctly predicting that a wet run means more rain days, then seeing the chip confirm it.
- **Teaching order:** label -> almanac sentence -> ribbon history -> persistence -> whiplash -> planting hint.
- **Safe practice:** practice sessions exist (`SessionView.practice`, `src/_elysia/app/src/protocol.ts:580-586`) and are listed in the session list; regime pinning is not yet possible, so practice can only replay the run's own sequence.

## Usability risks

- **The regime label is read as a forecast** - prevention: the almanac calls it a baseline with a band; recovery: the season shows daily weather inside it.
- **A whiplash year looks like a bug** - prevention: the connector plus a plain journal line; recovery: the year detail shows the inputs and the damped result.
- **The fit hint is taken as advice** - prevention: label it an estimate with a reason; recovery: the recap compares hint and result.
- **Trust risk: the sequence changes on reload** - prevention: show the catalog source and the deterministic basis; recovery: a reproducible sequence view (seed only when visible).

## Emotional experience and pacing

- **Before:** curiosity - what kind of run is this?
- **During:** a slow strategic hum as plans are matched to the baseline and a year turns.
- **After:** perspective - the season is one line in a longer story.
- **Peak and ending:** the peak is a whiplash year that rewards a flexible plan; the ending is the multi-year recap. Remove the feeling that one bad year is the whole game.

## Juice and feedback moments

- **New year ribbon chip** (level 2): the chip settles in with its regime word and the connector draws; reduced motion: chip appears with the word; sound: one soft calendar tick, opt-in.
- **Whiplash transition** (level 3): the ribbon bends and the almanac sentence rewrites once; reduced motion: static connector plus the journal line; sound: a low weather swell, opt-in.
- **Plan fits the regime** (level 2): the fit chip warms and the reason line appears; reduced motion: static chip; sound: none.
- Keep the decision surfaces - planting form, year detail - at level 1 per the attention budget (`src/_astro/src/game/juice.ts:8-22`).

## Open questions

- Does a student read a ribbon faster than a small table of years?
- Should the planting hint show expected yield impact, or only a fit word, to avoid false precision?
- How should a regime shift mid-season be announced without feeling like a rug pull?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The climate desk shows the current regime label, prior years and the catalog source.
- [ ] Persistence and whiplash are explained in plain language at the year detail.
- [ ] The outlook is shown as an uncertain band, never a point forecast.
- [ ] The planting planner shows a regime-fit estimate with its reason.
- [ ] The advanced regime reads are reachable in Manual and the cockpit.
- [ ] An unpublished outlook shows an honest unavailable state.

## Core dependencies (out of scope)

- The regime catalog, sequence generator, persistence and whiplash suppression are engine authority (`src/farmbench/engine/weather.ts:978-1074`, `1224-1278`).
- Applying a regime to daily weather is engine physics (`weather.ts:943-970`); the UI never recomputes it.
- Pinning a regime has no engine seam today: `climateRegimeStateForYear` accepts `forcedKind` (`weather.ts:1162-1168`) but no caller supplies it, so a practice-only pin needs engine work.
- Regime-day scoring for the recap needs the engine to publish regime days; the UI must not count them itself.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The climate is in the payload but not on the screen.** `TurnContext.observation` carries the active regime id, kind, severity, end date and extreme pack (`src/farmbench/engine/observe.ts:2615-2625`), and `weather.today.forecastBand.regime` is included too (`observe.ts:2588-2594`), yet `DeskViews` has no climate projection (`src/_elysia/app/src/protocol.ts:931-962`) and nothing under `src/_astro/src` reads either field.
  - **Entity records deliberately drop it.** `climate` is in the record walk's skip list (`src/_elysia/app/src/sessions/records.ts:20-36`), so the "All records" desk cannot even show it accidentally.
  - **The forecast strip contradicts the regime.** `WeatherView.days` calls `dailyWeather(seed, day)` with no climate state (`observation.ts:1118-1135`), so a wet regime can be displayed beside a dry-looking 7-day strip.
  - **Persistence is invisible.** The player sees one year's weather and cannot tell whether last year's regime is still running, what its duration draw was, or that a whiplash triple was replaced by neutral.
  - **History is bounded and unlabeled.** History is sliced to 12 (`weather.ts:1242`) and each record carries start/end years, severity and multipliers (`src/farmbench/engine/state/advanced-systems-state.ts:245-266`), but the only consumer is raw JSON.
  - **No planning consequence.** There is no fit chip, no regime-aware planting window and no note when a crop is poorly matched to the baseline.
  - **No recap lesson.** The year-end screen never says whether the baseline held, flipped or whiplashed, so the multi-year fantasy ends at day 365.
  - **Naming burden.** `get_climate` returns keys such as `precipitationMultiplier`, `temperatureDeltaC` and `growingSeasonShiftDays` - exactly the jargon the lens warns against for Guided Farm.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
