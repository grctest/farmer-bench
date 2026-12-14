# Gray leaf spot - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-03-gray-leaf-spot.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - scouting, fungicide spraying and a pest desk exist, but nothing in the dashboard shows wetness hours, a fungicide window, the $30/acre-versus-18% trade-off or whether a spray landed in time.

## What the prompt asks for

- Make leaf-wetness conditions and canopy density readable as the driver of gray leaf spot pressure.
- Make the economic threshold and the 18% maximum loss understandable before the player spends $30/acre.
- Show a fungicide window and PHI, and make a mistimed spray a visible miss.
- Let resistance accumulate from repeated same-mode use.
- Make infection lower real corn yield/grade and follow the lot to the sale.
- Keep the 480 degree-day band honestly labelled advisory.
- Provide a weather-driven risk card, pressure gauge with advisory ghost, window strip, treatment compare, resistance meter and harvest attribution.
- Provide an Inbox wet-canopy alert, a plan-queue fungicide pass and a "forecast window closes in 2 days" suggestion.
- Keep every rejection specific and recoverable.
- Let the AI cockpit show wetness, pressure and the decision.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gray leaf spot chip on the corn field card | no | no | no | Field tiles carry id, crop and acres only (`farm-board.tsx:176-238`); `selected-entity.tsx:13-42` shows one summary line |
| Scout corn, read lesion/pressure context | yes | yes | no | `Scout a field` chore (`action-catalog.ts:116-124`); `scout_field` returns disease pressure, expected loss and epidemiology (`field-work.ts:960-1022`); the cockpit cannot act (`AIScreen.tsx`) |
| Disease profile: $30/acre, 65%, 18%, 480 DD, 12 h wetness | partial | no | no | Profile chips expose only name plus a `title` tooltip (`pest-desk.tsx:531-571`); the projection sends threshold and max loss only (`protocol.ts:986-998`) |
| 7-day wetness-hours strip and canopy density | no | partial | no | Manual has a generic weather card (`weather-card.tsx`); Guided has one weather line (`farm-summary.tsx:83-87`); `context.weather.days` carries temperature, rain and humidity but no leaf-wetness hours (`protocol.ts:1163-1166`, `observation.ts:1118-1138`) |
| Fungicide window strip (open/closing/closed/PHI) | no | no | no | No window projection exists for corn; `CROP_SPRAY_WINDOWS` covers only dry bean, barley and potato (`pests.ts:1250-1282`) |
| Spray with cost/window/PHI/resistance preview | partial | yes | no | `Spray a field` chore (`action-catalog.ts:106-115`); generic form and dry-run (`action-dialog.tsx:84-227`, `249-382`); PHI/REI gates (`application-constraints.ts:612-646`) |
| Pressure gauge with advisory ghost bar | partial | no | no | `ThresholdMeter` (`pest-desk.tsx:759-811`) over flat records (`pest-plan.ts:145-190`); the advisory band is a caption only (`pest-desk.tsx:377-394`) |
| Treatment compare (spray / rotate / wait) | partial | no | no | Triage wizard lists reported values (`pest-triage-wizard.tsx:278-337`); no rotation option |
| Resistance meter and mode history | partial | no | partial | `ResistanceHistory` (`pest-desk.tsx:717-729`, `859-930`); `resistanceAdvice` (`pest-plan.ts:405-413`); cockpit groups a `pest` domain only (`decision-trace.ts:14-17`) |
| Harvest attribution of disease loss | partial | no | no | `pest-desk.tsx:396-524`; the corn disease-pressure limiter is computed at harvest explain (`observe-views.ts:2630-2652`) but no frontend reads `yieldLimiters` |
| Humid-weather alert and window suggestion | partial | no | no | A generic leaf-wetness alert fires at infection pressure >= 0.5 (`observe-alerts.ts:1274-1284`); alerts are read-only text (`journal-panel.tsx:346-360`); no window suggestion |
| Sale price reflects settled grade | partial | no | no | Lots carry grade/moisture (`harvest-attribution.ts:104-162`); the sale itself is a generic market action |
| AI decision trace for the fungicide call | no | no | partial | `DecisionTracePanel` shows tool names and error codes only (`decision-trace-panel.tsx:163-238`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No field-card chip for gray leaf spot and no wetness-driven risk indicator anywhere; the map and selected-entity card show crop, stage and acres only.
- Leaf-wetness hours are computed in the engine (`leafWetnessHours`, `pests.ts:777-802`) and used in infection pressure (`pests.ts:869-902`), but the dashboard receives only raw weather values; no surface shows wetness hours, the 12-hour threshold or a canopy reading.
- No fungicide window for corn: `CROP_SPRAY_WINDOWS` has no corn entry (`pests.ts:1250-1282`), so the "window closes in 2 days" suggestion cannot be grounded today; the UI should say "no published window for corn" rather than invent one.
- The 480-degree-day band is shown only as a caption when a GDD field happens to be on the record; there is no progress bar and no advisory ghost against the pressure gauge.
- The pressure gauge usually lacks its threshold because the scout's `treatment` object is nested and record projection drops it (`records.ts:149-165`).
- `scout_field` returns `epidemiology` with degree days, share, wetness, economic threshold and treatment economics (`field-work-advisory.ts:116-288`), but the outcome banner shows only code and message (`outcome-banner.tsx:242-258`); the rest sits in flattened preview details (`preview-details.ts:17-63`) or the Inbox raw JSON.
- No treatment compare that shows $30/acre, 65% efficacy, 18% max loss and the resistance delta beside wait and a rotation option.
- No visible mode-rotation affordance; the resistance meter cannot see modes stored in nested spray effect data.
- The harvest explain block names a disease-pressure limiter for corn (`observe-views.ts:2637-2652`), but no component reads `yieldLimiters`, so the settled cause of a lower grade never reaches the player.
- No window-met/window-missed badge after a spray, so a mistimed pass is indistinguishable from a well-timed one.
- No gray-leaf-spot empty state, no alert subscription, no automation entry, and no "this is a disease, not a bug" primer.
- The AI cockpit has no wetness curve, pressure curve or spray-decision trace.

## Proposed UX

- **Weather-driven risk card** on the selected corn field card: a compact 7-day strip of wetness-hour bars (text hours under each bar), a canopy badge (open / closing / dense), and one plain sentence: "12+ wet hours favours infection". Status is a leaf-wetness glyph plus a word, never colour alone.
- **Gray leaf spot chip** in the same card with a status word (Low / Watch / Treat / Outbreak) and a mini pressure bar; clicking opens the **Disease drawer**.
- **Disease drawer** zones:
  - **Decide:** pressure gauge with threshold notch and an **Advisory** ghost bar for the 480-degree-day projection (hatched, "forecast - not a loss estimate"); a window strip with green open / amber closing / red closed-or-PHI and days remaining; a weather line; a stage note (vegetative through grain fill).
  - **Compare:** Spray ("$30/ac × acres", 65% efficacy, resistance +, PHI, rainfast hours), Rotate mode ("same cost, slower resistance"), Wait ("up to 18% loss at full pressure, re-scout in N days"). Each shows a projected pressure change and resistance segments; a "Why" expander shows preventable-loss cents and net benefit as an estimate.
  - **Review:** resistance meter with mode history, last spray day and window-met badge, and harvest attribution with estimated loss versus settled grade.
- **Window-met badge** after the spray: green "Applied inside the window" or amber "Applied late - protection reduced", repeated in the journal sentence.
- Add a **fungicide pass** plan-queue entry and an Inbox letter "Wet canopy - disease risk rising on Field 3" with Scout and Plan fungicide buttons.
- Add a **mode rotation** control in the spray form beside the product picker, showing which modes are already tired.
- Primary flow: field tile -> risk card -> chip -> drawer -> compare -> Spray/Rotate -> confirm with cost/window/PHI/resistance -> badge -> journal -> harvest attribution -> sale.

## Data and server needs

- `FieldDiseaseRiskView` per field: leaf-wetness hours for today and the 7-day outlook (projected by the engine, not recomputed in the client), the profile's wetness threshold, canopy susceptibility, degree days and share, pressure, economic threshold, stage window and window state.
- `FungicideWindowView`: window state, start/deadline days, days remaining, PHI, rainfast hours, and whether a corn window is published at all.
- `PestEconomicsView`: $30/acre, efficacy 65%, max loss 18%, preventable cents and net benefit as an estimate band.
- `ResistanceView`: factor, band, same-mode streak, mode list with counts and last day, from persisted spray state rather than flat records.
- `HarvestAttributionView`: the `disease-pressure` limiter with its magnitude and source, the estimated bushel equivalent, and the settled grade/quantity.
- Protocol: extend `PestDeskView`/`FieldPestView` (`protocol.ts:986-998`, `1127-1135`) and add a `diseaseRisk` block to the field view; add `SprayPreviewView` sections so nested economics survive preview instead of being flattened at depth 4 (`preview-details.ts`).
- Routes: `GET /api/sessions/:id/fields/:fieldId/disease-risk`, `GET /api/sessions/:id/fields/:fieldId/pests`, `GET /api/sessions/:id/lots/:lotId/attribution`.
- Do not derive wetness in `_astro` from `context.weather.days`: that would create a second epidemiology authority beside the engine's.

## Accessibility

- Keyboard path: field tile -> risk card -> chip -> drawer -> compare -> spray -> confirm; focus is trapped in the drawer and returns to the chip.
- The 7-day wetness strip is a table with day, hours and threshold columns for screen readers, plus a text summary ("3 of 7 days above 12 wet hours").
- The gauge uses `aria-valuetext` "Pressure 38 of 100, threshold 55, below threshold"; the advisory ghost is `aria-describedby` text, not a second unlabeled bar.
- The window strip is an ordered list of states with words, not three coloured blocks; PHI is a labelled number.
- Status uses icon + word + colour; reduced motion replaces bar growth with static values; sound is opt-in.
- Units are labelled (hours, $/acre, total $, days, %); tabular figures; no raw cents.

## Player mental model and learnability

- **Prerequisites:** the student can read a weather card and knows humidity affects a crop; they have scouted a field once.
- **Likely misconception:** "spraying any time protects the crop". The window strip shows open, closing and closed with the PHI zone, and a late spray is reported as late, so timing becomes visible before the $30/acre pass.
- **First success:** after a humid week, scout, read the wetness card, and spray inside the window with the window-met badge shown.
- **Teaching order:** wetness and canopy, the pressure gauge, the threshold, the window and PHI, then resistance and rotation.
- **Safe practice:** a mistimed spray is reported honestly with a partial-protection note, and every rejection keeps the form and the field unchanged.

## Usability risks

- **Spraying outside the infection window** - prevention: the window strip with days remaining and a warning in the confirm preview; recovery: "Applied late - protection reduced" with a re-spray option while inside PHI.
- **Confusing the advisory degree-day ghost with actual pressure** - prevention: the ghost is hatched and tagged Advisory; recovery: the settled pressure gauge is the only decision input and the summary says which is which.
- **Trust risk: two different pressures (forecast versus scout) and an estimate read as settled** - prevention: always pair the number with its basis ("forecast", "observed day 12", "settled grade"); recovery: the harvest card separates estimate and settled columns and links to the sale ticket.
- **Repeating one mode until efficacy collapses** - prevention: the resistance meter and third-pass warning appear before the next spray; recovery: the spray form offers a rotation-safe mode.
- **Assuming a buyer ignores the disease** - prevention: the lot card shows grade attribution before sale; recovery: the same discount appears at every outlet.

## Emotional experience and pacing

- **Before:** attention - a week of humidity, a closing canopy, and a lesion or two low in the stand.
- **During:** a weather-smart decision - read the strip, check the window, weigh $30/acre against 18% - kept calm at juice level 1.
- **After:** confidence when the window was met; honesty without shame when it was missed.
- **Peak and ending:** the window decision is the peak; the harvest attribution beside the settled grade is the ending. Remove the "you wasted money" sting: the copy names what the weather did, not what the player failed to do.

## Juice and feedback moments

- **Window met** (level 1): a green badge with days remaining confirms timing; reduced motion: static badge; sound: none.
- **Fungicide work order** (level 2): ledger line and journal post once; reduced motion: instant; sound: mist, opt-in.
- **Wetness strip** (level 1): bars grow through the week with text hour values; reduced motion: static values; sound: none.
- **Harvest attribution** (level 3, milestone): the estimated loss counts beside the settled grade and ends on the engine value; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Can a student infer "wet canopy favours infection" from the strip, or does it need a one-line primer?
- Should a mistimed spray be partially refundable, or is the loss the lesson?
- Is mode rotation understandable without a chemistry primer?
- Does a 7-day wetness strip change behaviour in one season, or is the window badge the real teacher?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see why the weather raises risk and decide without opening the raw payload.
- [ ] The preview shows $30/acre, window, PHI and resistance.
- [ ] A spray outside the window has an honest, visible outcome.
- [ ] The advisory band is never shown as money.
- [ ] Infection reaches lot grade/yield and every sale outlet.
- [ ] Resistance is visible before the next same-mode spray.
- [ ] Rejections are specific and recoverable.
- [ ] The AI cockpit shows wetness, pressure and the decision.

## Core dependencies (out of scope)

- Infection-pressure math, wetness thresholds, canopy and inoculum terms.
- The 480-degree-day band (advisory-only today) and the threshold formula.
- Whether a corn fungicide window rule should join `CROP_SPRAY_WINDOWS` (`pests.ts:1250-1282`).
- Resistance constants and settlement/harvest wiring for the disease-pressure limiter.
- Season scoring and the price simulation behind the final sale.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: field risk chips, crop-protection drawer, handling profile, planting preview, perennial hub fixes, weed screen, rotation timeline.
- **Still open** (this report's own Gaps):
  - No field-card chip for gray leaf spot and no wetness-driven risk indicator anywhere; the map and selected-entity card show crop, stage and acres only. - still open
  - Leaf-wetness hours are computed in the engine (`leafWetnessHours`, `pests.ts:777-802`) and used in infection pressure (`pests.ts:869-902`), but the dashboard receives only raw weather values; no surface shows wetness hours, the 12-hour threshold or a canopy reading. - still open
  - No fungicide window for corn: `CROP_SPRAY_WINDOWS` has no corn entry (`pests.ts:1250-1282`), so the "window closes in 2 days" suggestion cannot be grounded today; the UI should say "no published window for corn" rather than invent one. - still open
  - The 480-degree-day band is shown only as a caption when a GDD field happens to be on the record; there is no progress bar and no advisory ghost against the pressure gauge. - still open
  - The pressure gauge usually lacks its threshold because the scout's `treatment` object is nested and record projection drops it (`records.ts:149-165`). - still open
  - `scout_field` returns `epidemiology` with degree days, share, wetness, economic threshold and treatment economics (`field-work-advisory.ts:116-288`), but the outcome banner shows only code and message (`outcome-banner.tsx:242-258`); the rest sits in flattened preview details (`preview-details.ts:17-63`) or the Inbox raw JSON. - still open
  - No treatment compare that shows $30/acre, 65% efficacy, 18% max loss and the resistance delta beside wait and a rotation option. - still open
  - No visible mode-rotation affordance; the resistance meter cannot see modes stored in nested spray effect data. - still open
  - The harvest explain block names a disease-pressure limiter for corn (`observe-views.ts:2637-2652`), but no component reads `yieldLimiters`, so the settled cause of a lower grade never reaches the player. - still open
  - No window-met/window-missed badge after a spray, so a mistimed pass is indistinguishable from a well-timed one. - still open
  - No gray-leaf-spot empty state, no alert subscription, no automation entry, and no "this is a disease, not a bug" primer. - still open
  - The AI cockpit has no wetness curve, pressure curve or spray-decision trace. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
