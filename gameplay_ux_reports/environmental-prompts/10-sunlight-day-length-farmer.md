# Sunlight and day length - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/10-sunlight-day-length-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported on the pacemakers that happen to be published, not on the planning experience. GDD is visible as a percentage chip on field cards (`src/_astro/src/game/crop-plan.ts:113-121`) and a season-plan gauge (`src/_astro/src/game/season-plan.ts:94-97`), and the Winter wheat card publishes vernalization fraction, chilling hours, requirement, shortfall, `photoperiodFactor` and `dayLengthHours` with "not published" fallbacks (`src/_astro/src/components/game/winter-wheat-card.tsx:122-202,237-316`). The glossary defines GDD and Vernalization (`src/_astro/src/game/glossary.ts:44-58`). But there is no general Light & thermal time card, no day-length ribbon, no solar radiation or forecast band, no stage ladder with status and projected dates, no planting-date preview that moves stage dates, and no gate badge that explains a locked stage. Worse, the Winter wheat card writes raw tool names into player copy — `get_field_status` and `row.enablingTool` (`winter-wheat-card.tsx:304,324-327`) — violating the no-tool-names standard. The prompt's central first success (move a planting date, watch anthesis leave a short-day window) has no surface.

## What the prompt asks for

- Day length in hours, daily solar radiation, GDD against stage threshold, base temperature and upper cutoff on one card.
- A planting-date preview projecting stage dates from thermal time.
- Photoperiod and vernalization shown as reasons a stage waits, not silent stalls.
- Stage transitions changing harvest timing, quality and pest exposure, with the effect shown.
- Three distinct knowledge classes: day length exact, radiation a forecast with a band, GDD an accumulation from measured temperature.
- A season recap pairing each planting window with its settled outcome and no invented counterfactual.
- Compare view for base temperature, cutoff, photoperiod type and chilling requirement.
- Gate chips with hours accrued and requirement, and a vernalization bank with days counted/skipped.
- Honest unavailable states for radiation and stage projections; 360 px month list, 44 px stage rows, axe clean.
- Manual climate/field forms and an AI cockpit read of the light fields.

## Current UX support

Legend: yes = dedicated labelled surface; partial = via a generic chip/card; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| GDD against next stage | partial | partial | partial | `src/_astro/src/game/crop-plan.ts:113-121` shows `gddFraction` percent; `src/_astro/src/game/season-plan.ts:94-97` a gauge; no threshold or base temperature. |
| Day length | partial | partial | partial | Only for winter wheat and only beside the photoperiod factor (`src/_astro/src/components/game/winter-wheat-card.tsx:147-148,272-283`). |
| Solar radiation + band | no | no | no | No radiation member is read in the frontend; `weather-strip.tsx:43-68` shows temperature bands only. |
| Base temp / upper cutoff | no | no | no | No crop temperature thresholds in any view. |
| Vernalization bank | partial | partial | partial | `chillingPct`, `chillingHours`, `requiredHours`, `shortfallHours`, `basis` (`winter-wheat-card.tsx:140-145,237-270`); no days counted/skipped outside the cold band. |
| Photoperiod gate reason | partial | partial | partial | `photoperiodFactor` printed as `factor ×N · day N h` (`winter-wheat-card.tsx:272-283`); no locked-stage chip or requirement threshold. |
| Planting-date stage preview | no | no | no | No preview projects stage dates; the plant dialog is generic (`src/_astro/src/components/game/action-dialog.tsx:477-524`). |
| Stage ladder with status | no | no | no | `FieldTile.stage` is a single word (`src/_astro/src/game/view-model.ts:61-71`); `growth-stage.ts` supplies bands but not a ladder with projected dates. |
| Compare crops/varieties | no | no | no | No side-by-side crop comparison; the crop desk tables are field yield tables (`src/_astro/src/components/game/crop-desk.tsx:599-691`). |
| Season recap planting windows | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` reports rain, gap, regime and dome only; no planting-window outcomes. |
| Unavailable radiation/projection | partial | partial | partial | Winter wheat card says "not published" for several fields (`winter-wheat-card.tsx:237-240,259-261,275-277`); `NotPublished` exists (`src/_astro/src/components/common/game-ui.tsx:209-219`). |
| Units and distinct estimate style | partial | partial | partial | `MetricGauge` has an `estimate` tag (`game-ui.tsx:180-187`); weather cells label `est.`/settled (`src/_astro/src/components/game/weather-strip.tsx:59-65`), but no radiation/GDD unit pairing. |
| Plain 8th-grade copy / no tool names | no | partial | partial | `get_field_status` and `enablingTool` appear verbatim (`winter-wheat-card.tsx:304,324-327`). |
| 360 px / 44 px / axe | partial | n/a | n/a | Cards wrap; no ribbon; buttons 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`). |

## Gaps

- **No Light & thermal time card.** Development is reduced to a GDD percent (`src/_astro/src/game/crop-plan.ts:117-120`) and, for winter wheat only, a chilling gauge (`src/_astro/src/components/game/winter-wheat-card.tsx:243-252`). No card combines day length, radiation, GDD, base temperature and cutoff.
- **Day length is crop-specific and incidental.** `dayLengthHours` is only read when crop is winter wheat (`winter-wheat-card.tsx:130-136,147-148,174-175`); there is no year ribbon or "today" marker.
- **Solar radiation is absent.** No frontend view reads a radiation value; the 7-day strip shows tmax/tmin/precip with temperature bands (`src/_astro/src/components/game/weather-strip.tsx:43-68`).
- **No stage ladder or planting preview.** The only stage presentation is a single word on a tile (`src/_astro/src/game/view-model.ts:175-176`), so a date change cannot move projected stages.
- **No gate badges.** Photoperiod is a factor number and vernalization is a gauge; neither says "locked, needs 640 of 900 chilling hours" (`winter-wheat-card.tsx:255-283`).
- **Raw tool names in player copy.** The card prints `get_field_status warns when…` and appends `next step ${row.enablingTool}` (`winter-wheat-card.tsx:304,324-327`); the Disaster desk does the same (`src/_astro/src/components/game/disaster-desk.tsx:240,280`).
- **No recap lesson.** `season-recap.ts:393-452` has no planting window or stage outcome, so no honest pairing is possible.
- **Glossary gaps.** GDD and Vernalization exist (`src/_astro/src/game/glossary.ts:44-58`), but photoperiod, base temperature, upper cutoff and solar radiation do not.

## Proposed UX

- **Light & thermal time card on the Crop desk, no new desk.** Four values maximum at once: `Day length 14 h 32 min (exact)`, `Solar radiation 18.4 MJ/m² (estimate, 7-day band)`, `GDD 412 / 600 (degree-days)`, `Base 10 °C · cutoff 30 °C`. Each unit-labelled; radiation visually distinct as an estimate, day length labelled exact. Upper cutoff withheld until a crop first loses hours to it, then revealed with one line.
- **Day-length ribbon in the Weather strip.** A year strip of sunrise-to-sunset length by month with a "today" marker and the exact hours text; at 360 px it becomes a labelled month list. The ribbon is level 1 (`src/_astro/src/game/juice.ts:4-16`).
- **Stage ladder on field detail.** Stages with `reached / current / projected / locked` and a bracketed projected date when estimated. A locked stage shows one of two chips — `Needs long days (14 h +)` or `Needs chilling (640 / 900 h)` — and opens a gate detail with accrued hours, requirement and the days skipped outside the cold band.
- **Planting preview in the plant dialog.** Changing the date updates projected stage dates before Confirm, with the gate status at flowering and a plain warning when the crop cannot finish in the season. Confirm stays visible with `cannot reach maturity by season end - latest viable date June 3` when applicable. The receipt repeats the sowing date as GDD origin, projected dates with estimate marks and gates expected at flowering.
- **Compare view** with base temperature, upper cutoff, photoperiod type and chilling requirement side by side, opened from the light card.
- **Season recap** pairs each planting window with its settled outcome; where no counterfactual was run, say so and stop.
- **Empty state:** `No stand yet. Plant a crop to start the thermal clock.`
- **Remove tool names** from the Winter wheat card: replace `get_field_status` and `enablingTool` strings with plain enabling actions (`src/_astro/src/components/game/winter-wheat-card.tsx:304,324-327`).
- **Primary flow:** Weather ribbon → Crop desk light card → compare crops → plant dialog preview → confirm → stage ladder → gate detail → recap.
- **Reused building blocks and mode treatment:** the weather strip for the day-length ribbon and radiation band, the existing Winter wheat card's chilling/photoperiod read, `MetricGauge` for GDD with an `estimate` tag, `NotPublished` for an absent radiation day or projection, `WorkWindowStrip` grammar for the stage ladder, the action dialog with field/crop pickers for planting, the plan queue and crew panel for the planting work order, the journal/inbox for stage and gate posts, Records for past windows and the season recap for settled outcomes. Guided Farm gets the light-card/preview flow at level 2 (level 3 only for a first gate unlocking); Manual stays brief with field-status and climate forms at level 1; the AI cockpit shows the field reads the agent made and the stage deltas in its log (`src/_astro/src/components/ai/live-output.tsx:71-99`) at level 0-1. Suggestions may propose a window but never commit a planting date.

## Data and server needs

- Publish day length (exact), solar radiation with a 7-day band and `estimate` flag, GDD accrued/target, base temperature and upper cutoff into a single field light projection (`src/_elysia/app/src/sessions/observation.ts:17-77`).
- Publish a stage ladder with status, projected dates as estimates, and gate reasons with accrued/required hours and cold-band day counts.
- Publish a planting-date preview keyed by crop/field/date, with gates at flowering and a latest viable date; never derive the thermal model in the client.
- Publish compare data for crops/varieties: base temperature, cutoff, photoperiod type and chilling requirement.
- Add planting-window outcome rows to the recap (`src/_astro/src/game/season-recap.ts:393-452`), with explicit "no counterfactual run" states.
- Keep seed redaction (`src/_elysia/app/src/sessions/preview-details.ts:8,30`); note that `SEED_KEY = /seed/i` also strips keys containing "seed", so a `seedRate` preview field would be hidden — check before adding one.
- Remove raw enabling-tool strings from the projection copy that reaches the card.

## Accessibility

- Keyboard path: Weather ribbon → light card → stage ladder → gate detail → plant dialog → confirm; focus/trap in `src/_astro/src/components/game/action-dialog.tsx:282-285` and `src/_astro/src/hooks/use-focus-trap.ts:54-57`.
- Day length shown as hours and minutes and a phrase ("long day"), never a dial alone; estimates use the `est.` tag and a distinct style (`src/_astro/src/components/common/game-ui.tsx:180-187`).
- Gate states use icon + text; a locked stage announced as `locked, needs chilling` — extend `MetricGauge`'s `aria-valuetext` for the new markers (`game-ui.tsx:190-198`).
- Reduced motion: ribbon marker and GDD count-up snap to final values (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: ribbon becomes a month list; stage rows 44 px — current buttons are 24-36 px (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the plant dialog open; accessible name of the gate badge is the full sentence.
- Add glossary entries for Photoperiod, Base temperature, Upper cutoff and Solar radiation.

## Player mental model and learnability

- **Prerequisites:** plants need warmth and light, seasons change, crops grow at different speeds.
- **Likely misconception:** calendar days equal development; a second is that warmer is always faster. The preview shows the gap and the upper cutoff is revealed when it first bites.
- **First success:** changing a planting date and watching projected flowering move off a too-short day.
- **Teaching order:** day length (exact) → radiation (band) → GDD → base temperature → photoperiod gate → vernalization gate, each on the crop already standing.
- **Safe practice:** practice mode where the preview is free and never mutates state; planting is the only commitment.

## Usability risks

- **GDD read as a countdown to harvest** - prevention: stage ladder shows each threshold; recovery: opening a stage shows what it waits on. Today only a percent exists (`crop-plan.ts:117-120`).
- **Radiation forecast read as exact** - prevention: band and `estimate` label everywhere; recovery: the 7-day table. No radiation value exists today.
- **Stalled stage blamed on bugs or seed** - prevention: gate badge names reason and requirement; recovery: gate detail links requirement and accrued hours.
- **Chilling shortfall treated as a heat problem** - prevention: bank counts only cold-band days and says so; recovery: warm-winter warning offers replant or switch.
- **Missing radiation day read as zero energy** - prevention: "radiation not recorded for this day"; recovery: neighbouring days in the band.
- **Disabled Confirm with no reason** - prevention: keep it visible with `cannot reach maturity by season end - latest viable date June 3`; recovery: open the date picker at that date.

## Emotional experience and pacing

- **Before:** quiet curiosity — the year is a clock to read.
- **During:** absorbed planning as dates move and gates light up, with small setbacks when a warm week stalls the chill bank.
- **After:** satisfaction when a stage lands near its projected date, or fair disappointment at a late planting.
- **Peak and ending:** the first gate unlocking on the planned day; the ending is the recap pairing window with outcome. Remove the spreadsheet feel — no more than four numbers on the card.

## Juice and feedback moments

- **Day-length ribbon sweeps to today** (level 1): marker eases and hours text ticks; reduced motion: jump to final text; sound: none.
- **Stage transition** (level 2): chip flips projected→reached, thermometer settles, one journal line slides in; reduced motion: 150 ms highlight; sound: one soft chime, opt-in.
- **Gate unlocks** (level 2): locked chip becomes reached and reason reads "chilling satisfied"; reduced motion: static swap; sound: none.
- **GDD count-up** (level 2): day's degree-days add to total, skippable, always ending on the settled value.
- Decision surfaces stay at level 1 (`src/_astro/src/game/juice.ts:4-16`).

## Open questions

- Is a year ribbon or a per-day clock more legible to a student new to latitude?
- Should base temperature and cutoff sit on the main card or one layer down, given four numbers is already a lot?
- How do we warn that a winter crop may never joint without making a new player feel punished?
- Does the recap have enough settled data to teach when no light-driven counterfactual exists?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Field card shows day length, radiation with band/estimate, GDD against stage and base temperature.
- [ ] A locked stage names its gate with hours accrued and requirement.
- [ ] Changing planting date updates projected stage dates before Confirm.
- [ ] Unavailable radiation/projection shows an honest unavailable state, never zero or a guessed date.
- [ ] Recap reports settled outcomes and no unrun counterfactual.
- [ ] No raw tool name, JSON or field id appears; fields and crops are named.
- [ ] Units are hours/minutes, MJ/m² with band, degree-days; estimates distinct from settled.
- [ ] Planting receipt keeps the accepted estimates and gate expectations.
- [ ] At 360 px the ribbon becomes a month list, stage rows are 44 px and axe is serious/critical clean.
- [ ] A test names the behaviour: moving the date moves projected anthesis off a short-day window and the gate badge updates.

## Core dependencies (out of scope)

- Day length, GDD, base temperature, upper cutoff, photoperiod and vernalization are computed by the agronomy/phenology engine; the UI displays them and must not recompute them.
- Solar radiation and temperature come from the weather engine; the UI cannot manufacture a missing radiation day.
- Whether a light-sensitive crop can mature in-year, and whether a counterfactual exists, are engine/calibration questions.
- `growth-stage.ts` bands are presentation helpers, not published stage projections.
