# Livestock cold winter ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - wind chill, a cold-danger flag, feed and water reserve meters in days, housing occupancy and a bedding-age badge are visible, and shelter and microclimate settings exist as engine tools; but there is no winter card with a stress gauge, no cold-uplift line on the ration, no bedding stock or warmth rating, no cover days per feed and bedding, and no winter recap.

## What the prompt asks for

- See winter pressure against supply: cold forecast and wind chill beside feed, bedding and housing capacity, with the shortfall visible days ahead.
- Feed to the cold: the species cold uplift added to demand honestly, and the herd card explaining why the ration went up.
- House and bed: winter housing and bedding allocation as real actions with capacity, cost and a settled effect.
- Respect wind chill: the stress index and its dangerous threshold before any mortality, with the reducing action still available.
- Keep reserves honest: cover days per feed and bedding, and a shortage is a warning with a plan, not a surprise death.
- Learn the winter: a recap that shows whether preparation changed the outcome.
- Three modes: a Guided Farm winter card, ration, housing and bedding panels, brief Manual forms, and a cockpit with uplift demand, reserves and calls.
- Robust states: empty "no cold pressure yet", a full pen disabled with "40 of 40 places taken" and a move-out offered, and receipts with cover days before -> after.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cold day, wind chill and danger threshold | partial | partial | partial | Wind chill and cold danger render as Grazing rows (`src/_astro/src/components/game/animals-desk.tsx:1665-1678`; field `src/_astro/src/game/herd-plan.ts:58`; computed `src/farmbench/engine/observe-views.ts:4186-4204`); no four-step stress gauge and no threshold marker in words |
| Reserves in days of cover | partial | partial | no | Feed and water meters with estimate/reported badges (`animals-desk.tsx:424-462`; `herd-plan.ts:497-546`); the pasture card explicitly refuses to compute days of cover (`animals-desk.tsx:2480-2505`); no bedding meter at all |
| Cold uplift on the ration | no | partial | no | The Ration card shows components, completeness and a switch clock (`animals-desk.tsx:464-563`); the thermal intake factor is applied nightly (`src/farmbench/engine/livestock-tick.ts:227-280`) with no uplift line shown |
| Housing capacity and warmth | partial | partial | no | Occupancy gauges per pen (`animals-desk.tsx:3062-3105`) but the picker carries only id, name and capacity (`src/_astro/src/game/entity-choices.ts:155-176`); no warmth rating, bedding status or occupants list |
| Bedding state and allocation | partial | partial | no | Bedding age badge from care (`animals-desk.tsx:2155-2165`; `herd-plan.ts:88-129`), the bedding husbandry verb (`src/_astro/src/game/action-catalog.ts:622-630`) and a dry window of 7 days (`src/farmbench/engine/livestock-husbandry.ts:703`); no bedding stock, days left or winter multiplier |
| Shelter action | partial | partial | no | The shelter followup prices open/windbreak/shelter/barn (`src/farmbench/tools/livestock/registry-livestock-followups.ts:976-1046`); it is an All-tools form with no Guided verb, no capacity and no receipt |
| Heated water and assumptions | partial | partial | no | Paddock rows show `Water heated/unheated` (`animals-desk.tsx:2360-2380`) with a `heat_paddock_water` action (`animals-desk.tsx:2184,2379`); no statement of what the engine assumes in confined housing |
| Cold warning to action | partial | no | no | Night notices name wind chill and suggest shelter (`livestock-tick.ts:296-310`); the alert block is generic (`animals-desk.tsx:1723-1740`) and no winter card offers the action |
| Mortality attribution | no | no | no | Thermal mortality is computed per herd (`livestock-tick.ts:227-250`) but no surface names a cold loss with the shelter in place |
| Season recap of the winter | no | no | no | No winter rows in the recap (`src/_astro/src/game/season-recap.ts:355-421,530-580`) |
| Empty and full states | no | no | no | No winter surface owns "no cold pressure yet"; a full pen is only a percent badge (`animals-desk.tsx:3090-3093`) |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The cold story is three unrelated widgets.** Wind chill in Grazing, reserves on the herd page, housing occupancy in a separate card (`animals-desk.tsx:1655-1710,424-462,3062-3105`); nothing frames them as one winter.
- **The uplift is invisible.** The ration rises in the nightly tick (`livestock-tick.ts:227-280`) but the player never sees `cold uplift +8 kg` as a line, so demand looks arbitrary.
- **Cover days exist only for feed and water.** Bedding has an age but no stock, no days left and no multiplier (`animals-desk.tsx:2155-2165`).
- **Housing is headcount only.** No warmth rating, occupants list or bedding status in the pen picker (`entity-choices.ts:155-176`), so a choice between pens cannot be made on the facts the engine has.
- **Wind chill is a row, not a gauge.** The danger flag is a badge, with no four-step scale or threshold in words.
- **The shelter ladder is hidden.** A priced action exists (`registry-livestock-followups.ts:976-1046`) but the Guided catalog offers only bedding.
- **No winter recap and no attributed loss.** Preparation cannot be judged, and a cold death has no named cause on any surface.
- **Assumptions are silent.** Whether heated water is assumed in confined housing is never stated, so a benefit could be invisible or false.

## Proposed UX

- **Winter card on the Animals desk** when a freeze is forecast or a herd is under cold stress, collapsed otherwise: temperature and wind chill in °C, a four-step stress gauge with the danger threshold marked and named in words, and the herd's current stress level.
- **Reserve strip:** feed, bedding and water each as `4 days of cover at today's demand`, with the daily draw, a `raised by cold` tag when uplift applies, and an `estimate` badge when the engine did not publish the figure (the meter already distinguishes these, `animals-desk.tsx:444-456`).
- **Ration panel addition:** `Normal requirement 120 kg · cold uplift +8 kg (species) · total offer 128 kg · extra cost $14`, with the uplift explained in one line and never folded into a single number.
- **Housing panel:** pen rows as `Barn A · 32 of 40 head · sheltered · bedding 2 d`; a full pen stays in the picker disabled with `40 of 40 places taken` and a `Move another herd out` path that shows the moved herd's exposure.
- **Bedding row:** daily consumption, days left, and the winter bedding multiplier in one sentence; a buy-bedding verb one click from the refusal.
- **Shelter drawer:** the existing ladder (open, windbreak, shelter, barn) with price, what it changes, and a receipt. The herd is preselected from the winter card.
- **Buy feed dialog:** price per unit, quantity stepper, and `reserve 3 -> 5.2 days` before commit.
- **In-dialog receipt:** pen or quantity, cost posted, and cover days before -> after, with `Do another` and `Done`.
- **Cold event card in the journal:** what the snap did, what preparation was in place, what changed, and for a loss: the night, the herd, the exposure and the shelter in place.
- **Recap panel:** prepared versus unprepared nights, animals kept, mortality line with causes, one verdict.
- **Empty state:** `No cold pressure yet. The winter card appears on the first freezing day.`
- **Primary flow:** forecast -> winter card -> gauge and reserves -> ration or housing or bedding -> preview -> confirm -> receipt -> settled next-day result -> recap.
- **Progressive disclosure:** card and small uplift on the first frost; species uplifts and multiple pens mid game; multi-week snaps and cross-winter planning later.

## Data and server needs

- Publish the cold-stress index as a named four-step level plus the threshold in words, not only `windChillC` and `coldDanger` (`observe-views.ts:4186-4204`).
- Publish the cold uplift per species and the resulting ration line from the tick's thermal factor (`livestock-tick.ts:227-280`).
- Publish bedding stock and days of cover, and days of cover for every reserve with its basis (`at today's demand`), replacing the local per-head estimate where the engine can compute it (`herd-plan.ts:497-546`).
- Publish pen warmth rating, occupants and bedding status in the housing projection so the picker can show them (`entity-choices.ts:155-176` extends).
- Publish shelter options with price, capacity, current assignments and the effect on stress; the ladder is already engine-priced (`registry-livestock-followups.ts:1003-1012`).
- Publish the engine's housing assumptions (for example heated water in confined housing) as a labelled list with what is not modelled.
- Publish cold mortality attribution rows: day, herd, head lost, exposure, shelter in place.
- Recap rows: prepared versus unprepared cold nights, animals kept, losses by cause, spend.

## Accessibility

- Keyboard path: winter card -> ration or housing panel -> confirm; focus returns to the card.
- Wind chill, stress level and danger carry text and an icon, not colour alone; the gauge's accessible name is its level and the danger threshold in words.
- °C, km/h, kg and days use tabular figures; estimates are marked.
- Reserve days are announced as "4 days of feed cover", never as bar length.
- Reduced motion: the stress gauge snaps to its value; falling snow is decorative and can be off.
- At 360 px the winter card, reserve strip and housing panel fit with no horizontal overflow; pen rows keep 44 px targets.
- Axe serious/critical clean with the housing panel open; first-use plain words for "wind-chill", "uplift" and "cover days".

## Player mental model and learnability

- **Prerequisites:** animals burn more energy when cold, need dry bedding, and can be harmed by wind chill.
- **Likely misconception:** cold only means "feed a bit more" - students miss that bedding and shelter change the outcome and that reserves drain silently every night. The reserve strip and gauge make both visible.
- **First success:** bedding down a pen on the first frost and seeing the stress level drop a step, with the bedding cost settled.
- **Teaching order:** cold day -> uplift -> bedding -> housing -> wind-chill danger -> reserves, through one mild snap.
- **Safe practice:** Practice mode with a small herd; actions are reversible within the day and purchases are previewed.

## Usability risks

- **Housing is assumed heated when it is not modeled** - prevention: the housing row states exactly what the model assumes and what it does not; recovery: the detail panel lists assumptions and marks gaps unavailable rather than showing a benefit.
- **The herd status disagrees with the cold card** - prevention: one source per number with a visible label; recovery: a reconciliation line explains any difference.
- **Cover days are read as a promise** - prevention: `at today's demand` in the label and the cold uplift shown separately; recovery: the projection redraws when demand changes.
- **A dead animal is blamed on disease** - prevention: the mortality line names cold exposure and the shelter in place; recovery: the history tab attributes each loss.
- **A full pen is disabled with no visible reason** - prevention: it stays in the picker with "40 of 40 places taken" and the default skips it; recovery: the panel lists occupants and offers a move out.
- **Trust risk: reserve meters mix engine readings and UI estimates** - prevention: the estimate badge and its per-head basis sit beside the number (`animals-desk.tsx:444-456`); recovery: a published figure replaces the estimate.

## Emotional experience and pacing

- **Before:** watchfulness - the forecast is in and there is time to prepare.
- **During:** steady caretaking, with a real decision when the barn or bedding runs short.
- **After:** quiet pride when the herd comes through, and a sober accounting when it does not.
- **Peak and ending:** the peak is the coldest night survived with cover in place; the ending is the winter recap. Remove panic: no red flashing, and no loss without a named cause.

## Juice and feedback moments

- **Frost warning arrives** (level 1): the winter card steps in with the wind-chill value and the uplift line appearing; reduced motion: values appear in place; sound: none.
- **Bedding settles** (level 2): the pen badge goes from `dry` to `bedded` and the stress gauge eases one step; reduced motion: badge and final gauge; sound: soft straw rustle, opt-in.
- **Cold snap survived** (level 3, milestone): the recap card counts the nights and the animals kept once; reduced motion: static recap; sound: a low warm tone, opt-in.
- **Decision surfaces stay level 1:** the housing picker and buy dialog never animate while a choice is open.

## Open questions

- Should the player see the species uplift as a percent, a kg figure, or both?
- How early can a cold snap be forecast before it becomes noise rather than a warning?
- Should bedding be a daily allocation or a one-off purchase with automatic draw-down?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The winter card shows the cold forecast, wind chill and the danger threshold before losses.
- [ ] The species cold uplift appears as an explicit line on the ration, not folded into one number.
- [ ] Housing capacity and bedding stock are checked and shown before a move or allocation.
- [ ] Reserve cover in days is visible per feed and bedding and redraws when demand changes.
- [ ] A cold-driven loss names its cause and what shelter or feed was in place that night.
- [ ] Housing assumptions (for example heated water) are labelled where the engine assumes them.
- [ ] A housing move, bedding allocation or feed purchase ends in an in-dialog receipt with the pen, quantity, cost posted and cover days before -> after.
- [ ] The pen picker shows capacity, occupants and warmth, and quantities are bounded unit-labelled steppers defaulted to the day's need.
- [ ] A full pen is a disabled option reading "40 of 40 places taken", with a move-out offered.
- [ ] Cover days are labelled "at today's demand" and redraw the moment the cold uplift changes them.
- [ ] The Animals desk at 360 px has no horizontal overflow, the housing panel is axe serious/critical clean, and the stress gauge is announced with its threshold in words.
- [ ] A test names the behaviour: a cold-driven loss names cold exposure and the shelter in place that night.

## Core dependencies (out of scope)

- Cold uplifts, winter rations, bedding multipliers, housing effects, the cold-stress index and mortality are engine calibration (`livestock-ration.ts:1110-1160`; `livestock-tick.ts:227-280`); the UI displays them.
- The nightly herd pass owns consumption, condition and mortality; the UI previews and reports.
- Weather generation decides the cold snaps and wind chill; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
