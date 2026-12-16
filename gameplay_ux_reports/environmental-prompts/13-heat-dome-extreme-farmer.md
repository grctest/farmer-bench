# Heat dome and extreme heat - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/13-heat-dome-extreme-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Weather strip reports whether the dome is armed, the hot-day streak and the trigger temperature, and the season recap and Disaster desk echo it, but there is no outlook with odds or a magnitude band, no day-by-day arming tracker, no attributed impact report and no preparation dialog.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/13-heat-dome-extreme-farmer.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 262 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The dome outlook shows the trigger band, the return interval and the magnitude band as… | gap holds | gap: the strip shows one trigger temperature and the arming state - no trigger band, no return interval, no magnitude band and no probability range labelled an estimate; the 1-in-6 figure is an arming rate, not the realized dome rate, which is unpublished (HD-04), the declared 35 C trigger is hidden by default (HD-09), and severity bands never scale the applied loss (HD-03) [assertion: Error: expect(locator).toContainText(expected) failed] |
| The arming tracker shows consecutive hot days toward the trigger every day of a hot… | gap holds | gap: the arming state is one sentence with a hot-streak count - there are no day chips, no days remaining beside the forecast, and no per-day tracker; consecutive qualifying nights stack duplicate dome records (HD-02), there is no watch/warning stage and the multi-day window is not in the briefing (HD-10), and the streak cannot cross the year boundary (HD-11) [assertion: Error: expect(locator).toContainText(expected) failed] |
| The impact report names each affected entity and attributes its loss to the settled band | gap holds | gap: there is no impact report - no affected field, herd or crew is listed with a loss attributed to the settled band; the dome uplift is published but never applied to weather (HD-01), the severity band never scales the flowering-only loss (HD-03), and the livestock/apiary bands have no consumer (HD-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| A season without a dome is reported honestly, with the preparation's residual value | gap holds | gap: no no-dome outcome is reported, and preparation's residual readiness value is never shown; the profit lens is a synthetic crop-yield proxy that never arms a dome (HD-14) [assertion: Error: expect(locator).toBeVisible() failed] |
| Compound events name every contributing hazard rather than crediting the dome alone | gap holds | gap: the compound factor is a bare multiplier on the event card - the contributing hazards are never named; the compound notice id is phase-less and can trip the notice-uniqueness invariant (HD-05), compoundLossFactor is first-match rather than maximum (HD-12), and zoned stands receive no compound factor at all [assertion: Error: expect(locator).toBeVisible() failed] |
| Preparing for the dome ends in an in-dialog receipt with the fields prepared, the cost… | gap holds | gap: there is no preparation dialog and no in-dialog receipt with fields, cost and readiness before -> after; no preparation state exists, so the no-fire residual has nothing to report [assertion: Error: expect(locator).toBeVisible() failed] |
| The preparation dialog uses field and stock pickers with readable labels, no raw id… | gap holds | gap: no preparation dialog exists, so there are no field or stock pickers and no bounded unit-labelled steppers defaulted to current need [assertion: Error: expect(locator).toBeVisible() failed] |
| A preparation option that cannot be used is disabled with its reason written out, never… | gap holds | gap: no preparation options are rendered, so an unusable one cannot be shown disabled with a written reason [assertion: Error: expect(locator).toBeVisible() failed] |
| The outlook's probability is a range labelled an estimate everywhere it appears, and… | gap holds | gap: the outlook has no probability range, and a missing heat-dome value is omitted from the chip rather than reading "not published" beside it; the realized rate is below and not the published 1-in-6 (HD-04), the armed flag uses a different extreme-pack fallback from the engine (HD-08), and the outlook echoes fields from expired event records (HD-13) [assertion: Error: expect(locator).toContainText(expected) failed] |
| The heat card at 360 px has no horizontal overflow, the dialog is axe serious/critical… | gap holds | gap: there is no heat card and no preparation dialog - nothing to axe-check, and no Escape path back to the card; the dome chip lives inside the Run details popover instead of on the Crop desk [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: no dome this season still shows the preparation's residual… | gap holds | gap: preparation and its receipt do not exist, so residual readiness after a no-dome season cannot be shown; no dome-versus-baseline profit delta is measured (HD-14) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A dome outlook with the trigger band, the return interval and the magnitude band as a probability range, all labelled an estimate.
- Planting and work windows staged against that outlook, with the uncertainty explicit.
- An arming tracker that counts consecutive hot days toward the trigger every day, so the event is never a surprise.
- An impact report that maps the magnitude band to named effects on development, flowering and yield, lists each affected field, herd or crew and attributes its loss.
- Compound handling: both hazards named and the combined effect shown without pretending to a precise multiplier.
- A season recap with the dome cost and a verdict on whether planning around it paid.
- Preparation for shade and stock water with cost and expected benefit as estimates, plus a harvest-advance option with its trade-off.
- An honest no-fire outcome that reports the preparation's residual readiness instead of a silent waste.
- An in-dialog preparation receipt, bounded unit-labelled steppers defaulted to current need, and disabled options that keep their reason visible.
- A keyboard path, text range plus severity word for every band, °C tabular figures, reduced motion, 360 px one column and an axe-clean dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dome armed state and hot-day streak | partial | partial | partial | The chip reads "heat dome armed/not armed · hot streak n/5" (`weather-strip.tsx:115-127`) from `heatDome` (`observe-views.ts:2317-2322`) |
| Trigger band | partial | partial | partial | Only the single trigger °C is shown (`weather-strip.tsx:123-125`); the 30-34 °C band exists in `events.ts:524-527,547-559` but is not published |
| Return interval or annual odds | no | no | no | `heat_dome` carries `annual_probability: 0.1667` in `events.json`, and no projection or component reads it |
| Magnitude band with a probability range | no | no | no | The adjacent "heat spike 5% · +5-9°C" chip is a different hazard (`weather-strip.tsx:128-136`; `observe-views.ts:662-664`) |
| Arming tracker as day chips | partial | no | no | One text chip only, with no day-by-day chips and no forecast band beside it (`weather-strip.tsx:118-122`) |
| Impact report with losses per entity | partial | no | no | The Disaster event card lists affected systems and days active (`disaster-desk.tsx:66-155`); nothing attributes a dome loss to a field or herd |
| Preparation dialog for shade and water | no | no | no | Only the generic irrigate action exists (`action-catalog.ts:250-258`); no shade action is in the catalog |
| Harvest advance with the dome trade-off | partial | partial | no | The generic harvest action (`action-catalog.ts:260-268`) has no dome exposure preview |
| Warning that offers a heat action | partial | no | no | `suggestions.ts:180-192` turns a heat alert into "Protect the crop from heat" with the irrigate action |
| Season recap dome line | partial | no | no | `season-recap.ts:365,402-412` shows armed/not armed and the streak; no cost and no planning verdict |
| Compound event naming | partial | no | no | The compound factor is a hint on the event card (`disaster-desk.tsx:85`); the contributing hazards are not named |
| Estimate labelling of the probability | no | no | no | Trigger and spike values render as plain numbers (`weather-strip.tsx:123-136`) |
| Honest no-fire residual readiness | no | no | no | No preparation state exists to be residual |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The Heat dome chip is the whole Guided Farm outlook, and it sits inside the "Run details" popover rather than on the Crop desk (`farm-summary.tsx:265-368`).
- `heatDomeTriggerBand()` already returns `minC`, `maxC` and `requiredHotDays` (`events.ts:547-559`); `projectWeatherView` publishes only `triggerTempC` and `requiredHotDays` (`observe-views.ts:2317-2322`).
- No component reads the catalog's annual probability, so the return-interval explainer has nothing to explain.
- The arming tracker is a sentence; `hotDayStreak` counts up but the remaining days and the forecast hot days are never shown together (`weather-strip.tsx:118-122`).
- No magnitude band exists in the projection, so no impact band can be displayed honestly.
- The Disaster desk is reachable only through the Office dialog (`office-dialog.tsx:260`), and its card does not name the dome's magnitude or per-entity effects.
- The stand outlook publishes `frostDamagePct`, `hailDamagePct`, `infectionPressure` and `floweringHotDays` (`observe-views.ts:3865-3876`), but nothing publishes a heat-dome damage figure and the harvest attribution only accepts pest, disease, weed, wildlife or alert records (`harvest-attribution.ts:8`).
- The heat warning is a one-line suggestion with a generic irrigate verb (`suggestions.ts:180-192`); there is no shade, stock-water or crew-safety preparation.
- The irrigation wizard previews volume, energy and cost (`irrigation-pass-wizard.tsx:320-419`); it has no heat-exposure effect and no estimate of what the pass buys.
- No in-dialog receipt for a heat preparation, no readiness before -> after, and no residual value after a no-fire season.
- The recap's weather block has no event cost row (`season-recap.ts:355-413`); the disaster aid pool is the only money echo (`disaster-desk.tsx:262-284`).

## Proposed UX

- Add one **Extreme heat** card to the Crop desk (not the Run details popover) with three stacked layers: outlook, arming, impact.
- **Outlook row:** `Heat dome possible · trigger 30-34 °C for 5+ hot days · about 1 in 6 seasons (estimate)` with a magnitude band `Mild to severe · effects scale with the band` and a one-line return-interval explainer beside the number.
- **Arming tracker:** five day chips, filled for each hot day, with `3 of 5 hot days · if the next 2 are hot the dome arms` and the 7-day forecast band beside each chip; the chips fill without pulse under reduced motion.
- **Impact report:** after the event, one row per affected field, herd or crew with the band applied and a settled loss (`North 40 · severe band · 8% stand loss`), plus a compound note naming each other hazard with its own event id.
- **Preparation dialog** from the card: field picker by name and acres, shade stock picker (`Shade cloth · 2 rolls · covers 3 ac`), water source picker (`South creek tank · connected`), and bounded steppers with units defaulted to the herd's current need; a final receipt shows fields prepared, cost posted and readiness before -> after with "Do another" and "Done".
- **Disabled options stay listed:** `no water source connected` and `shade already deployed here` with the missing step linked, never silently dropped.
- **No-fire receipt:** `The hot streak ended at 3 days. Preparation was not wasted - shade stays ready for the next dome`, with the readiness value repeated.
- **Harvest advance** from the harvest card shows `harvest now: 92% of yield · wait: dome band may cost 12-30%` and asks for confirmation.
- **Primary flow:** Crop desk -> Extreme heat -> read outlook and arming -> Prepare (shade/water) -> preview -> Confirm -> receipt -> after the event, Impact report -> season recap.
- **Progressive disclosure:** the plain sentence and one impact line first; the arming tracker and preparation verbs early; planting shading and harvest advance mid game; the compound note and cross-season recap later; the exact threshold as a band first, a number after one arming cycle.

## Data and server needs

- Publish `heatDome.triggerBandC` (`minC`, `maxC`) and `heatDome.returnIntervalYears` from the events catalog in the weather projection (`observe-views.ts:2317-2322`).
- Publish a magnitude band (id, label, probability range, per-effect ranges) and the arming forecast hot days; both are engine/calibration values, not UI arithmetic.
- Publish per-entity dome impact rows with event id, entity ref, band and settled loss, so the impact report and harvest attribution can share one record.
- Publish compound contributions as event ids on the active event state (the compound factor already exists at `disaster-desk.tsx:85`).
- Publish preparation readiness (shade stock, water source connection, stock water capacity) and its residual value after the season.
- Keep all probabilities in the payload as ranges with an `estimate` basis, so the UI never invents an odds number.

## Accessibility

- Keyboard path: Crop desk -> Extreme heat -> outlook -> arming chips -> Prepare -> field/stock/water -> steppers -> Review -> Confirm -> receipt -> Impact report.
- Every band reads as a text range plus a severity word (`30-34 °C`, `mild to severe`); colour is never the only carrier, and the chips use shape plus number.
- Temperatures use °C with tabular figures; probabilities read `about 1 in 6` beside any percent, and return-interval and magnitude have one-line tooltips.
- Reduced motion: chips fill in place, the impact numbers snap to their settled values, and the armed badge gets a 200 ms highlight instead of a wave.
- At 360 px the card, chips and dialog are one column with 44 px targets and no horizontal overflow; the dialog's accessible name matches "Prepare for extreme heat", and capacity and cost changes are announced in words, not only as a bar.
- Escape returns focus to the Extreme heat card; axe serious/critical clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** heat hurts crops, animals and people, and some seasons are hotter than others.
- **Likely misconception:** that a 1-in-6 event is due this year, or that any hot spell is already a dome; the return-interval line and the arming chips correct both.
- **First success:** watching the chips fill and understanding exactly why the dome did or did not fire.
- **Teaching order:** outlook -> arming -> impact on one entity -> preparation -> compound note -> recap.
- **Safe practice:** a practice run with a guaranteed dome so the whole arc is seen once without risking a real season.

## Usability risks

- **The return interval is read as a countdown** - prevention: the explainer sits beside the number and the copy says "about 1 in 6 seasons"; recovery: the recap lists the seasons drawn so far.
- **Preparation is skipped because the dome "probably won't happen"** - prevention: the card puts the upper-band impact cost beside the preparation cost; recovery: the no-fire receipt shows the residual readiness.
- **The magnitude band is read as a precise forecast** - prevention: always a range with an estimate tag, never a single peak temperature; recovery: the impact report uses settled values.
- **Compound loss is credited to the dome alone** - prevention: the impact report names every contributing hazard; recovery: the journal keeps each event on its own line.
- **A disabled preparation option looks like a missing feature** - prevention: it stays listed with its reason written out; recovery: the card links to the missing step.

## Emotional experience and pacing

- **Before:** a low rumble of anticipation - something big may be coming, and there is time.
- **During:** rising attention as the chips fill, then a sharp, fair hit when the impact lands.
- **After:** exhausted but informed - the report is readable and the loss is explained.
- **Peak and ending:** the peak is the day the dome arms; the ending is the impact report. Remove spectacle: no screen shake, no klaxons and no fake drama for a probabilistic event.

## Juice and feedback moments

- **Arming chip fills** (level 2): one chip settles with a small warm glow and the days-remaining text ticks down; reduced motion: chip and text swap; sound: none.
- **Dome arms** (level 3): one wide amber wave crosses the card once and the event badge appears; reduced motion: badge with a 200 ms highlight; sound: one low sustained note, opt-in.
- **Impact report settles** (level 2): each entity's loss line appears in order; reduced motion: all lines at once; sound: none.
- **Season recap** (level 1): the dome cost line and the planning verdict appear quietly.

## Open questions

- Does a rare event teach better through a guaranteed practice dome or through waiting for a real one?
- Should the arming tracker be visible all summer, or only once the outlook says the dome is possible?
- How does a player judge whether preparation was worth it when the dome never fires?
- Is the return-interval concept worth teaching in the first year at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The outlook shows the trigger band, the return interval and the magnitude band as a probability range labelled an estimate.
- [ ] The arming tracker shows consecutive hot days toward the trigger every day of a hot streak.
- [ ] The impact report names each affected entity and attributes its loss to the settled band.
- [ ] A season without a dome is reported honestly with the preparation's residual value.
- [ ] Compound events name every contributing hazard rather than crediting the dome alone.
- [ ] Preparing ends in an in-dialog receipt with fields prepared, cost posted, readiness before -> after and "Do another".
- [ ] The preparation dialog uses field and stock pickers with readable labels and bounded unit-labelled steppers.
- [ ] An unusable preparation option is disabled with its reason written out, never silently missing.
- [ ] Missing values read "not published", never zero.
- [ ] The card at 360 px has no horizontal overflow, the dialog is axe serious/critical clean, and Escape returns focus to the card.
- [ ] A test names the behaviour: no dome this season still shows the preparation's residual readiness on the receipt.

## Core dependencies (out of scope)

- Whether the dome arms, its magnitude band and its annual probability are engine and calibration decisions; the UI displays them and never recomputes them.
- Compounding with overlapping events is engine behaviour; the UI may show the components but must not invent a multiplier.
- Whether the regime injects the dome's multi-day temperatures into daily weather is engine behaviour; the UI must not draw a dome the weather did not produce.
- Disaster assistance and settlement are engine authority; the UI reports what settled.
