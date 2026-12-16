# Heavy-rain crusting and the replant decision - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/01-heavy-rain-crusting-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk's Stand & replant card already shows emerged plants against a target gauge, crust loss and the engine's replant badge, and the planting form shows the soil-temperature gate and a trafficability warning, but the crust loss is never attributed to the rain day that caused it, the trigger has no threshold line, reason or cost comparison, Keep does not exist, and Replant is a hand-off to the generic plant form with no second-seed, labour, window or expected-stand quote.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/01-heavy-rain-crusting-farmer.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 227 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The field card shows recent rain, soil temperature and trafficability before planting | gap holds | gap: the field card shows soil temperature, but no recent-rain block (7-day band, last significant rain) and no trafficability reason for the planting decision; the observation publishes trafficable and soilTemperatureC but has no first-class field rain gauge, so an unplanted field has no crust-relevant rain history [assertion: Error: expect(locator).toBeVisible() failed] |
| A heavy-rain day after planting visibly reduces the emerged stand | gap holds | gap: the stand card shows only the current emerged count and crust-loss percentage - nothing names the rain day that caused the loss or keeps the stand before it; the crust loss never reaches the harvested population, so the thinned stand settles as if fully emerged (H-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The replant trigger is visible with its reason when it fires | gap holds | gap: the trigger is a "Replant recommended" badge with no threshold, target source, feasibility or cost comparison, and get_replant_advice has no guided chore; the stand flag also ignores current-day feasibility, so a late-season crust still advertises a replant (M-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| Replanting previews second seed, labour and the new window | gap holds | gap: Replant opens the generic plant form with only field_id prefilled; it quotes no second-seed cost, no machine or crew hours and no new planting window; the engine returns REPLANT_REQUIRED with a replantEconomics quote, but the replant flag is absent from the provider schema (H-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| The crust loss is reconciled in the harvest summary, not silently dropped | gap holds | gap: lot-level crust fields settle, but the Field performance attribution never reads them - the harvest explain names stand quality, not crust, so the loss becomes an unexplained yield number; no reconciliation exists between emerged stand and settled population (H-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the crust card or the replant dialog; the… | gap holds | gap: the Crop desk identifies the field by its raw engine id (F-001) and there is no crust card or replant dialog that names it [assertion: Error: the tool name "get_nutrient_status" must not appear] |
| The replant seed rate is bounded (seeds/ac, min-max-step) and defaulted from the… | gap holds | gap: seed_units is bounded only by min 0 and step 1 - no unit, no maximum and no default from the field's original planting rate - and there is no replant quote whose cost lines could carry labour or fuel units; the incident replant path also consumes a fixed REPLANT_SEED_UNITS of 100 kg instead of the booked rate (M-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| The replant dialog shows seed, labour, fuel, window and expected stand before Confirm,… | gap holds | gap: there is no replant dialog - the generic plant form quotes none of seed, labour, fuel, window or expected stand, and its receipt is the generic settlement ticket; the engine already computes replantEconomics (remaining GDD, expected yield, surviving stand fraction, replant cost) but the replant flag is not exposed (H-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled Replant states its reason in text; Escape closes the dialog and focus… | gap holds | gap: Replant renders on every stand row regardless of the verdict, is never disabled with a written reason, and there is no crust card to return focus to; the stand trigger ignores the current day, so the button cannot state that the replant window has closed (M-3) [assertion: Error: expect(locator).toBeHidden() failed] |
| A test names the behaviour: a heavy-rain day lowers the emerged stand, and the harvest… | gap holds | gap: the crust scenario cannot be driven from the UI, the stand card never shows before/after emergence, and the harvest summary has no crust reconciliation; the crust loss is applied to emerged-plants telemetry but never to populationFactor, so the harvested stand does not reflect it (H-2) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A field-card rain block before planting: recent rain, soil temperature and trafficability with its reason.
- A crust event after a post-planting heavy-rain day, with severity, emerged stand before/after and the loss in plants and percent.
- A population meter with the target, the replant trigger line and the reason the trigger did or did not fire.
- A replant decision that previews second seed, machine and labour hours, the new window and the expected stand, with Keep as an equally honest alternative.
- Harvest reconciliation: final population feeding yield, and the crust-attributed loss carried into the summary rather than dropped.
- A season recap that compares avoid, keep and replant outcomes.
- An empty state, and a replant work order that respects the crew and what it waits on.
- Brief Manual forms and AI cockpit calls with their deltas and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rain, soil temperature, trafficability before planting | partial | partial | no | Crop field chips show rain 24h/48h, soil temp, trafficability and soil water (`src/_astro/src/game/crop-plan.ts:76-131`; `components/game/crop-desk.tsx:1811-1859`); the plant form adds a 10 °C soil-temp gauge and a trafficability warning without the reason (`src/_astro/src/game/season-plan.ts:134-150,209-219`); the Field desk board shows the reason (`components/game/field-desk.tsx:1295-1299`) |
| Crust loss visible after rain | partial | no | no | `crustLossPct` chip (`crop-plan.ts:90-97`) and stand row (`components/game/field-stand-card.tsx:480-499`); `crustRain48hMm` is persisted (`src/farmbench/engine/agronomy.ts:1982`) but never projected, so no surface names the rain day |
| Population vs target with trigger line | partial | no | no | Gauge with a target marker and "Emerged X of Y target" (`field-stand-card.tsx:502-539`); `targetPlantsPerAcre` is projected (`src/farmbench/engine/observe-views.ts:3918-3920`); the `REPLANT_TRIGGERS` threshold (`src/farmbench/engine/timing-curves.ts:522-532`) is not |
| Trigger reason (fired or not) | no | partial | no | `get_replant_advice` returns trigger, target source, feasibility and ignored args (`src/farmbench/tools/registry/observability.ts:2734-2816`) but is not a curated chore (`src/_astro/src/game/action-catalog.ts` has no entry) |
| Replant cost and window preview | partial | partial | no | The button opens `plant` with only `field_id` pre-filled (`field-stand-card.tsx:595-611`); the plan then warns the field already carries a crop (`season-plan.ts:198-202`); `seed_units` is bounded only by `min: 0, step: 1` with no unit, max or default (`src/_astro/src/game/action-fields.ts:519-520`) |
| Keep the stand | no | no | no | No control and no recorded decision; `terminate_crop` is the only early stand-ending action (`action-catalog.ts:269-277`) |
| Harvest reconciliation | partial | no | no | Harvest lots carry `crustLossPct`, emerged and replant (`src/farmbench/engine/crop-completion-harvest.ts:1568-1575`); the performance card reads lots but `harvest-attribution.ts` never matches those keys (`components/game/crop-desk.tsx:1376-1395`); the explain block names stand quality, not crust (`observe-views.ts:3178-3182`) |
| Season recap avoid/keep/replant lesson | no | no | no | The recap has weather rows only (`src/_astro/src/game/season-recap.ts:350-415`) |
| Crew and queue for the replant | partial | partial | no | Plant binds `machine_id` and `operator` (`action-catalog.ts:154-163`); no replant offer shows the crew or a waiting reason |
| Empty state | no | n/a | n/a | The stand card says "No crop stand reported yet." (`field-stand-card.tsx:443-446`), not the no-crust-event state |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The crust event has no identity.** The loss percentage persists, but the rain total that caused it (`crustRain48hMm`) stays inside the engine, and the rain chips disappear the day the 24h/48h accumulators reset (`crop-plan.ts:78-88`).
- **Only canola gets a crust alert.** The one alert naming crust, stand baseline and replant floor is gated on canola, a below-gate seedbed and a deadline (`src/farmbench/engine/observe-alerts.ts:1476-1512`); corn, soybean, oats and barley get silence.
- **The trigger is a badge, not a comparison.** "Replant recommended" (`field-stand-card.tsx:463-467`) states a verdict without the threshold, the target source, the feasibility or the cost of either path.
- **The advice tool exists but the player cannot reach it.** `get_replant_advice` is a read-only observe tool with no guided chore, so the richest replant answer in the engine is buried in More tools.
- **Replant is presented as the only verb.** The button renders on every stand row regardless of the verdict (`field-stand-card.tsx:595-611`), and there is no Keep path to balance it.
- **The replant quote is generic.** The plant form quotes seed cost in its plan (`season-plan.ts:156-160`) but never the second-pass machine hours, crew hours, feasibility or expected stand.
- **The harvest story is severed.** Lot-level crust fields are settled, yet the Guided attribution path never reads them, so the spring loss becomes an unexplained yield number.
- **No decision is remembered.** Nothing records avoid, keep or replant, so the recap cannot compare them.

## Proposed UX

- **Stand block, one card on the Crop desk field card** (extend `FieldStandCard`, do not add a second panel): a population meter with the target tick and a second dashed marker for the replant threshold, then two number rows - `Emerged 18,400 of 26,000 target (71%)` and `Crust loss 18% · after 34 mm rain on day 112` - with the engine's verdict sentence beneath.
- **Trigger line with its reason.** Under the meter: `Below the 87,000/ac replant floor - replant window open until day 145` or `Above the floor - keeping is the cheaper path`. The words come from the projected trigger read, never from a client threshold.
- **Crust event card in the journal** the first time a post-planting heavy rain lowers emergence: severity chip (Light / Moderate / Severe), the rain mm and day, plants lost, and two buttons - `Keep this stand` and `Replant…`. Nothing auto-chooses and nothing flashes.
- **Keep** opens a one-line confirmation - `Keep 18,400 plants/ac? The expected crust loss is carried into yield and shown at harvest.` - records the decision, and posts a journal line `Kept North 40 at 18,400 plants/ac after 18% crust loss`.
- **Replant dialog** reuses the plant action with field, crop and seed rate pre-filled, and adds a quote block: seed units and cost, machine hours, crew hours, `Window: feasible through day 145` or `not feasible - the crop window closes day 145`, and `Expected stand after replant: 25,000 plants/ac (estimate)`. The two paths sit side by side as sentences, never as a recommended button.
- **Seed rate control** is `seeds/ac` with min, max, step and a unit chip, defaulted to the field's original rate; an out-of-band entry clamps on blur and states the band.
- **Harvest summary line** in the Field performance card when a lot carries crust fields: `Crust: 18% emergence loss on North 40 · kept` with a link back to the event.
- **Recap section `Stand decisions`:** one row per event with avoid / keep / replant, the rain mm, the settled outcome and the net cash effect, so the lesson is comparative rather than a score.
- **Empty state** on the stand block: `No crust events this season. Heavy rain after planting is the risk to watch.` with a link to the weather outlook.
- **Primary flow:** open the Crop desk -> notice the crust chip and the meter -> read the trigger reason -> open the journal crust card -> compare Keep and Replant -> confirm one -> read the receipt -> find the line again at harvest.

## Data and server needs

- Project `crustRain48hMm` (persisted at `agronomy.ts:1982`) and the rain day beside `crustLossPct` so the event can be attributed without client arithmetic.
- Project the trigger comparison `get_replant_advice` already computes - trigger boolean, threshold, target source, feasibility - into the field view, or curate the tool as a read-only guided check (`observability.ts:2734-2816`).
- Add a named `replantQuote` to the plant dry-run details: `seedUnits`, `seedCostCents`, `machineHours`, `crewHours`, `windowFeasible`, `expectedStandPerAcre`, each unit-bearing; the flattening in `src/_elysia/app/src/sessions/preview-details.ts:11-63` will otherwise turn nested cost blocks into dotted keys.
- Carry `crustLossPct`, `emergedPlantsPerAcre` and `replantRecommended` into a bounded crop projection; the generic record walk caps fields at 14 (`sessions/records.ts:165,217-232`), so the UI cannot rely on the record.
- Add a keep/avoid decision record and its outcome so the recap can compare paths.
- Keep `redactSeeds` unchanged; rain, stand and cost values are not seeds.

## Accessibility

- Keyboard path: Crop desk -> field conditions -> stand card -> `Replant…` -> dialog -> confirm; Escape closes and focus returns to the stand row, using the existing focus trap.
- The population meter is a native `progress` with `aria-valuetext="18,400 of 26,000 plants per acre, replant floor 87,000"`, so the trigger line is not colour-only.
- Severity is icon plus word (`Severe crust`), and every loss figure carries `plants/ac` or `%` with tabular figures.
- Reduced motion: the meter snaps to the final stand and the crust badge appears without animation.
- Plain copy: crust is "a hard surface cap that stops seedlings breaking through"; the trigger is "the stand level where the engine considers a replant worth pricing".

## Player mental model and learnability

- **Prerequisites:** seeds need soil contact, warmth and a soft surface to emerge; rain has already been taught as good.
- **Likely misconception:** rain is always good. The crust card breaks it with one attributed number: `this rain cost 18% of the stand`.
- **First success:** reading the meter and understanding why the trigger did or did not fire in one glance.
- **Teaching order:** rain -> crust -> emergence loss -> population vs target -> trigger -> replant cost -> harvest reconciliation.
- **Safe practice:** Practice mode; the first crust event is small, the replant is previewed and cancelable, and Keep is always available.

## Usability risks

- **The crust loss looks like a random yield drop later** - prevention: attribute it at the event and again in the harvest line; recovery: the field history lists each event with its rain and loss.
- **The trigger is read as an order** - prevention: the card always shows the comparison and never says "you must replant"; recovery: Keep records the choice and the season shows what it cost.
- **The replant bill is underestimated** - prevention: seed, machine and crew lines with the window in the dialog; recovery: the work-order receipt reconciles the actuals.
- **A missing assessment reads as zero stand** - prevention: `assessment pending - no count yet` in words, never a 0, and the next assessment day named; recovery: the event card keeps the last known stand.
- **Rain is read as certain** - prevention: every forecast row carries `est.`; recovery: the realized rain replaces it the next day.
- **Trust risk:** the expected stand after replant is a model - prevention: label it `estimate` and show the inputs (seed rate, establishment factor); recovery: the settled stand after the pass.

## Emotional experience and pacing

- **Before:** optimism - the field is planted and the forecast looked fine.
- **During:** a sting when the rain lands, then focus while reading the meter and the two costs.
- **After:** resolve - `I replanted and it paid` or `I kept it and I know why`.
- **Peak and ending:** the replant decision is the peak; the harvest line is the ending. Remove panic: no red flashing, no automatic choice, no shaming copy.

## Juice and feedback moments

- **Rain lands on the field** (level 2): the field tile gains a soft wet watermark and the crust badge appears; reduced motion: badge only; sound: a quiet rain bed, opt-in.
- **Population meter updates** (level 2): the bar eases to the new stand with the trigger line fixed; reduced motion: final value; sound: none.
- **Replant pass completes** (level 3, milestone only): the meter refills and the field thumbnail greens; reduced motion: final meter; sound: one engine pass, opt-in.

## Open questions

- Is the trigger clearest as a meter line, a card sentence, or both?
- Should the crust card appear on the rain day or after the emergence assessment settles?
- Does the yield effect need to be visible before harvest for the lesson to land, or is the harvest line enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows recent rain, soil temperature and trafficability before planting.
- [ ] A heavy-rain day after planting visibly reduces the emerged stand and names the rain day.
- [ ] The replant trigger is visible with its reason when it fires and when it does not.
- [ ] Replanting previews second seed, labour, the new window and the expected stand, and Keep is equally available.
- [ ] The crust loss is reconciled in the harvest summary, not silently dropped.
- [ ] No raw tool name, JSON or field id appears on the crust card or the replant dialog; the field is named.
- [ ] The seed rate is bounded (`seeds/ac`, min-max-step) and defaulted from the original planting; every cost line carries its unit.
- [ ] A disabled Replant states its reason in text; Escape closes the dialog and focus returns to the crust card.
- [ ] A test names the behaviour: a heavy-rain day lowers the emerged stand, and the harvest summary still reconciles the crust loss.

## Core dependencies (out of scope)

- Crusting emergence loss, stand factors and the replant trigger are engine calibration (`timing-curves.ts:522`, `crop-zones.ts:1872-1911`); the UI displays them.
- Daily weather generation and soil physics decide the rain and the crust; the UI attributes the event.
- Replant economics and settlement remain engine authority.
- Harvest yield settlement and the explain block remain engine authority; the UI attributes, it does not calculate.
