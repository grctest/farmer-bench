# Warm-winter vernalization failure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine accrues chilling, persists it on the stand and holds jointing/heading until the requirement is met, but no dashboard surface shows the chilling bank, the requirement, the satisfied flag, warm-day skips, a projection or a recovery choice.

## What the prompt asks for

- See the chilling bank before committing to a winter crop: accrued hours, the crop requirement, the satisfied flag and days skipped as too warm.
- Understand the accrual rule: only nights in the cold band count, so a warm winter leaves the stand short even when GDD looks normal.
- See the gate bite: jointing and heading are blocked by the requirement, with a locked stage that says why.
- Know the haircut: the winter-survival reduction to yield potential and grade appears in the harvest preview, not only a document.
- Recover with a real outcome: replant or switch to spring and settle one honest cash result for the year.
- Hold uncertainty: a warm winter is a trend, not a certainty; the projection is an estimate with a range.
- Accessibility: keyboard path, `h` units and tabular figures, satisfied flag as word + icon, numeric meter readout, reduced motion, plain copy for "vernalization".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chilling bank: accrued / requirement / satisfied | no | partial | no | Engine persists `vernalizationHours` and computes the fraction (`agronomy.ts:1957-1962`, `crop-zones.ts:788-840`); the field row carries `vernalizationFraction` (`observe-views.ts:2759-2770`) but no `_astro` component reads it - only the glossary names vernalization (`glossary.ts:50-55`) |
| Requirement known before planting | no | partial | no | `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600` (`phenology.ts:134`) is applied at stage time (`:588-620`); the crop catalog only flags `vernalization_included` (`catalog/data/crops/winter_wheat.json:9`) |
| Cold-band accrual rule explained | no | no | no | `CHILLING_SOIL_TEMP_C = 7` and `WARM_NIGHT_CHILL_SHARE = 0.15` (`chill-photoperiod.ts:13-17`); no UI text explains them |
| Warm days skipped and shown | no | no | no | The warm-night share exists in `nightChillHoursForSoilTemp` (`chill-photoperiod.ts:26-29`); no projection carries a skipped-day count to the dashboard |
| Jointing/heading gate with a locked reason | partial | partial | no | `stageForStandGdd` returns `vegetative` for flowering/grain-fill/mature until satisfied (`phenology.ts:588-620`); the crop desk shows only the resulting stage word (`crop-desk.tsx:951-953,1115`) |
| Warm-winter alert | no | no | no | No component compares the chilling trend with the requirement; the weather card shows a plain daily low (`weather-card.tsx:76,125-130`) |
| Projection as estimate with range | no | no | no | No projection exists in the UI; `effectiveGddForDay` consumes the persisted counter (`phenology.ts:1056-1090`) without a forecast band |
| Harvest preview with the winter-survival haircut | no | no | no | `harvestReadiness` reads stage, GDD and moisture (`crop-plan.ts:292-350`); no winter-survival haircut is written by the engine at harvest (`crop-completion-harvest.ts`) |
| Recovery: replant or switch to spring | partial | partial | no | `plant_field` and `terminate_crop` are catalog actions (`action-catalog.ts:44-50,143-149`); there is no winter-specific recovery dialog or cost preview |
| Field stand card | partial | partial | no | `FieldStandCard` shows emergence, crust loss and a forecast band only (`field-stand-card.tsx:97-125`); it renders beside the crop desk (`crop-desk.tsx:1091`) |
| Accessibility: numeric meter, word + icon flag | partial | partial | no | No meter exists; stage is a text badge (`crop-desk.tsx:1115`) and `MetricGauge` is available but unused for chilling (`game-ui.tsx:45-82`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or record; no = absent.

## Gaps

- The chilling readout is published twice - `vernalizationFraction` on the field row (`observe-views.ts:2759-2770`) and a `VernalizationReadout` with `hours`, `requiredHours` and `shortfallHours` (`:617-635,3317`) - and the dashboard renders neither.
- A stalled stand shows "vegetative" with no reason, even though `stageForStandGdd` (`phenology.ts:588-620`) knows the gate is chilling.
- No warm-day count reaches the UI: the engine credits warm nights at 15% (`chill-photoperiod.ts:16-17`), but there is no per-day record a player can inspect.
- There is no projection or range, so the player cannot see "640 of 600, satisfied" or "520 of 600 at this pace".
- There is no warm-winter alert or recovery dialog; replant/switch are generic plant and terminate forms (`action-catalog.ts:44-50,143-149`) with no seed cost, window or expected-outcome preview.
- The harvest readiness card (`crop-plan.ts:292-350`) attributes nothing to winter chilling, and the engine writes no winter-survival haircut for the preview to show.
- Glossary help exists (`glossary.ts:50-55`) but nothing in the flow links to it at first use.

## Proposed UX

- **Winter crop card** on the Crop desk for any field with a vernalizing stand: `Chilling 520 / 600 h - not satisfied`, days counted, warm days skipped (`14 d too warm to count`), and the one-liner "Only nights below 7 °C soil temperature count".
- **Chilling meter:** a fill bar with a requirement line and a dotted projection segment (`at this pace: 545-590 h, may still be met if a cold spell comes`), plus the numeric readout as text.
- **Locked-stage badge:** on the stage ladder, "Jointing locked - needs 80 more chilling hours", replacing the bare `vegetative` word; the unlocked state swaps the badge for the reached stage.
- **Warm-winter alert** when the projection falls short: "This winter is running warm. At this pace the requirement may not be met", with the range and the two recovery verbs.
- **Recovery dialog:** Replant same crop or Switch to spring, each with seed cost, days left in the window and an expected outcome labelled as an estimate; a final confirmation names the money.
- **Harvest preview line:** "Winter survival: -12% yield potential" as its own row when the engine supplies it, never folded into a single yield number.
- **Empty state:** "No winter crop planted. Winter crops need cold nights before they can head in spring."
- **Primary flow:** plant winter wheat -> card appears with the bank -> a cold week ticks the count up -> a warm stretch shows skipped days and moves the projection down -> alert offers Wait / Replant / Switch -> confirm with cost -> the new stand starts a fresh clock -> harvest line attributes the outcome.

## Data and server needs

- Surface the existing field-row `vernalizationFraction` plus `vernalizationHours`, `requiredHours` and `shortfallHours` from `VernalizationReadout` (`observe-views.ts:617-635`) in `TurnContext.fields` or a crop desk view.
- Publish the stage-lock state and reason from `stageForStandGdd` (`phenology.ts:588-620`) so the UI never recomputes the gate.
- Add a bounded warm-day/skipped-day record for the current stand, or an engine-projected "days counted / days skipped" pair derived from the persisted counter and weather.
- Provide a chilling projection with a range from the forecast trend, or an explicit `unavailable` state when the forecast does not cover the remaining winter.
- If the winter-survival haircut is adopted, expose it on the harvest lot (a `winterSurvivalPct` or yield-potential line) and in the harvest preview.
- Replant/switch costs, seed availability and the spring window come from the plant and terminate previews, not from UI arithmetic.
- Keep the cold-band inputs (soil temperature, 7 °C band, 15% warm share) as engine labels the UI can quote in help text.

## Accessibility

- Chilling uses `h` and tabular figures everywhere; the meter always has a text value, never a bar alone.
- The satisfied flag is a word plus an icon ("satisfied - cold requirement met"), not a colour change.
- Skipped warm days are struck-through day marks with the words "too warm to count", so the meaning survives without motion.
- Reduced motion: the projection segment is static and the stage unlock is a text swap; no frost animation.
- Keyboard path: Crop desk -> field -> winter card -> projection -> recovery dialog -> confirm -> harvest preview, with focus returned to the field.
- First use of "vernalization" links to the glossary copy (`glossary.ts:50-55`).

## Player mental model and learnability

- **Prerequisites:** some crops are planted in autumn and harvested in summer, and winters vary.
- **Likely misconception:** a healthy green winter stand is on track - warmth is read as good when the crop actually needs cold.
- **First success:** watching the count rise on a genuinely cold week and the projection move, then seeing a locked stage explain itself.
- **Teaching order:** cold nights count -> requirement -> satisfied flag -> stage lock -> warm-winter projection -> recovery.
- **Safe practice:** practice mode with a guaranteed mild winter and a free switch, so the failure is seen once without ruin.

## Usability risks

- **Warm weather read as good for the crop** - prevention: the card frames chilling as "cold needed" and shows skipped warm days with a reason; recovery: the warm-winter alert.
- **The projection read as a certainty** - prevention: always a range plus "may still be met if a cold spell comes"; recovery: the projection updates each week.
- **A failed winter hidden until harvest** - prevention: the locked stage and alert appear well before the window closes; recovery: the recovery verbs stay on the card.
- **The haircut missed at harvest** - prevention: its own line in the harvest preview; recovery: the season summary attribution.

## Emotional experience and pacing

- **Before:** confidence - the crop is in and green.
- **During:** creeping doubt as the bank stalls through a mild stretch, then a decisive moment when the player chooses.
- **After:** resolve - "I cut my losses and it was right" or "I gambled on a cold snap and it paid", both honest.
- **Peak and ending:** the peak is the switch-or-wait choice; the ending is the harvest line. Remove the feeling of a trap: the bank and the verbs must always have been visible.

## Juice and feedback moments

- **Chilling hours tick up** (level 1): the meter advances and the count updates on a cold night; reduced motion: final count; sound: none.
- **Warm days skipped** (level 1): struck-through day markers with "too warm to count"; reduced motion: static; sound: none.
- **Stage unlocks** (level 3, milestone): the locked badge breaks into the reached badge on the ladder; reduced motion: static swap; sound: one soft thaw tone, opt-in.
- **Recovery confirm** (level 2): the old stand's card folds into the new stand's, with the cost line settling; reduced motion: immediate swap.

## Open questions

- Does a warm-winter failure teach better in practice mode or as a real risk in year two?
- Is "chilling hours" the right unit for students, or is a percent-of-requirement clearer?
- Should the projection be shown at all, given it may raise false hope?
- How do we avoid teaching "winter crops are a trap" when the failure is the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The winter card shows accrued chilling hours, the requirement and the satisfied flag before planting is committed.
- [ ] Warm days are visibly skipped and explained as not counting.
- [ ] A locked jointing or heading stage names the chilling gate and the hours remaining.
- [ ] The projection is an estimate with a range, or an honest unavailable state.
- [ ] The winter-survival haircut, when the engine supplies it, appears in the harvest preview and the final result.

## Core dependencies (out of scope)

- Chilling accrual from weather, the crop requirement and the vernalization gate are engine computation (`phenology.ts`, `crop-zones.ts`); the UI displays them.
- Whether the requirement blocks jointing and heading, and whether a winter-survival haircut reaches yield and grade, are engine behaviour.
- The cold-band definition and per-cell temperature are engine weather data.
- Replant and switch costs, seed availability and settlement are engine systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The chilling readout is published twice - `vernalizationFraction` on the field row (`observe-views.ts:2759-2770`) and a `VernalizationReadout` with `hours`, `requiredHours` and `shortfallHours` (`:617-635,3317`) - and the dashboard renders neither.
  - A stalled stand shows "vegetative" with no reason, even though `stageForStandGdd` (`phenology.ts:588-620`) knows the gate is chilling.
  - No warm-day count reaches the UI: the engine credits warm nights at 15% (`chill-photoperiod.ts:16-17`), but there is no per-day record a player can inspect.
  - There is no projection or range, so the player cannot see "640 of 600, satisfied" or "520 of 600 at this pace".
  - There is no warm-winter alert or recovery dialog; replant/switch are generic plant and terminate forms (`action-catalog.ts:44-50,143-149`) with no seed cost, window or expected-outcome preview.
  - The harvest readiness card (`crop-plan.ts:292-350`) attributes nothing to winter chilling, and the engine writes no winter-survival haircut for the preview to show.
  - Glossary help exists (`glossary.ts:50-55`) but nothing in the flow links to it at first use.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
