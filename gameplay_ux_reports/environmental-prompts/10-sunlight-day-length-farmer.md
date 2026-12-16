# Sunlight, day length and thermal time - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/10-sunlight-day-length-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. GDD progress and solar-driven weather exist, but day length, solar radiation, base temperature, photoperiod and vernalization are published yet invisible, and there is no stage ladder or planting projection.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/10-sunlight-day-length-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 254 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field card shows day length, solar radiation with an estimate label and band,… | gap holds | gap: dayLengthHours, solarMj, baseTempC and the per-stage GDD threshold are published (or reachable) but no card shows them - only a GDD percent hint and chip exist; get_climate, the tool the prompt names, exposes no day length, solar, GDD or base temperature (L-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| A locked stage names its gate (photoperiod or vernalization) with hours accrued and the… | gap holds | gap: there is no stage ladder with locked stages - photoperiod and vernalization appear only in the glossary, and the vernalization readout is dropped; the observation publishes winter-wheat vernalization and photoperiod numbers for every crop, including day-neutral ones (L-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| Changing the planting date updates the projected stage dates before the player confirms | gap holds | gap: the planting preview has no projected stage dates at all, so changing the date cannot update them; the stand does stamp a predictedFloweringDay from a fixed daily GDD, which is advisory and not weather-updated (stage 2) [assertion: Error: expect(locator).toBeVisible() failed] |
| An unavailable radiation forecast or stage projection shows an honest unavailable… | gap holds | gap: solar radiation is never rendered, so a missing radiation day has no unavailable state, and no stage projection exists to be unavailable; solar GDD scaling is passed only for long-day stands, so the published day-neutral sensitivity is unreachable (L-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The season recap reports settled outcomes and does not claim a counterfactual the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-10-s-cfdb6-ual-the-engine-did-not-run-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-015/environmental-prompts-10-s-cfdb6-ual-the-engine-did-not-run-/error-context.md) |
| No raw tool name, JSON or field id appears on the light card or plant dialog; fields… | gap holds | gap: the field is identified by the raw engine id F-001, and there is no light card that names fields and crops [assertion: Error: the tool name "get_nutrient_status" must not appear] |
| Day length is hours and minutes, radiation MJ/m² with a band, GDD degree-days - each… | gap holds | gap: day length, radiation in MJ/m² and GDD degree-days are not shown with units and estimate styling anywhere in the Guided Farm; GDD reads as a unitless percentage while the prompt asks for degree-days [assertion: Error: expect(locator).toBeVisible() failed] |
| The planting preview updates before Confirm and the receipt keeps the accepted… | gap holds | gap: the plant dialog shows no estimates or gate expectations, so the receipt cannot keep them; the only stamped projection is the advisory fixed-rate flowering day (stage 2) [assertion: Error: expect(locator).toBeVisible() failed] |
| A locked stage states its gate and requirement in text, and an unavailable projection… | gap holds | gap: no stage projection is rendered at all, so a missing one is never stated as unavailable; photoperiodFactor is capped or uncapped depending on the call site, so the published factor can disagree with the applied one (L-5) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: moving the planting date moves the projected anthesis off a… | gap holds | gap: there is no anthesis projection and no photoperiod gate badge to update in the plant dialog; the only sensitive crop cannot reach harvest in-year (L-1) and solar pacing never reaches a harvestable crop (L-2) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The season recap reports settled outcomes and does not claim a counterfactual the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.



### Notes

- The `Season recap` opens only once the session is `completed`; the final day settle takes ~18 s (measured through the API on a 1-day session), which is right at the 20 s expect timeout - the recap assertions time out, so give this wait a longer timeout instead of building a recap.
<!-- test-run-evidence:end -->

## What the prompt asks for

- One field card showing the pacemakers together: day length in hours, daily solar radiation, accumulated GDD against the next stage threshold, and the crop's base temperature and upper cutoff.
- A planting-date preview that projects stage dates from thermal time before the player commits.
- Photoperiod and vernalization gates shown as reasons a stage waits, never as a silent stall.
- Stage transitions tied to their consequences - harvest timing, quality, pest exposure - not just a label.
- Light and warmth kept distinct: day length is astronomical and exact, solar radiation is a forecast with a band, GDD is an accumulation from measured temperature.
- A season recap pairing each planting window with its settled outcome and never inventing a counterfactual.
- Gate badges ("Needs long days (14 h +)", "Needs chilling (640 / 900 h)"), a vernalization bank, a day-length ribbon across the year, and a stage ladder with estimated dates.
- An honest unavailable state when a projection or radiation record is missing, a 360 px layout with 44 px stage rows, and a plant dialog that updates before Confirm and keeps its estimates in the receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Day length in hours and a phrase | no | no | no | `observe-views.ts:3367-3368` publishes `dayLengthHours` and the latitude per field; no frontend module reads either |
| Solar radiation with an estimate band | partial | partial | partial | `protocol.ts:3185` carries `solarMj` per weather day; `weather-strip.tsx:37-64` renders temperature, rain and the temperature band only |
| GDD against the next stage threshold | partial | partial | partial | `field-desk.tsx:217-234` shows a percent or accrued/target; `field-desk.tsx:827-833` shows zone GDD; no per-stage thresholds |
| Base temperature and upper cutoff | no | no | no | `observe-views.ts:3376-3379` publishes `baseTempC` and `upperTempC`; neither is read in the dashboard |
| Photoperiod gate as a reason | no | no | no | `observe-views.ts:3384-3388` publishes `photoperiodFactor`; no gate reason or badge exists |
| Vernalization bank | partial | partial | no | `observe-views.ts:3938-3940` publishes hours, required and shortfall (`observe-views.ts:728-744`); the frontend never reads it; `glossary.ts:51-56` explains the term |
| Stage ladder with projected dates and locks | no | no | partial | `growth-stage.ts:1-85` maps one stage string onto a bar; the run timeline shows settled events, not projections |
| Planting preview with projected stage dates | partial | partial | no | `season-plan.ts:67-237` shows planting windows, the soil-temperature gate and rotation; no projected stage dates or gates |
| Compare crops by base temperature, photoperiod, chilling | partial | partial | no | `crop-desk.tsx:1078-1181` compares maturity offset, yield potential, disease resistance and seed cost only |
| Gate wait named in the journal | no | no | no | The only thermal alert is flowering heat (`observe-alerts.ts:1347-1359`); no gate-wait alert exists |
| Season recap pairing planting window with outcome | no | no | no | `season-recap.ts:355-415` reports rain, regime and heat dome; no thermal-time or planting-window rows |
| Honest unavailable states | partial | partial | partial | `weather-strip.tsx:50-53` prints "band n/p"; `season-plan.ts:127-133` says the insurance deadline is not published |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The field already publishes `dayLengthHours`, `latitudeDeg`, `baseTempC`, `upperTempC`, `vernalizationFraction` and `photoperiodFactor` (`observe-views.ts:3364-3399`), and no dashboard module reads any of them.
- `solarMj` is in every weather day (`protocol.ts:3185`), but `DayCell` renders only tMax/tMin, rain, the temperature band and the estimate word (`weather-strip.tsx:37-64`); there is no solar band at all.
- GDD is a percent in a hint row (`field-desk.tsx:217-234`) and a chip (`crop-plan.ts:111-119`); the stage ladder that would give it meaning does not exist, and `growth-stage.ts` only buckets the stage string.
- The vernalization readout with hours, requirement, shortfall and basis (`observe-views.ts:728-744,3938-3940`) is dropped; a winter crop that stalls has no explanation on screen.
- The planting preview (`season-plan.ts:67-237`) defers varieties to the form ("ranked list returns with the plant form", line 151-155) and has no projected anthesis or maturity dates, so a date cannot be judged before committing.
- The compare surface has no base temperature, upper cutoff, photoperiod type or chilling requirement columns (`crop-desk.tsx:1078-1181`).
- No gate badges, no warm-winter warning, and no upper-cutoff reveal; the glossary defines GDD and vernalization (`glossary.ts:43-57`) but not photoperiod or anthesis.
- GDD figures are unitless percentages in the hint and zone board (`field-desk.tsx:221,832`), while the prompt asks for degree-days on every readout.

## Proposed UX

- Add a **Light & thermal time** card to the Crop desk field view, four numbers only: day length `14 h 32 min`, solar radiation `18.4 MJ/m2` with a 7-day band, `420 / 900 GDD` to the next stage, and the base temperature on the GDD scale.
- **Day-length ribbon:** a year strip of sunrise-to-sunset length by month with today marked; the ribbon is labelled "exact" while the radiation line beside it is labelled "forecast".
- **Gate badges:** a locked stage shows "Needs long days (14 h +)" or "Needs chilling (640 / 900 h)" with hours accrued, never a bare grey lock.
- **Vernalization bank:** a fill meter of hours accrued, the crop requirement, days counted and days skipped because they were outside the cold band, with one explainer line.
- **Stage ladder:** each stage with name, status (reached, current, projected, locked) and a bracketed projected date when it is an estimate; clicking a locked stage opens the gate detail.
- **Planting preview:** in the plant dialog, a sow -> anthesis -> harvest timeline for the chosen date, the gates expected at flowering, and a warning when the date cannot finish in the season; the latest viable date is highlighted, not silently enforced.
- **Primary flow:** Office -> Crops -> pick a field -> Light & thermal time -> read GDD and any gate -> "Plant this field" -> change the date -> watch the projected anthesis move off a short-day window -> Confirm -> receipt repeats the accepted estimates and gates.
- **Compare:** two crops or varieties side by side with base temperature, upper cutoff, photoperiod type and chilling requirement.
- **Progressive disclosure:** day length, radiation and GDD first; the preview and ladder early; the vernalization bank and compare at the first winter crop; the upper cutoff only when a crop first loses hours to it.

## Data and server needs

- Type and surface the already-published field keys `dayLengthHours`, `latitudeDeg`, `baseTempC`, `upperTempC`, `vernalizationFraction`, `photoperiodFactor`, `standGddAccrued` and `gddFraction` (`observe-views.ts:3364-3399`).
- Publish per-stage GDD thresholds and projected stage dates from the phenology engine, plus the gate reason (photoperiod or vernalization) with accrued hours and requirement; the vernalization readout is already projected (`observe-views.ts:3938-3940`).
- Add solar-radiation bands to the weather-day projection beside the temperature band (`protocol.ts:3170-3199`); the point value already exists.
- Expose photoperiod type, chilling requirement, base temperature and upper cutoff on the crop catalog for the compare view.
- Day length and solar radiation stay anchored to the calibrated weather location; the UI shows latitude as provenance and never derives its own solar model.

## Accessibility

- Keyboard path: Weather ribbon -> Crop desk card -> stage ladder -> gate detail -> plant dialog -> Confirm.
- Day length is hours and minutes plus a phrase ("long day"), never a dial only; radiation and GDD carry `MJ/m2` and degree-day units with tabular figures.
- Gate states use icon plus text, and a locked stage is announced as "locked, needs 640 of 900 chilling hours"; the radiation band is named as an estimate.
- At 360 px the ribbon becomes a labelled month list and the stage ladder scrolls vertically with 44 px rows; no horizontal overflow.
- Reduced motion: the ribbon sweep and the GDD count-up snap to their final values.

## Player mental model and learnability

- **Prerequisites:** the student knows plants need warmth and light, that seasons change, and that crops grow at different speeds.
- **Likely misconception:** that calendar days are development - a March-planted and an April-planted crop are not one stage apart. A second is that warmer is always faster; the upper cutoff is revealed when it first bites.
- **First success:** changing a planting date in the preview and watching the projected flowering date move off a too-short day.
- **Teaching order:** day length (exact) -> solar radiation (band) -> GDD -> base temperature -> photoperiod gate -> vernalization gate, each taught on the crop already planted.
- **Safe practice:** Practice mode where the preview is free to change; planting is the only commitment and the preview never mutates state.

## Usability risks

- **GDD read as a countdown to harvest** - prevention: the stage ladder shows each threshold, not one total; recovery: opening a stage shows what it waits on.
- **The radiation forecast read as exact** - prevention: every radiation number in the planning view carries a band and an estimate label; recovery: the 7-day table.
- **A stalled stage blamed on bugs or bad seed** - prevention: the gate badge names the reason and the requirement; recovery: the gate detail links the crop requirement and the accrued hours.
- **A chilling shortfall treated as a heat problem** - prevention: the vernalization bank counts only days in the cold band and says so; recovery: the warm-winter warning offers the replant or switch decision.
- **A missing radiation day read as zero energy** - prevention: "radiation not recorded for this day" in the row; recovery: the neighbouring days in the band.

## Emotional experience and pacing

- **Before:** quiet curiosity - the year is a clock and the player is learning to read it.
- **During:** absorbed planning as dates move in the preview and gates light up, with small setbacks when a warm week stalls the chill bank.
- **After:** the satisfaction of a stage landing near its projected date, or the fair disappointment of a late planting.
- **Peak and ending:** the peak is the first gate unlocking on the day the player planned for; the ending is the recap pairing a planting window with its outcome. Remove the spreadsheet feeling: no more than four numbers on the card at once.

## Juice and feedback moments

- **Day-length ribbon sweeps to today** (level 1): the marker eases along the year strip and the hours text ticks; reduced motion: marker jumps to today with final text; sound: none.
- **Stage transition** (level 2): the stage chip flips from projected to reached, the GDD thermometer settles, and one journal line slides in; reduced motion: chip and number swap with a 150 ms highlight; sound: one soft chime, opt-in.
- **Gate unlocks** (level 2): the locked chip breaks into the reached chip and the reason line becomes "chilling satisfied"; reduced motion: static swap; sound: none.
- **GDD count-up** (level 2): the day's degree-days add to the total, skippable by input and always ending on the settled value.

## Open questions

- Is day length better as a ribbon across the year or a clock per day, for a student who has never thought about latitude?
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
- [ ] No raw tool name, JSON or field id appears on the light card or plant dialog; fields and crops are named.
- [ ] Day length is hours and minutes, radiation `MJ/m2` with a band, GDD degree-days - each unit-labelled, estimates distinct from settled.
- [ ] The planting preview updates before Confirm and the receipt keeps the accepted estimates and gate expectations.
- [ ] A test names the behaviour: moving the planting date moves projected anthesis off a short-day window and the gate badge updates.

## Core dependencies (out of scope)

- Day length, GDD, base temperature, upper cutoff, photoperiod and vernalization are computed by the agronomy and phenology engine; the UI displays them and never recomputes them.
- Day length and solar radiation are anchored to the calibrated weather location; the UI may show the latitude as provenance but does not derive its own solar model.
- Daily solar radiation and temperature come from the weather engine; the UI cannot manufacture a radiation value when the record lacks one.
- Whether a light-sensitive crop can mature in-year, and whether a light-driven counterfactual exists, are engine and calibration questions; the UI reports what happened, not what might have.
