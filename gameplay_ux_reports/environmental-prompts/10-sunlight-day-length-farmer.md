# Sunlight, day length and thermal time - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/10-sunlight-day-length-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field observation already carries day length, latitude, base and upper temperature, photoperiod factor, vernalization fraction, GDD and stage, but the dashboard shows only a GDD percentage chip and a single stage string; there is no light card, day-length ribbon, gate badge, vernalization bank, stage ladder, planting preview or crop compare.

## What the prompt asks for

- See the pacemakers together on one field card: day length in hours, daily solar radiation with a forecast band, accumulated GDD against the stage threshold, and each crop's base temperature and upper cutoff.
- Plant with the calendar in view: a planting date previews projected stage dates from thermal time before the player commits.
- Respect the gates: photoperiod and vernalization appear as named reasons a stage is waiting, never a silent stall or a bare grey lock.
- Follow development to consequences: stage transitions change harvest timing, quality and pest exposure, and the player sees the effect, not just the label.
- Learn the difference between light and warmth: day length is astronomical and exact; solar radiation is a forecast with a band; GDD accumulates from measured temperature.
- Earn from timing: the recap pairs each planting window with its settled outcome and never invents a counterfactual.
- Provide a Crop desk "Light & thermal time" card, a day-length ribbon in the weather strip, a stage ladder, a planting preview and journal posts for transitions and gate waits.
- Keep Manual field-status and climate forms usable with field and crop pickers, and the AI cockpit limited to the reads the agent made and the stage deltas they produced.
- Never hide that projected dates are estimates, that radiation is a forecast band, that day length is exact, or that a chilling shortfall is not fixed by more heat.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Light and thermal-time card | no | partial | partial | `dayLengthHours`, `latitudeDeg`, `baseTempC`, `upperTempC`, `photoperiodFactor`, `vernalizationFraction`, `standGddAccrued`, `gddFraction` are published per field (`src/farmbench/engine/observe-views.ts:2746-2778`; typed `src/farmbench/engine/observe.ts:993-1000`); no frontend module reads any of them, and the Field desk shows only GDD percent hints (`src/_astro/src/components/game/field-desk.tsx:197-214`) |
| Solar radiation with a forecast band | no | partial | no | `WeatherDayView.solarMj` is typed (`src/_elysia/app/src/protocol.ts:1152-1166`) and today's `solarMjToday` is published (`observe-views.ts:3043`); the HUD shows only high/low/rain (`src/_astro/src/game/view-model.ts:252-280`; `components/game/farm-summary.tsx:83-89`) and the Manual weather card omits solar (`src/_astro/src/components/play/weather-card.tsx:71-158`) |
| Day-length ribbon across the year | no | no | no | `dayLengthHours(dayOfYear, latitudeDeg)` exists (`src/farmbench/engine/chill-photoperiod.ts:31-...`) with the latitude published (`observe-views.ts:2747`); no component draws a year strip |
| Gate badges on a locked stage | no | no | no | `photoperiodFactor` (`observe-views.ts:2763-2767`) and `vernalizationFraction` (`2759-2762`) are projected and never read; the stage is a plain string chip (`src/_astro/src/game/crop-plan.ts:166-171`) |
| Vernalization bank | no | no | partial | `vernalizationReadout` publishes hours, requirement, shortfall, basis and enabling tool (`observe-views.ts:617-633,3316-3319`); no component consumes it, and the AI cockpit shows only the raw log stream (`src/_astro/src/islands/AIScreen.tsx:806-819`) |
| Stage ladder with states | no | no | no | Only one stage string per field is shown (`crop-plan.ts:166-171`); `STAGE_GDD_FRACTIONS` and `stageForGdd` are canonical in the engine (`src/farmbench/engine/phenology.ts:113-132,474-476`) and unused in the UI |
| GDD against the next stage threshold | partial | partial | no | A chip shows `Season GDD 43%` (`crop-plan.ts:111-119`) and harvest readiness uses the same fraction (`crop-plan.ts:292-351`); no next-stage threshold, and the field-desk hint caps at ten rows (`field-desk.tsx:131,204-214`) |
| Planting preview with projected dates | no | no | no | Planting runs through the generic crop season wizard (`src/_astro/src/components/game/crop-season-wizard.tsx:34-67`; `src/_astro/src/game/season-plan.ts:30-88`); `predictedFloweringDayFor` exists (`phenology.ts:23-52`) but is not surfaced |
| Crop compare (base temp, photoperiod, chilling) | partial | no | no | Crop cards show maturity, seed rate and stand life only (`src/_astro/src/components/game/crop-desk.tsx:211-250`; `crop-plan.ts:249-285`) |
| Season recap with settled outcomes | no | no | no | The recap has summary, money, score and decisions only (`src/_astro/src/game/season-recap.ts:295-303`; `components/game/season-recap.tsx:86-152`) |
| Honest unavailable states | no | partial | no | Missing observation keys simply vanish from the generic lists; no surface says "radiation unavailable" or "projection unavailable" |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No light card.** The Crop desk is a long scroll of catalog, guide, rotation, field conditions, pass planner, stand, performance, inputs, bins and records (`src/_astro/src/components/game/crop-desk.tsx:735-1343`); nothing groups day length, radiation, GDD and base temperature together.
- **Solar radiation is silently dropped.** `solarMj` is in the protocol type and in the field observation, but no rendered component reads it (`view-model.ts:252-280`; `weather-card.tsx:71-158`).
- **No gate reason.** A waiting stage is not explained anywhere, even though `photoperiodFactor` and `vernalizationFraction` are already in the observation (`observe-views.ts:2759-2767`).
- **No stage ladder.** The only stage sighting is a chip; there is no reached/current/projected/locked model, no bracketed projected date and no anthesis marker to share with the flowering report.
- **No planting preview.** The wizard lists soil temp, soil water and GDD only (`season-plan.ts:30-88`), so a sowing date cannot be explored before it is committed.
- **Vernalization is engine-rich and UI-poor.** `vernalizationReadout` is projected but unread (`observe-views.ts:3316-3319`), and the winter-wheat requirement is fixed engine data (`agronomy.ts:274-276`).
- **No crop compare.** Crop cards carry no base temperature, upper cutoff, photoperiod type or chilling requirement (`crop-desk.tsx:211-250`).
- **No recap pairing.** The recap never connects a planting window to its settled outcome (`season-recap.ts:295-303`).
- **No glossary support** for photoperiod, base temperature or upper cutoff; GDD and Vernalization exist (`src/_astro/src/game/glossary.ts:43,51`).

## Proposed UX

- **Light & thermal time card (Crop desk, per field):** at most four numbers - `Day length 14 h 32 min (long day)`, `Sun today 18.4 MJ/m² (est. 13-19)`, a GDD thermometer `412 / 690 degree-days to flowering`, and `Base 7 °C · Cutoff 32 °C`. A footer chip marks `Exact` for day length and `Forecast band` for radiation; upper-cutoff detail stays one layer down until a crop first loses hours to it.
- **Day-length ribbon:** a slim year strip in the HUD weather area, sunrise-to-sunset length by month with a today marker and `14 h 32 min` text; the marker eases in on first render and is labelled exact.
- **Gate badges:** a locked stage shows `Needs long days (14 h +)` or `Needs chilling (640 / 900 h)`, each an icon-plus-text chip with a `Why?` button opening the gate detail - never a bare grey lock.
- **Vernalization bank (gate detail):** a fill meter `640 / 900 h`, `31 days counted`, `6 warm days skipped`, and the explainer "Only nights in the cold band count."
- **Stage ladder:** a horizontal list of stages, each with a state icon and accessible label - `reached`, `current`, `projected 14 Mar (estimate)`, `locked, needs chilling` - with flowering carrying the anthesis marker shared with the flowering watch.
- **Planting preview:** after the crop, field and date inputs, a timeline `Sow 12 Apr -> Flowering 20 Jun (est.) -> Harvest 4 Aug (est.)` that recomputes on date change, plus a warning row when the projected harvest passes the season end and the latest viable date highlighted.
- **Compare:** a toggle on the crop guide that turns cards into a table of base temperature, upper cutoff, photoperiod type and chilling requirement, sorted by the selected crop.
- **Primary flow:** Crop desk -> field -> Light card -> read the four numbers -> open the ladder -> tap a locked stage -> read the gate -> `Plant` -> change the date -> watch flowering move off a short-day window -> confirm; the journal records the stage and gate state.

## Data and server needs

- The per-field light block already exists on `FieldObservation` (`observe.ts:993-1000`, projected at `observe-views.ts:2746-2778`); add a typed reader rather than a new route, and keep day length engine-computed (`chill-photoperiod.ts:31`; latitude constant `agronomy.ts:279`).
- Solar radiation needs a forecast band, not just the point: the weather days already carry `solarMj` (`protocol.ts:1160`), and the engine has forecast confidence machinery; publish a `solarMjBand` beside the point and keep the anchor gap as provenance.
- Publish the canonical stage list with fractions from `STAGE_GDD_FRACTIONS` (`phenology.ts:113-132`) so the ladder does not re-derive thresholds in the client.
- Add a `projectedStages` array for a candidate planting date, computed by the engine from `predictedFloweringDayFor` (`phenology.ts:23-52`) and the stage fractions; the UI must not simulate thermal time itself.
- Add a crop-compare projection from the crop catalog for base temperature, upper cutoff, photoperiod class and chilling requirement.
- Expose the already-projected `vernalization` readout (`observe-views.ts:3316-3319`) and the gate state (photoperiod factor, vernalization fraction) in `CropDeskView` (`src/_elysia/app/src/protocol.ts:964-966`).
- The recap needs settled per-stand outcomes from field history and harvest records; do not synthesize a counterfactual the engine did not run.
- Glossary entries for photoperiod, base temperature and upper cutoff in `src/_astro/src/game/glossary.ts`.

## Accessibility

- Keyboard path: HUD ribbon -> Crop desk card -> stage ladder (arrow keys) -> gate detail -> planting dialog -> date input -> preview -> confirm; focus returns to the ladder on close.
- Day length is hours and minutes plus a phrase ("long day"), never a dial alone; radiation and GDD carry units (`MJ/m²`, degree-days) in tabular figures.
- Gate states use icon plus text, and a locked stage is announced as "locked, needs chilling, 640 of 900 hours" to screen readers.
- Estimates (radiation band, projected dates) use a distinct style and a text label, never colour alone.
- Reduced motion: the ribbon sweep and the GDD count-up snap to final values; `fb-rise` is already gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-219`).
- Plain 8th-grade copy; "photoperiod" is explained on first use as "day length decides whether some crops flower".

## Player mental model and learnability

- **Prerequisites:** the student knows plants need warmth and light, that seasons change, and that crops grow at different speeds; the GDD and Vernalization glossary entries (`glossary.ts:43,51`) are the vocabulary.
- **Likely misconception:** that calendar days are development - a March-planted and an April-planted crop are not one stage apart - and that warmer is always faster. The preview shows the gap and the cutoff is revealed only when it first bites.
- **First success:** changing a planting date in the preview and watching the projected flowering date move off a too-short day.
- **Teaching order:** day length (exact) -> radiation (band) -> GDD -> base temperature -> photoperiod gate -> vernalization gate, each taught on the crop the player already has.
- **Safe practice:** Practice mode where the preview is free to change; planting is the only commitment and the preview never mutates state.

## Usability risks

- **GDD is read as a countdown to harvest** - prevention: the ladder shows each stage threshold, not one total; recovery: opening a stage shows what it waits on.
- **The radiation forecast is read as exact** - prevention: every radiation number carries a band and an estimate label; recovery: the seven-day table.
- **A stalled stage is blamed on a bug or bad seed** - prevention: the gate badge names the reason and requirement; recovery: the gate detail links the crop requirement and the accrued hours.
- **A chilling shortfall is treated as a heat problem** - prevention: the bank counts only cold-band days and says so; recovery: the warm-winter warning offers the replant or switch decision.
- **A new player picks a winter crop and feels punished** - prevention: the compare view shows the chilling requirement before planting and the gate badge explains the wait; recovery: the warm-winter warning names the decision.

## Emotional experience and pacing

- **Before:** quiet curiosity - the year is a clock and the player is learning to read it.
- **During:** absorbed planning as dates move in the preview and gates light up, with small setbacks when a warm week stalls the chill bank.
- **After:** satisfaction when a stage lands near its projected date, or fair disappointment after a late planting.
- **Peak and ending:** the peak is the first gate unlocking on the day the player planned for; the ending is the recap pairing a planting window with its outcome. Keep the card to four numbers so it never feels like a spreadsheet.

## Juice and feedback moments

- **Day-length ribbon sweeps to today** (level 1): the marker eases along the year strip and the hours text ticks; reduced motion: marker jumps to today with final text; sound: none.
- **Stage transition** (level 2): the stage chip flips from projected to reached, the GDD thermometer settles, and one journal line slides in; reduced motion: chip and number swap with a 150 ms highlight; sound: one soft chime, opt-in.
- **Gate unlocks** (level 2): the locked chip breaks into the reached chip and the reason line becomes "chilling satisfied"; reduced motion: static swap; sound: none.
- **GDD count-up** (level 2): the day's degree-days add to the total, skippable by input, always ending on the settled value; reduced motion: final value only.

## Open questions

- Is day length better as a ribbon across the year or a clock per day for a student who has never thought about latitude?
- Should base temperature and upper cutoff sit on the main card or one layer down, given four numbers is already a lot?
- How do we warn that a winter crop may never joint without making a new player feel punished for choosing one?
- Does the season recap have enough settled data to be teachable when no light-driven counterfactual exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows day length, solar radiation with an estimate label and band, accumulated GDD against the next stage, and the crop's base temperature.
- [ ] A locked stage names its gate (photoperiod or vernalization) with hours accrued and the requirement.
- [ ] Changing the planting date updates the projected stage dates before the player confirms.
- [ ] An unavailable radiation forecast or stage projection shows an honest unavailable state, never a zero or a guess.
- [ ] The season recap reports settled outcomes and does not claim a counterfactual the engine did not run.

## Core dependencies (out of scope)

- Day length, quarterly GDD, base temperature, upper cutoff, photoperiod and vernalization are computed by the agronomy and phenology engine (`src/farmbench/engine/agronomy.ts:279-334,1137-1196`; `chill-photoperiod.ts:31`); the UI displays them and never recomputes them.
- Day length and solar radiation are anchored to the calibrated weather location; the UI may show latitude as provenance but does not derive its own solar model.
- Daily solar radiation and temperature come from the weather engine; the UI cannot manufacture a radiation value when the record lacks one.
- Whether a light-sensitive crop can mature in-year, and whether a light-driven counterfactual exists, are engine and calibration questions; the UI reports what happened, not what might have.


## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No light card.** The Crop desk is a long scroll of catalog, guide, rotation, field conditions, pass planner, stand, performance, inputs, bins and records (`src/_astro/src/components/game/crop-desk.tsx:735-1343`); nothing groups day length, radiation, GDD and base temperature together.
  - **Solar radiation is silently dropped.** `solarMj` is in the protocol type and in the field observation, but no rendered component reads it (`view-model.ts:252-280`; `weather-card.tsx:71-158`).
  - **No gate reason.** A waiting stage is not explained anywhere, even though `photoperiodFactor` and `vernalizationFraction` are already in the observation (`observe-views.ts:2759-2767`).
  - **No stage ladder.** The only stage sighting is a chip; there is no reached/current/projected/locked model, no bracketed projected date and no anthesis marker to share with the flowering report.
  - **No planting preview.** The wizard lists soil temp, soil water and GDD only (`season-plan.ts:30-88`), so a sowing date cannot be explored before it is committed.
  - **Vernalization is engine-rich and UI-poor.** `vernalizationReadout` is projected but unread (`observe-views.ts:3316-3319`), and the winter-wheat requirement is fixed engine data (`agronomy.ts:274-276`).
  - **No crop compare.** Crop cards carry no base temperature, upper cutoff, photoperiod type or chilling requirement (`crop-desk.tsx:211-250`).
  - **No recap pairing.** The recap never connects a planting window to its settled outcome (`season-recap.ts:295-303`).
  - **No glossary support** for photoperiod, base temperature or upper cutoff; GDD and Vernalization exist (`src/_astro/src/game/glossary.ts:43,51`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
