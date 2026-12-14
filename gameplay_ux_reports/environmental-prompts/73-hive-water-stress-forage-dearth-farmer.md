# Hive water stress and forage dearth - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine tracks a per-colony water reserve, draws it every tick, applies health and nectar stress, prices and idempotently charges a haul, and publishes reserve, stress, forage index and bloom calendar; but the dashboard has no apiary surface, so the water card, gauge, dearth badge, haul dialog and season comparison never reach the player, and the only signal is an inbox alert.

## What the prompt asks for

- The reserve per hive: litres, the daily draw and days of cover.
- A reserve that actually falls with the draw each day, not a display number.
- Stress made legible: a dry colony in dearth shows its health and nectar penalties with the factor explained.
- An honest refill: restore the reserve once, charge real money, repeatable under a unique id.
- A comparison: the season shows a hot dry stretch with and without watering.
- Dearth respected: the state comes from the bloom calendar and the card says so.
- Alerts at three days of cover and when stress begins.
- Honest labels: days of cover is an estimate, stress is `unavailable` if not published, and a full reserve disables hauling.
- Accessibility: numeric gauge with a text state, units on litres and cents, stress as icon plus word plus factor, dearth in words, reduced motion, keyboard path.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card per hive: reserve, draw, days of cover, stress | no | partial | partial | The projection computes `waterL`, `waterStressed` and `forageDearth` (`apiary-quality.ts:1222-1263`) and `get_apiary_quality` returns reserve and stress (`foundation.ts:757-878`); no component renders it and the apiary desk is untyped (`protocol.ts:936`) |
| Reserve falls with the draw each day | partial | yes | yes | `consumeColonyWater` draws 1 L per tick (`bees.ts:82-91,128-139`) in the apiary tick (`bees.ts:1304-1345`); the only player signal is the water alert (`bees.ts:875-884`) |
| Stress legibility: health and nectar penalties explained | no | partial | partial | Constants 0.5 health per tick and 0.5 nectar factor (`bees.ts:86-89`); the alert names reserve only, never the factor or the loss |
| Refill once, cost real money, repeatable under a unique id | no | yes | partial | `manageBeesWater` caps at 300 L, charges 2 cents/L and uses a per-colony/day idempotency key (`bees.ts:160-164`, `registry-livestock-bees-actions.ts:434-556`); it is a tool only |
| Dearth badge from the bloom calendar | partial | partial | partial | `bloomBonusForField` explains dearth rations (`apiary-quality.ts:844-894`); `bloomCalendar` is projected per colony (`observe-views.ts:3814-3824`); the starvation alert fires (`bees.ts:956-965`) but no badge exists |
| Season comparison: watered versus unwatered | no | no | no | No counterfactual is published; the recap only sums terminal apiary value (`season-recap.ts:149`) |
| Alerts at 3 days of cover and when stress begins | partial | partial | no | The alert fires only when reserve is under one tick (`bees.ts:142-150,875-884`); days of cover is not computed for colonies |
| Accessibility and plain-language help | no | partial | no | No apiary UI; the glossary has no dearth, nectar or colony-water entry (`glossary.ts`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- The apiary desk view is typed `unknown` (`protocol.ts:936`) and no frontend component consumes it; the only `desks.apiary` reader is the neighbours desk, for market contracts (`neighbours-desk.tsx:285-290,630-660`).
- Colony records reach the Animals desk as generic records, but `entityFor` in `record-context.ts:16-34` has no apiary branch, so a colony record shows no live reserve or stress.
- Days of cover does not exist for colonies: the projection gives litres and a boolean, while the draw is 1 L per tick (about 4 L/day at four phases) and the default reserve is 4 L (`bees.ts:82-91`). Only livestock reserves compute cover days (`livestock-reserves.ts:300-405`).
- The dearth badge is missing: `forageDearthTicks`, `forageDearth` and the bloom calendar exist in projections but are never shown with "no nectar sources in bloom" or an estimated days-remaining.
- The haul is invisible in Guided Farm: no dialog, no cents-per-litre preview, no days-of-cover-after, no disabled state at full reserve. The engine caps the new reserve at 300 L but still charges for litres that overflow (`registry-livestock-bees-actions.ts:443-444,523-524`).
- The alert threshold is "reserve below one tick", not "three days of cover", and it does not distinguish heat from dearth in its wording.
- No season chart separates water stress from disease or dearth, and no watered-versus-unwatered comparison exists.
- Stress is published in projections but not typed to the UI, so even an honest `unavailable` state cannot be shown.

## Proposed UX

- **Apiary desk Water card:** one row per hive - `Hive A-1 · 4 L · draw 4 L/day · about 1 day of cover · Stressed`. A tank gauge with a numeric litres label and a text state, never just a fill level. The stress chip reads `Stressed (nectar x0.5, health -0.5/tick)` with an icon and a one-time explainer.
- **Dearth badge:** `Dearth - no nectar sources in bloom · bloom calendar says 12 more days` with a leaf icon. The calendar strip shows the next bloom window, so dearth is explained as a calendar fact, not a mystery.
- **Haul dialog:** a litres control capped at `300 L`, `2 cents/L`, `Total $6.00`, and `After: 300 L - about 75 days of cover`. At full reserve the action is disabled with `Reserve is full: hauling would waste money.` Confirming posts one receipt line; the id comes from the dialog so a double click cannot double charge.
- **Colony card:** health, nectar factor, water reserve and the last water event, with water stress named as a cause beside disease and mites.
- **Season chart:** honey and colony health against hot days and hauls; if the engine publishes no counterfactual, show the actual hauls and stress days as a labelled summary rather than a simulated "without water" line.
- **Progressive disclosure:** the Apiary desk lists hives with a one-line status; one hive expands to the water card, dearth badge and haul verb. No wall of gauges.
- **Empty state:** `No water events yet. Hot weather will start the draw.`
- **Primary flow:** notice the gauge falling and the dearth badge -> open the haul dialog -> see litres, cost and cover after -> confirm -> watch the stress chip clear -> plan the repeat through the dearth.

## Data and server needs

- Replace `apiary?: unknown` in `DeskViews` (`protocol.ts:936`) with a typed `ApiaryDeskView`: per colony `colonyId`, `waterL`, `waterStressed`, `drawLPerDay`, `daysOfCover`, `haulCapL`, `centsPerLitre`, `dearth {active, ticks, daysRemaining, bloomActive, nextBloomDay}`, `forageIndex`, `healthPct`, `nectarFactor` and `lastWaterEvent`.
- Project `colonyWaterObservation` (`bees.ts:142-151`), `apiaryObservationProjection` (`apiary-quality.ts:1222-1263`) and `bloomCalendar` (`observe-views.ts:3814-3824`) into that view; they exist in the engine but are untyped or unread.
- Compute `daysOfCover` in the engine from the current draw and publish it as an estimate, not in the UI.
- Add `manage_bees action:water` to `action-catalog.ts` with a hive picker and a haul dialog; return the idempotency key from the dialog and show the receipt (`registry-livestock-bees-actions.ts:487-556`).
- Add a full-reserve refusal with the reason in the tool, so the disabled state is engine truth rather than a UI guess.
- Raise the cover alert at three days rather than one tick, and include the heat/dearth context in the message (`bees.ts:875-884,956-965`).
- For the season comparison, require an engine-published counterfactual; otherwise show hauls, stress days and the settled apiary value only.
- Allowlist the new keys in the observation projection so all modes read the same values.

## Accessibility

- The tank gauge carries a numeric litres label and a text state, not just a fill level.
- Units are explicit: `L`, `L/day`, `cents/L`, `$`, and days for cover.
- Stress is icon plus word plus factor value; dearth is explained in words, not only a badge colour.
- Reduced motion: the gauge snaps to values and the stress chip flips without shimmer (`global.css:216-219`).
- Keyboard path: Water card -> Haul -> confirm, with focus restored and `Escape` closing.

## Player mental model and learnability

- **Prerequisites:** bees drink water, especially in heat; a colony can run dry; drought means less nectar.
- **Likely misconception:** "bees get all the water they need from nectar." In a dearth there is little nectar and cooling demand rises - the draw and the dearth badge together explain why.
- **First success:** haul water during a hot dearth and watch the stress chip clear.
- **Teaching order:** reserve -> draw -> days of cover -> stress -> refill cost -> dearth.
- **Safe practice:** practice mode with a cheap first haul and the actual outcome shown beside the stress days.

## Usability risks

- **Trust risk: days of cover looks exact** - prevention: label it an estimate from the current draw; recovery: the gauge and the estimate update as the draw changes.
- **Wasting money on a full reserve** - prevention: the haul is disabled at full with the reason; recovery: no charge is posted.
- **Refill repeated accidentally** - prevention: one haul per confirm with a unique id; recovery: the receipt lists each haul.
- **Stress blamed on disease when it is water** - prevention: the colony card names water stress; recovery: the season chart separates causes.

## Emotional experience and pacing

- **Before:** care and a little worry in the heat.
- **During:** a simple, physical act - hauling water - with a clear cost.
- **After:** relief when the colony recovers; a fair accounting when the drought wins.
- **Peak and ending:** the peak is the first day after a haul when the stress clears; the ending is the season summary. Remove the feeling that water is decorative.

## Juice and feedback moments

- **Reserve refills** (level 2): the tank fills to the new level and the stress chip eases; reduced motion: final level; sound: water pour, opt-in.
- **Stress clears** (level 2): the chip flips to `OK` and the nectar factor ticks up; reduced motion: final value; sound: a calm bee hum, opt-in.
- **Dearth breaks** (level 3): the first bloom reopens and the flow number rises; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Should water be a shared apiary resource or per hive?
- How visible should the stress factor be before a student has felt a loss?
- Is the watered-versus-unwatered comparison worth showing mid-season, or only at the end?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The water card shows reserve, draw and days of cover per hive.
- [ ] The reserve falls with the draw each day.
- [ ] A dry colony in dearth shows health and nectar penalties.
- [ ] The haul action restores the reserve once, charges its cost, and can be repeated.
- [ ] Water stress is shown where published and honestly `unavailable` where not.
- [ ] The season summary compares watered and unwatered outcomes only when a counterfactual is published.

## Core dependencies (out of scope)

- Water consumption, the stress factors, the haul cost and the dearth severity are engine-owned (`bees.ts`, `apiary-quality.ts`).
- Publishing the stressed state and making refill idempotent are engine work; the projection already publishes stress and the haul already uses an idempotency key, but a days-of-cover estimate and a full-reserve refusal still need engine helpers.
- A watered-versus-unwatered comparison needs an engine-published counterfactual run; the UI must not simulate one.
- Honey grade and settlement remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The apiary desk view is typed `unknown` (`protocol.ts:936`) and no frontend component consumes it; the only `desks.apiary` reader is the neighbours desk, for market contracts (`neighbours-desk.tsx:285-290,630-660`).
  - Colony records reach the Animals desk as generic records, but `entityFor` in `record-context.ts:16-34` has no apiary branch, so a colony record shows no live reserve or stress.
  - Days of cover does not exist for colonies: the projection gives litres and a boolean, while the draw is 1 L per tick (about 4 L/day at four phases) and the default reserve is 4 L (`bees.ts:82-91`). Only livestock reserves compute cover days (`livestock-reserves.ts:300-405`).
  - The dearth badge is missing: `forageDearthTicks`, `forageDearth` and the bloom calendar exist in projections but are never shown with "no nectar sources in bloom" or an estimated days-remaining.
  - The haul is invisible in Guided Farm: no dialog, no cents-per-litre preview, no days-of-cover-after, no disabled state at full reserve. The engine caps the new reserve at 300 L but still charges for litres that overflow (`registry-livestock-bees-actions.ts:443-444,523-524`).
  - The alert threshold is "reserve below one tick", not "three days of cover", and it does not distinguish heat from dearth in its wording.
  - No season chart separates water stress from disease or dearth, and no watered-versus-unwatered comparison exists.
  - Stress is published in projections but not typed to the UI, so even an honest `unavailable` state cannot be shown.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
