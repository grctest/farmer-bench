# Heat dome - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/13-heat-dome-extreme-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine arms and settles a catalogued heat dome, publishes the trigger constants, the hot-day streak, the seeded heat-spike band and a three-day outlook into the weather observation, and raises herd heat-window and flowering-heat alerts, but no dashboard surface renders them: there is no Extreme heat card, arming tracker, impact report or recap lesson.

## What the prompt asks for

- An Extreme heat card in the Weather strip with the regime, trigger band, return interval and magnitude band as a probability range labeled an estimate.
- A staging preview: planting and work-window dates shaded against the possible dome window, never as a solid block.
- An arming tracker: consecutive hot days counting toward the trigger, visible each day, with the forecast band beside it.
- An impact report after the event: each affected field, herd or crew with the band applied and its loss attributed as a number.
- A compound note when another hazard overlaps, naming both events without inventing a multiplier.
- Preparation verbs (shade, stock water) with cost and expected benefit previewed, plus a harvest-advance trade-off.
- A return-interval explainer and an honest no-fire outcome that preserves the preparation's residual value.
- A season recap that shows the dome cost and whether planning around it paid.
- Crew heat-safety duties during the dome and reversible automatic preparations.
- Accessible bands (text range plus severity word), °C with tabular figures, "about 1 in N" alongside any percent, reduced motion, and plain copy with tooltips for "return interval" and "magnitude band".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dome outlook: trigger band, return interval, magnitude range | no | partial | partial | `heatDome` and `spikeProbabilityBand` are projected into the weather observation (`src/farmbench/engine/observe-views.ts:1847-1860`) but no frontend reads them (no `heatDome` match under `src/_astro/src`); `get_extreme_outlook` exposes the numbers (`src/farmbench/tools/registry/events.ts:105-190`); the calibrated band is `heat_dome` at a 6-year return (`src/farmbench/engine/calibrated-weather.ts:350-362`) |
| Arming tracker (consecutive hot days) | no | no | partial | `hotDayStreak` is computed every projection (`src/farmbench/engine/events.ts:626-648`; `observe-views.ts:1770-1776`) and shipped as `heatDome.hotDayStreak`, but only the raw tool call shows it |
| Planting/work preview shaded by the dome | no | partial | no | Plant is a generic form (`src/_astro/src/game/action-catalog.ts:44-52`); the 7-day forecast exists only in the Manual `WeatherCard` (`src/_astro/src/components/play/weather-card.tsx:116-134`, mounted at `src/_astro/src/islands/PlayScreen.tsx:522`) |
| Impact report per entity with attributed loss | partial | partial | partial | The event stores `impactBandMidpoint` and `tMaxUpliftC` (`src/farmbench/engine/events.ts:820-830`) but the alert mapping drops them (`src/farmbench/engine/observe-views.ts:4255-4263`); harvest attribution is a records heuristic (`src/_astro/src/game/harvest-attribution.ts:174-311`) |
| Compound overlap named | no | no | partial | `compoundFactor` and `activeHazardCount` are in externalities (`src/farmbench/engine/observe-views.ts:1681-1712`) and campaign steps map `heat_wave: 'heat_dome'` (`src/farmbench/engine/events.ts:746`); nothing explains it |
| Preparation verbs for shade and stock water | partial | partial | partial | Generic Irrigate chore (`src/_astro/src/game/action-catalog.ts:125-133`) and herd `manage_livestock` water/housing rows (`action-catalog.ts:225-235`); no heat-specific preparation card |
| Harvest advance trade-off | partial | partial | no | Harvest chore exists (`src/_astro/src/game/action-catalog.ts:135-143`); no shatter/heat trade-off line |
| Crew heat-safety duties | partial | partial | no | `WorkforcePanel` lists workers with fatigue and morale (`src/_astro/src/components/game/workforce-panel.tsx:36-140`) but no heat duty plan |
| Season recap lesson | no | no | no | `buildSeasonRecap` composes summary, money, score and decision counts only (`src/_astro/src/game/season-recap.ts:295-303`) |
| Return-interval explainer and glossary | no | no | no | No copy anywhere; the glossary has no heat or return-interval entry (`src/_astro/src/game/glossary.ts:20-430`) |
| Empty state | no | n/a | n/a | No surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The dome is dead data.** `heatDome` (armed, streak, trigger temperature, required days) and `spikeProbabilityBand` are already in `context.weather.today`, yet the only weather render in Guided Farm is the one-line high/low/rain in `Hud` (`src/_astro/src/components/game/farm-summary.tsx:83-89`) and the Manual-only `WeatherCard`.
- **No arming story.** The five-hot-day threshold (`src/farmbench/engine/events.ts:536`) and the streak are never shown as chips or a sentence, so the event can only arrive as a surprise alert.
- **No impact identity.** The settled severity midpoint and temperature uplift live on the event record but the player sees only `Heat dome` as an alert title; there is no per-entity loss list.
- **Return interval is invisible.** The 6-year expectation sits behind `includeDeclaredTrigger` in `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:122-190`) and nowhere in the dashboard, so "rare" cannot be felt or learned.
- **The outlook is not stageable.** No planting or harvest surface reads the three-day `forecastOutlook` bands that the observation already carries (`src/farmbench/engine/observe-views.ts:1864-1885`; absent from `WeatherView` at `src/_elysia/app/src/protocol.ts:1163-1166`).
- **Preparation is not a decision.** The only weather-derived suggestion for heat is Irrigate (`src/_astro/src/game/suggestions.ts:91-94,175-190`); shade and stock-water readiness have no card, cost preview or reversal.
- **No compound honesty.** When a heat dome overlaps another hazard, nothing on the farm surface names both causes; only the engine's `compoundFactor` exists.
- **No recap.** The year ends with money and score, not "the dome cost this, and planning did or did not pay" (`src/_astro/src/game/season-recap.ts:295-303`).

## Proposed UX

- **Extreme heat card in a shared Weather strip** at the top of the Guided Farm HUD, beside the other weather prompts. Header `Extreme heat` with a sun icon; first line `Possible this season: about a 1-in-6 chance at this severity (estimate)`; a second line `Trigger: 5+ days above 32 °C`; a magnitude line `Band: moderate to severe - corn pollination loss 5-10% per hot day` with an `estimate` tag. A `What this means` disclosure holds the one-line return-interval explainer.
- **Arming tracker** inside the same card during summer: five day chips, filled for each consecutive hot day, with `3 of 5 hot days - if the next 2 are hot, the dome arms` and the next-day band `Tomorrow 33 °C (31-36) - estimate`. Chips are labelled `Hot day 1..5`, never colour-only.
- **Preparation row** with two quiet buttons, `Prepare shade` and `Stock water`, each opening its existing action with a two-line preview (cost, what it protects, `stays ready for the next dome`), plus `Reversible` badges on automatic ones. A `Harvest earlier?` link opens the harvest dialog with the trade-off line `before the dome: less shatter, lower fill`.
- **Impact report card** when the event settles: `Heat dome, days 182-205`, then one row per affected entity - `North 40 corn: pollination loss 7% - about 12 bu/ac (settled band)`; `Dairy herd: heat mortality band 1.5%` - and a compound footer `Also active: drought - the report shows both; the combined loss is not a simple sum`.
- **Planting preview shading:** on the plant dialog's small timeline, the dome window is a hatched `possible` band with `estimate` text, never a solid block, and a note `Next season: this changes the next planting, not this stand` once the crop is emerged.
- **Empty state** on the card: `No extreme heat this season so far. The outlook updates as the regime is drawn.` with a `View 3-day outlook` link.
- **Season recap row** `Heat dome: 2 events - preparation $X, attributed loss $Y, planning verdict: paid / did not pay / no dome fired`, with the dome count and the no-fire note.
- **Primary flow:** notice the card in the Weather strip -> read the band and the streak -> prepare or shift harvest with a preview -> watch chips fill each morning -> read the impact report -> find the recap row at season end.

## Data and server needs

- Type `WeatherView.today` (`src/_elysia/app/src/protocol.ts:1163-1166` currently `unknown`) into a `WeatherTodayView` carrying `heatDome`, `spikeProbabilityBand`, `forecastOutlook`, `workWindow`, `smokeIndex` and `lightningWindow`; the engine already emits them (`src/farmbench/engine/observe-views.ts:1829-1885`).
- Add `returnIntervalYears` and the named severity bands to the heat-dome read, either on `heatDome` or by curating `get_extreme_outlook` as a read-only Guided Farm action; keep the UI from recomputing them (`src/farmbench/engine/calibrated-weather.ts:436-466`).
- Project `EventState.impactBandMidpoint` and `tMaxUpliftC` into the alert payload or a dedicated active-event view rather than dropping them (`src/farmbench/engine/observe-views.ts:4255-4263`).
- Publish `hotDayStreak` and `requiredHotDays` per year even when the extreme pack is disabled, so the card can say `disabled this run` instead of silently vanishing.
- Keep `redactSeeds` unchanged (`src/_elysia/app/src/sessions/observation.ts:69`): temperatures, probabilities and losses are not seeds.
- Add a journal notice when the dome arms and when it expires, so the impact report has a stable anchor.

## Accessibility

- Keyboard path: Weather strip -> Extreme heat card -> `What this means` -> prepare dialog -> confirm -> impact report; focus returns to the card.
- Every band carries a text range and a severity word (`moderate to severe`), never colour alone; probabilities are written `about 1 in 6` beside any percent.
- Temperatures use °C with tabular figures and units; arming chips are labelled `Hot day 3 of 5` for screen readers.
- Reduced motion: arming chips fill without pulse or wave; the impact numbers snap to their settled values (`src/_astro/src/styles/global.css` already seeds the reduced-motion block).
- Plain 8th-grade copy; "return interval" and "magnitude band" each have a one-line glossary tooltip, and the glossary needs both terms (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** the student knows heat hurts crops, animals and people, and that some seasons are hotter than others.
- **Likely misconception:** that a 1-in-6-year event is "due" this year, or that any hot afternoon is already a dome. The explainer and the arming tracker correct both: odds are not a schedule and heat is not yet a dome.
- **First success:** watching the chips fill and being able to say exactly why the dome did or did not arm.
- **Teaching order:** outlook -> arming -> impact on one entity -> preparation -> compound note -> recap.
- **Safe practice:** practice mode with a guaranteed dome, so the whole arc can be seen once without risking the scored season.

## Usability risks

- **The return interval is read as a countdown** - prevention: the explainer sits beside the number and the wording is "about 1 in 6 seasons"; recovery: the recap shows the seasons drawn so far.
- **Preparation is skipped because the dome "probably won't happen"** - prevention: the card shows the impact band's cost beside the preparation cost; recovery: the residual readiness note after a no-fire season.
- **The magnitude band is read as a precise forecast** - prevention: always a range, an `estimate` tag, and never a single peak temperature as certain; recovery: the impact report uses settled values.
- **Compound loss is misattributed to the dome** - prevention: the impact report names every contributing hazard; recovery: the journal keeps each event separate.
- **Trust risk: an arming count with no threshold** - prevention: the trigger line is always shown with the streak; recovery: the tooltip links to the published band.

## Emotional experience and pacing

- **Before:** a low rumble of anticipation - something big might be coming, and there is time.
- **During:** rising attention as the chips fill, then a sharp, fair hit when the impact lands.
- **After:** exhausted but informed - the report is readable and the loss is explained.
- **Peak and ending:** the peak is the day the dome arms; the ending is the impact report. Remove spectacle: no screen shake, no klaxon, no fake drama for a probabilistic event.

## Juice and feedback moments

- **Arming chip fills** (level 2): one day chip settles with a small warm glow and the days-remaining text ticks down; reduced motion: chip and text swap; sound: none.
- **Dome arms** (level 3, milestone only): a single wide amber wave crosses the Weather strip and the event badge appears once; reduced motion: badge with a 200 ms highlight; sound: one low sustained note, opt-in.
- **Impact report settles** (level 2): each affected entity's loss line appears in order; reduced motion: all lines at once; sound: none.
- **Season recap row** (level 1): the dome cost and the planning verdict appear quietly.

## Open questions

- Does a rare event teach better through a guaranteed practice dome or through waiting for a real one?
- Should the arming tracker be visible all summer or only once the outlook says the dome is possible?
- How does a player judge whether preparation was worth it when the dome never fires?
- Is the return-interval concept worth teaching in the first year, or does it overload the first evening?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The dome outlook shows the trigger band, the return interval and the magnitude band as a range labelled an estimate.
- [ ] The arming tracker shows consecutive hot days toward the trigger every day of a hot streak.
- [ ] The impact report names each affected entity and attributes its loss to the settled band.
- [ ] A season without a dome is reported honestly, with the preparation's residual value.
- [ ] Compound events name every contributing hazard rather than crediting the dome alone.

## Core dependencies (out of scope)

- Whether the dome arms, its magnitude band and its annual probability are engine and calibration decisions; the UI displays them and never recomputes them.
- Compounding with overlapping events is engine behaviour; the UI may show the components but must not invent a multiplier.
- Whether the regime actually injects the dome's multi-day temperatures into daily weather is engine behaviour; the UI must not draw a dome the weather did not produce.
- Disaster assistance and settlement are engine authority; the UI reports what settled.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The dome is dead data.** `heatDome` (armed, streak, trigger temperature, required days) and `spikeProbabilityBand` are already in `context.weather.today`, yet the only weather render in Guided Farm is the one-line high/low/rain in `Hud` (`src/_astro/src/components/game/farm-summary.tsx:83-89`) and the Manual-only `WeatherCard`.
  - **No arming story.** The five-hot-day threshold (`src/farmbench/engine/events.ts:536`) and the streak are never shown as chips or a sentence, so the event can only arrive as a surprise alert.
  - **No impact identity.** The settled severity midpoint and temperature uplift live on the event record but the player sees only `Heat dome` as an alert title; there is no per-entity loss list.
  - **Return interval is invisible.** The 6-year expectation sits behind `includeDeclaredTrigger` in `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts:122-190`) and nowhere in the dashboard, so "rare" cannot be felt or learned.
  - **The outlook is not stageable.** No planting or harvest surface reads the three-day `forecastOutlook` bands that the observation already carries (`src/farmbench/engine/observe-views.ts:1864-1885`; absent from `WeatherView` at `src/_elysia/app/src/protocol.ts:1163-1166`).
  - **Preparation is not a decision.** The only weather-derived suggestion for heat is Irrigate (`src/_astro/src/game/suggestions.ts:91-94,175-190`); shade and stock-water readiness have no card, cost preview or reversal.
  - **No compound honesty.** When a heat dome overlaps another hazard, nothing on the farm surface names both causes; only the engine's `compoundFactor` exists.
  - **No recap.** The year ends with money and score, not "the dome cost this, and planning did or did not pay" (`src/_astro/src/game/season-recap.ts:295-303`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
