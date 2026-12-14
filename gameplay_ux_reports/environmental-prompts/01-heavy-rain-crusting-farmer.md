# Heavy-rain crusting and the replant decision - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/01-heavy-rain-crusting-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk already shows crust loss, emerged plants, the engine's replant flag and an estimate-labelled forecast band, but there is no population meter against target with the trigger line, no crust event card that attributes the loss to a rain day, and the Replant button drops the player into the generic plant form with no second-seed, labour or window preview.

## What the prompt asks for

- A field-card rain block before planting: recent rain, soil temperature and trafficability with its reason.
- A crust event after a post-planting heavy-rain day, showing severity, emerged stand before/after and the loss in plants and percent.
- A population meter with the target, the replant trigger line and the reason the trigger did or did not fire.
- A replant decision that previews second seed, machine and labour hours, the new window and the expected stand - with a Keep-stand alternative that is equally honest.
- Harvest reconciliation: final population feeding yield, with the crust-attributed loss carried into the summary.
- A season recap that compares avoid, keep and replant outcomes.
- An empty state, and a replant work order that respects the crew.
- Brief Manual forms and AI cockpit calls with deltas.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rain, soil temp, trafficability before planting | partial | partial | partial | `cropPlan` prints soil-temp and trafficable warnings (`src/_astro/src/game/season-plan.ts:44-93`); the HUD shows only today's high/low/rain (`farm-summary.tsx:83-89`); the 7-day `weather.days` array is already in the payload (`observation.ts:1118-1139`) but unrendered in Guided Farm |
| Crust loss visible after rain | partial | no | no | Stress chip (`crop-plan.ts:90-97`) and stand-card crust row (`field-stand-card.tsx:217-236`) read `crustLossPct` (`observe-views.ts:3235-3237`); nothing ties the number to the rain day that caused it |
| Population vs target with trigger line | partial | no | no | Emerged plants are shown (`field-stand-card.tsx:207-216`); `targetPlantsPerAcre` is projected (`observe-views.ts:3297-3300`) but no frontend reads it; the trigger appears only as a badge (`field-stand-card.tsx:200-204`) |
| Trigger reason (fired / did not) | no | no | no | `get_replant_advice` returns trigger, feasibility, target source and ignored args (`src/farmbench/tools/registry/observability.ts:2744-2820`); it is not a curated chore (`action-catalog.ts`) and its reason never reaches a card |
| Replant cost and window preview | partial | partial | no | The stand card opens generic `plant` with only `field_id` pre-filled (`field-stand-card.tsx:241-257`); `cropPlan` then warns the field already carries a crop (`season-plan.ts:71-75`); dry-run exists for field_work (`registry.ts:218-230`) but no replant-specific seed/labour/window lines are surfaced |
| Keep the stand | no | no | no | No control and no recorded decision |
| Harvest reconciliation | partial | no | no | Harvest lots carry `crustLossPct`, emerged and replant (`crop-completion-harvest.ts:1440-1447`); `FieldPerformanceCard` only attributes pest/loss factors from records (`harvest-attribution.ts:174-311`) and never reads those lot fields |
| Season recap lesson | no | no | no | `buildSeasonRecap` composes summary, money, score and decision counts only (`season-recap.ts:295-303`) |
| Crew/queue for replant | partial | partial | no | Planting binds machine and operator in the tool contract (`field-work.ts:294-295`); no replant offer shows the crew or what it waits on |
| Empty state | no | n/a | n/a | No crust surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The stand surface lives in the wrong room.** `FieldStandCard` is mounted inside the Crop desk (`crop-desk.tsx:1091`), while the prompt's field card is the Field desk, which only renders records, live scalars, agronomy hints and quick actions (`field-desk.tsx:345-399`).
- **The trigger is a verdict without a comparison.** A destructive badge says "Replant recommended" (`field-stand-card.tsx:200-204`); there is no meter, no trigger line and no "keeping is cheaper" state.
- **Replant is a dead-end hand-off.** The button promises a replant but opens the plain plant form, where the guided plan warns the field is occupied (`season-plan.ts:71-75`) and no line shows the second seed bill, crew hours or the remaining window.
- **The crust event has no identity.** Rain 24h and 48h only appear as chips while above zero (`crop-plan.ts:76-88`), so the day after the rain the evidence of the event quietly disappears while the crust loss remains.
- **The harvest receipt drops the stand story.** Lot-level crust fields are settled by the engine but the Guided Farm's attribution path does not read them, so the loss that was visible in spring vanishes at harvest.
- **No keep/avoid decision is remembered.** Nothing in the journal or recap records what the player chose, so the recap cannot teach which choice paid.

## Proposed UX

- **One shared Weather strip** at the top of the Guided Farm HUD: today's row plus an expandable 7-day list built from `weather.days`, each day an icon, high/low, mm and an `estimate` tag. This single addition serves crusting, rainfall regime, erosion, nitrogen, spatial rain and flood prompts; no new panel per prompt.
- **Stand block on the field card** (Field desk detail and Crop desk stand card share it): a population meter with the target tick, the trigger line and a crust badge. Two rows of honest numbers - `Emerged 94,000 / Target 118,000 plants/ac` and `Crust loss 18% (heavy rain day 112)` - with the engine's reason sentence under them.
- **Crust event card** in the journal the first time a post-planting heavy rain lowers emergence: severity chip (Light / Moderate / Heavy from the crust percent), the rain mm and day, plants lost, and two buttons - `Keep this stand` and `Replant…`. Nothing auto-chooses.
- **Keep** opens a one-line confirmation that records the decision and its expected cost, then posts a journal entry `Kept North 40 at 94,000 plants/ac after 18% crust loss`.
- **Replant dialog** reuses the plant action but pre-fills field, crop and seed rate and adds a three-line quote - seed units and cost, machine hours, crew hours - plus `Window: replant feasible / not feasible` from the engine and `Expected stand after replant`. The dialog compares the two paths in a sentence, never a recommended button.
- **Harvest summary line** in `FieldPerformanceCard`: when a harvest lot carries crust fields, add `Crust: 18% emergence loss on North 40` with a link back to the event.
- **Recap section** `Weather and stand decisions`: one row per event with avoid / keep / replant and the settled outcome.
- **Empty state** on the stand block: `No crust events this season. Heavy rain after planting is the risk to watch.` with a link to the Weather strip.

## Data and server needs

- Project the trigger comparison the tool already computes - `replantFeasible`, `targetSource`, trigger boolean - into the field view, or curate `get_replant_advice` as a read-only Guided Farm action so the card can cite the engine rather than re-derive a threshold.
- Make the replant quote legible in `PreviewResult.details` (`protocol.ts:1240-1248`): the flattening in `preview-details.ts` turns nested cost blocks into dotted keys, so a named `replantQuote` (seedUnits, seedCostCents, machineHours, crewHours, feasible) is worth adding to the plant dry-run.
- Carry `crustLossPct`, `emergedPlantsPerAcre` and `replantRecommended` from the harvest lot into the bounded crop desk projection; the engine writes them at `crop-completion-harvest.ts:1440-1447`, but the record walk caps fields at 14 (`records.ts:126-165`) so the UI cannot rely on the generic record.
- `WeatherDayView` (`protocol.ts:1152-1161`) has no uncertainty field; either add a band per day or keep the client-side `estimate` tag. The 3-day `forecastOutlook` bands exist only inside today's weather (`observe-views.ts:1860-1884`), not on the 7-day array generated in `observation.ts:1118-1139`.
- Keep `redactSeeds` unchanged (`observation.ts:69`); rain, stand and cost values are not seeds.

## Accessibility

- Keyboard path: farm map field -> Field desk -> stand row -> `Replant…` -> dialog -> confirm; focus returns to the stand row. Use the existing `useFocusTrap` for the dialog.
- The population meter is a real `progress` element with `aria-valuetext="94,000 of 118,000 plants per acre; replant line at 87,000"`, not a coloured bar.
- Severity is icon plus word (`Heavy crust`), never colour alone; rain and loss use tabular figures and `mm` / `plants/ac` units everywhere.
- Reduced motion: the meter snaps to the final stand and the rain badge appears without animation (`global.css:216-231` handles the fb classes).
- Plain copy: "crust" is explained as "a hard surface cap that stops seedlings breaking through".

## Player mental model and learnability

- **Prerequisites:** seeds need soil contact, warmth and a soft surface to emerge; the player already knows rain wets soil.
- **Likely misconception:** rain is always good. The crust card exists to break that with one number: `this rain cost 18% of the stand`.
- **First success:** reading the meter and understanding why the trigger did or did not fire, in one glance.
- **Teaching order:** rain -> crust -> emergence loss -> population vs target -> trigger -> replant cost -> harvest reconciliation.
- **Safe practice:** Practice mode, with the first crust event small, the replant previewed and cancelable, and Keep available as the cheaper path.

## Usability risks

- **The crust loss looks like a random yield drop at harvest** - prevention: name the event at the time and again in the harvest line; recovery: the field history lists each event with its rain and loss.
- **The trigger is read as an order** - prevention: the card always shows the comparison (cost of replant versus expected gain) and never "you must replant"; recovery: Keep records the choice and the season shows what it cost.
- **The replant bill is underestimated** - prevention: seed, machine and crew lines in the dialog with the new window; recovery: the work-order receipt reconciles the actuals.
- **Rain is read as certain** - prevention: every forecast row carries `estimate`; recovery: the realized rain chip replaces it the next day.

## Emotional experience and pacing

- **Before:** optimism - the field is planted and the forecast looked fine.
- **During:** a sting when the crust badge appears, then focus while reading the meter and the two costs.
- **After:** resolve - either `I replanted and it paid` or `I kept it and I know why`.
- **Peak and ending:** the replant decision is the peak; the harvest line is the ending. Remove panic: no red flashing, no automatic choice, no shaming copy.

## Juice and feedback moments

- **Rain lands on the field** (level 2): the field tile in the map gains a soft wet watermark and the crust badge appears; reduced motion: badge only; sound: a quiet rain bed, opt-in.
- **Population meter settles** (level 2): the emerged bar eases to its new value with the trigger line fixed; reduced motion: final value; sound: none.
- **Replant pass completes** (level 3, milestone only): the meter refills and the field tile greens; reduced motion: final meter; sound: one engine pass, opt-in.

## Open questions

- Is the trigger clearest as a meter line, a card sentence, or both?
- Should the crust card appear on the rain day or after the emergence assessment has settled?
- Does the yield effect need to be visible before harvest for the lesson to land, or is the harvest line enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows recent rain, soil temperature and trafficability before planting.
- [ ] A heavy-rain day after planting visibly reduces the emerged stand and names the rain day.
- [ ] The replant trigger is visible with its reason when it fires and when it does not.
- [ ] Replanting previews second seed, labour and the new window, and Keep is an equally available path.
- [ ] The crust loss is reconciled in the harvest summary, not silently dropped.

## Core dependencies (out of scope)

- Crusting emergence loss, stand factors and the replant trigger are engine calibration; the UI displays them.
- Daily weather generation and soil physics decide the rain event and the crust; the UI attributes it.
- Replant economics and zone-level replant settlement (`replantEconomics`, `replantZone` in `crop-zones.ts`) remain engine authority.
- Harvest yield settlement remains engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The stand surface lives in the wrong room.** `FieldStandCard` is mounted inside the Crop desk (`crop-desk.tsx:1091`), while the prompt's field card is the Field desk, which only renders records, live scalars, agronomy hints and quick actions (`field-desk.tsx:345-399`).
  - **The trigger is a verdict without a comparison.** A destructive badge says "Replant recommended" (`field-stand-card.tsx:200-204`); there is no meter, no trigger line and no "keeping is cheaper" state.
  - **Replant is a dead-end hand-off.** The button promises a replant but opens the plain plant form, where the guided plan warns the field is occupied (`season-plan.ts:71-75`) and no line shows the second seed bill, crew hours or the remaining window.
  - **The crust event has no identity.** Rain 24h and 48h only appear as chips while above zero (`crop-plan.ts:76-88`), so the day after the rain the evidence of the event quietly disappears while the crust loss remains.
  - **The harvest receipt drops the stand story.** Lot-level crust fields are settled by the engine but the Guided Farm's attribution path does not read them, so the loss that was visible in spring vanishes at harvest.
  - **No keep/avoid decision is remembered.** Nothing in the journal or recap records what the player chose, so the recap cannot teach which choice paid.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: `FieldStandCard` and its Crop desk mount exist (`crop-desk.tsx`), the Field desk still has no stand card (`field-desk.tsx`), and `WeatherStrip` is now mounted in `farm-summary.tsx:282`.
