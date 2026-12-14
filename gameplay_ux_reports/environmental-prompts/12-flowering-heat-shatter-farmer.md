# Flowering heat and late-dryness shatter - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/12-flowering-heat-shatter-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine tracks hot flowering days, folds the heat factor into stand quality and settles shatter at harvest, and the journal surfaces a flowering-heat alert that can suggest irrigation, but the dashboard has no anthesis estimate with a range, heat outlook strip, shatter meter, harvest-priority trade-off or two-loss harvest summary.

## What the prompt asks for

- See the vulnerable stage coming: the predicted anthesis date from GDD - a range labelled an estimate - with the heat and dryness outlook beside it.
- Weigh the planting steer: a date change moves anthesis, and the preview shows whether it lands in or out of a hot window, with honest uncertainty and no promise.
- Understand two separate losses: heat at flowering cuts grain set; late dryness shatters ripe grain. Different causes, remedies and receipt lines.
- Act while it matters: irrigate if possible, prioritize the harvest window, or accept a reduced stand, each with its cost shown.
- Reconcile honestly at harvest and sale, attributing each loss to its event, and carry the lesson to next season without inventing a counterfactual.
- Provide a Flowering watch card, an anthesis marker on the stage ladder, heat/shatter alert cards, a planting-preview timeline and a harvest summary.
- Keep Manual heat-outlook forms and the AI field view brief, showing only the reads made and the deltas they produced.
- Never hide that the heat factor is stage-specific, that anthesis is an estimate, that shatter depends on dryness rather than heat, or that next season's planting is a different decision from this season's.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Anthesis estimate with a range | no | no | no | `predictedFloweringDay` is published per stand (`src/farmbench/engine/observe-views.ts:3259-3261`; typed `src/farmbench/engine/observe.ts:1131`) and no frontend module reads it; `predictedFloweringDayFor` exists in the engine (`src/farmbench/engine/phenology.ts:23-52`) |
| Heat outlook at flowering | no | partial | no | Seven-day `tMaxC` is projected (`src/_elysia/app/src/protocol.ts:1152-1161`; `observation.ts:1118-1135`) and only the Manual weather card renders it (`src/_astro/src/components/play/weather-card.tsx:116-134`); no heat band against the crop threshold (`src/farmbench/engine/timing-curves.ts:690-697`) |
| Heat-at-flowering loss tracked | partial | partial | partial | `evaluateCropKillGates` accrues `floweringHotDays` and returns `floweringHeatFactor` (`src/farmbench/engine/crop-kill-gates.ts:137-193,262-274`), applied to stand quality in `agronomy.ts:1813-1873,1972-1990`; the `crop:flowering_heat` alert posts after two hot days (`src/farmbench/engine/observe-alerts.ts:1264-1274`) and the heat alert can suggest irrigating (`src/_astro/src/game/suggestions.ts:74-95,175-193`); the AI cockpit shows only the log stream (`src/_astro/src/islands/AIScreen.tsx:806-819`) |
| Grain-set loss visible | no | no | no | The heat factor settles into `cumulativeQuality`; no card shows the percent or bushels lost, and the harvest `explain` block (`observe.ts:850-862`) does not itemize flowering heat |
| Shatter risk while drying | no | no | no | `shatterLossFactor` (`timing-curves.ts:720-729`) feeds the harvest explain limiter (`observe-views.ts:2567-2571`), and canola and dry-bean alerts fire past maturity (`observe-alerts.ts:1360-1400`); no live meter before the alert |
| Two losses kept separate | no | no | no | Harvest attribution is a heuristic over pest/alert records (`src/_astro/src/game/harvest-attribution.ts:8-9,241-291`); no engine two-line receipt exists in the dashboard |
| Harvest summary with attribution | partial | partial | no | The Crop desk lists lots with grade and moisture (`crop-desk.tsx:621-733`) and readiness reasons name moisture (`src/_astro/src/game/crop-plan.ts:338-351`); the settlement `explain` quality split is unread |
| Irrigate at flowering with cost | partial | partial | partial | The generic Irrigation pass wizard previews depth, volume, energy, cost and right (`src/_astro/src/components/game/irrigation-pass-wizard.tsx:243-349`); no flowering context and no expected reduction in heat exposure |
| Prioritise harvest with trade-off | partial | partial | partial | The generic harvest chore exists (`src/_astro/src/game/action-catalog.ts:135-143`); no shatter-saved versus unfilled-grain preview |
| Planting preview timeline | no | no | no | Planting is the generic crop season wizard (`src/_astro/src/components/game/crop-season-wizard.tsx:34-67`; `src/_astro/src/game/season-plan.ts:30-88`) |
| Empty state | no | no | no | No flowering surface exists to own one |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **No Flowering watch card.** The Crop desk never groups anthesis, heat outlook, dryness and shatter; the only flowering evidence is an alert sentence after the damage has begun (`observe-alerts.ts:1264-1274`).
- **Anthesis is published but invisible.** `predictedFloweringDay` sits on every stand observation unread, so the player cannot prepare before the fragile fortnight (`observe-views.ts:3259-3261`).
- **No stage ladder.** There is one stage chip (`src/_astro/src/game/crop-plan.ts:166-171`); no anthesis marker, no projected date, no estimate bracket.
- **The heat band is missing.** The seven-day temperatures exist but are never compared with the crop's flowering threshold, so a hot window is just warm weather (`protocol.ts:1152-1161`).
- **Grain-set loss is hidden in stand quality.** The factor changes `thermalQuality` (`agronomy.ts:1972-1990`) without a receipt; the harvest explain names shatter but not heat (`observe-views.ts:2546-2571`).
- **Shatter arrives as an alert, not a meter.** Canola and dry-bean warnings fire only once risk is already material (`observe-alerts.ts:1360-1400`).
- **The two losses are conflated.** One alert sentence says "heat/shatter yield loss applies", teaching the opposite of the prompt's core distinction (`observe-alerts.ts:1267-1271`).
- **No trade-off preview.** Harvest is a generic form; there is no "cut now: save 40 bu of shatter, give up 18 bu of fill" pair.
- **No glossary entries** for anthesis, grain set or shatter; "Harvest window" and "Moisture" are the closest (`src/_astro/src/game/glossary.ts:79,86`).

## Proposed UX

- **Flowering watch card (Crop desk, per field):** `Anthesis 20-24 Jun (estimate)` as a range, a seven-day heat strip with each day's band and a text description, the dryness index, and a shatter meter that only appears once the crop is drying. Four numbers maximum.
- **Stage ladder with anthesis marker:** the ladder from the light report, with the flowering stage highlighted and `estimated` on its date; the marker tightens as GDD accrues.
- **Planting preview timeline:** in the planting plan, `Sow 12 Apr -> Anthesis 20-24 Jun (est.) -> Harvest 4-8 Aug (est.)` with a forecast hot window shaded when one is known; if the crop is already emerged, the line says `Next season` instead of implying a rescue.
- **Heat alert card:** the hot day, the grain-set loss that followed as a percent and bushels, and two honest verbs - `Irrigate` (with cost and water charge previewed) and `Accept and harvest` - never a flashing red siren.
- **Shatter card:** the dryness level, standing bushels at risk, and a `Prioritise harvest` verb whose preview shows shatter exposure saved against yield not yet filled as a pair.
- **Harvest summary:** four receipt lines - `Grain set 82%`, `Heat at flowering -11 bu/ac`, `Shatter -6 bu/ac`, `Final 148 bu/ac · grade No. 2` - each attributed to its event and reconciled against the sale ticket.
- **Empty state:** `No flowering yet. The heat watch opens when the crop reaches stem extension.` with the crop guide link.
- **Primary flow:** Crop desk -> field -> Flowering watch -> read the anthesis range and heat strip -> open the planting preview to see a date shift slide the hot window off anthesis -> irrigate or accept -> harvest with the priority preview -> read the four-line summary -> sale ticket.

## Data and server needs

- Anthesis needs an engine range, not a point: use `predictedFloweringDayFor` (`phenology.ts:23-52`) plus the GDD uncertainty band already implied by the seeded forecast machinery, and publish `{lowDay, highDay, basis}` on the field observation.
- The heat outlook needs each weather day classified against the crop's flowering threshold from `FLOWERING_HEAT_RULES` (`timing-curves.ts:690-697`) with an uncertainty label - the seven days are already projected (`observation.ts:1118-1135`).
- Grain-set loss needs its own attributed line: `floweringHeatFactor`, hot-day count, and the bushel difference, computed from the same settlement helpers that produce `cumulativeQuality` (`agronomy.ts:1972-1990`), not re-derived in the UI.
- Shatter needs a live projection from moisture, days delayed and the crop curve (`timing-curves.ts:720-729`) before the alert fires, plus the standing bushels at risk.
- The harvest summary needs a two-loss receipt; the existing `explain` block already carries `shatter-loss` and the quality split (`observe-views.ts:2567-2576`; `observe.ts:850-862`), and the heat share needs a parallel limiter.
- The harvest-priority preview needs engine numbers: shatter saved versus unfilled grain for an earlier cut, through the existing `PreviewResult` envelope (`src/_elysia/app/src/protocol.ts:1240-1248`).
- Irrigate-at-flowering needs the expected reduction in heat exposure as an estimate with its inputs, not a UI promise.
- The planting timeline needs `projectedStages` for a candidate date (shared with the light report) and must not simulate GDD client-side.

## Accessibility

- Keyboard path: Crop desk -> stage ladder -> flowering card -> irrigate or harvest dialog -> confirm -> harvest summary; focus returns to the card that opened the dialog.
- Temperature, losses and bushels carry units and tabular figures; estimates (anthesis range, heat loss) are visually distinct from settled values and labelled `estimate`.
- Heat and shatter severities use icon plus text, never colour alone; every heat-strip day has a text description such as "Tue 34 °C, hot for flowering".
- Reduced motion: the grain-set loss count snaps to its value and the heat strip does not animate; `fb-rise` is gated by `prefers-reduced-motion` (`src/_astro/src/styles/global.css:216-219`).
- Plain 8th-grade copy; "anthesis" is explained as "flowering" on first use and added to the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows weather can hurt a crop at different times and that harvest timing matters; the Harvest window and Moisture entries (`glossary.ts:79,86`) are the vocabulary.
- **Likely misconception:** that heat and dryness are the same problem, or that a later harvest is always a bigger one. The two cards stay separate and the harvest trade-off is shown as a pair.
- **First success:** reading the anthesis range and moving a planting date in the preview to see the hot window slide off the flowering date.
- **Teaching order:** stage and anthesis -> heat at flowering -> grain-set loss -> late dryness -> shatter -> harvest trade-off -> reconciliation.
- **Safe practice:** the preview is free to change; Practice mode lets the player watch a heat event with no cash consequence, and the first heat alert teaches one number before any breakdown.

## Usability risks

- **The anthesis date is read as exact** - prevention: always a range labelled `estimated`; recovery: the stage ladder shows the actual stage when it arrives.
- **Heat loss and shatter loss are conflated** - prevention: separate cards and separate receipt lines; recovery: the harvest summary attributes each.
- **A planting-date fix is expected to rescue this season** - prevention: the preview says `Next season` once the crop is emerged; recovery: this season's cards offer irrigate or harvest.
- **Irrigation is assumed free** - prevention: the dialog shows cost and water charge before confirming; recovery: the ledger receipt after the pass.
- **The heat alert is dismissed as noise** - prevention: it names the stage, the hot days and the bushel estimate; recovery: the harvest summary repeats the attribution.

## Emotional experience and pacing

- **Before:** focused anticipation - the crop is healthy and the clock is running.
- **During:** a squeeze of tension when the heat outlook turns hot across the anthesis range, then relief or resolve once the decision is made.
- **After:** fairness - either "I irrigated and it helped" or "I accepted the loss and understood why" - both legible.
- **Peak and ending:** the peak is the hot day landing on or near flowering; the ending is the harvest summary. Remove dread: no flashing red, no implied inevitability.

## Juice and feedback moments

- **Anthesis estimate tightens** (level 1): the date range narrows as GDD accrues and the marker eases to it; reduced motion: final range only; sound: none.
- **Heat day lands at flowering** (level 2): the hot day chip fills, the grain-set meter drops to its settled value, and one journal line appears; reduced motion: 150 ms highlight on the meter; sound: one low warm tone, opt-in.
- **Harvest reconciliation** (level 2): the heat and shatter lines on the summary settle one after the other; reduced motion: both appear at once; sound: none.
- **Shatter warning** (level 1): the meter crosses into risk with a text label, not an alarm.

## Open questions

- Is a range on the anthesis date understandable without a stats lesson, or does a single date with an `estimate` label teach better?
- Should the heat alert interrupt the day, or wait for the next planning moment?
- Can a player learn the heat-versus-shatter distinction from the cards alone, or does it need a short guided walkthrough?
- Is there enough settled data for a season recap to compare planting windows honestly?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The anthesis estimate is shown as a range labelled as an estimate, never as a single certain date.
- [ ] Heat at flowering and late-dryness shatter appear as separate losses with separate causes and remedies.
- [ ] The harvest summary attributes each loss to its event and reconciles against final bushels and grade.
- [ ] Irrigation and harvest priority show cost and expected effect before confirmation.
- [ ] Forecast heat is presented with uncertainty, and an unavailable stage projection shows an honest unavailable state.

## Core dependencies (out of scope)

- Flowering stage identification, the stage-specific heat factor and the shatter curve are engine calibration (`src/farmbench/engine/crop-kill-gates.ts`; `timing-curves.ts:690-729`); the UI displays them and never recomputes them.
- Whether anthesis heat kill is applied to the stand and carried to harvest is engine behaviour (`agronomy.ts:1813-1873`); the UI reports the settled result.
- Grain heat thresholds and whether they are reachable on a given seed are engine and calibration questions; the UI must not invent a heat event to make the lesson land.
- Harvest yield and grade settlement remain engine authority (`src/farmbench/engine/crop-completion-harvest.ts`); the UI attributes, it does not calculate.


## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Flowering watch card.** The Crop desk never groups anthesis, heat outlook, dryness and shatter; the only flowering evidence is an alert sentence after the damage has begun (`observe-alerts.ts:1264-1274`).
  - **Anthesis is published but invisible.** `predictedFloweringDay` sits on every stand observation unread, so the player cannot prepare before the fragile fortnight (`observe-views.ts:3259-3261`).
  - **No stage ladder.** There is one stage chip (`src/_astro/src/game/crop-plan.ts:166-171`); no anthesis marker, no projected date, no estimate bracket.
  - **The heat band is missing.** The seven-day temperatures exist but are never compared with the crop's flowering threshold, so a hot window is just warm weather (`protocol.ts:1152-1161`).
  - **Grain-set loss is hidden in stand quality.** The factor changes `thermalQuality` (`agronomy.ts:1972-1990`) without a receipt; the harvest explain names shatter but not heat (`observe-views.ts:2546-2571`).
  - **Shatter arrives as an alert, not a meter.** Canola and dry-bean warnings fire only once risk is already material (`observe-alerts.ts:1360-1400`).
  - **The two losses are conflated.** One alert sentence says "heat/shatter yield loss applies", teaching the opposite of the prompt's core distinction (`observe-alerts.ts:1267-1271`).
  - **No trade-off preview.** Harvest is a generic form; there is no "cut now: save 40 bu of shatter, give up 18 bu of fill" pair.
  - **No glossary entries** for anthesis, grain set or shatter; "Harvest window" and "Moisture" are the closest (`src/_astro/src/game/glossary.ts:79,86`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
