# Hive water stress and forage dearth - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The engine drains a colony's water reserve each tick, imposes real health and nectar penalties when it runs dry, prices a haul at 2 cents a litre under an idempotency key, and raises a water alert; the Apiary desk shows the litre count and a stress chip, but there is no draw, no days of cover, no dearth badge, and the haul verb is missing from the bee action form entirely.

## What the prompt asks for

- A Water card per hive: litres in reserve, the daily draw, days of cover and a stress state.
- A reserve that visibly falls with the draw each day rather than a static display number.
- Stress made legible: a dry colony in dearth shows its health and nectar penalties with the factor explained.
- An honest refill: the haul restores the reserve once, charges real money, and is repeatable under a unique id.
- A dearth badge that states the bloom-calendar reason and severity.
- A haul dialog with hive picker, bounded litres, cents per litre, total cost and days of cover after.
- A watered-versus-unwatered season comparison.
- Journal alerts at three days of cover and when stress begins.
- Accessibility: the gauge has a numeric label and a text state, stress is icon plus word plus factor, units everywhere, 44 px targets, 360 px stacking, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card: reserve, draw, days of cover, stress | partial | partial | partial | Reserve and stress are on the hive facts and a chip (`apiary-desk.tsx:139-142,755-765`); no draw and no days of cover are shown. The observation carries only `waterL` and `waterStressed` (`observe-views.ts:4469-4473`). |
| Reserve falls with the draw | partial | partial | partial | The engine draws 1 L per tick (`bees.ts:86,127-136`), but the desk shows a snapshot with no draw or change, so the fall is invisible between reads. |
| Stress legible with factors | partial | partial | partial | The chip says "water stressed" (`apiary-desk.tsx:762-763`); the health loss and nectar factor (`bees.ts:90-92`) are never named. |
| Haul water action with litres and cost | no | partial | yes | `manage_bees` action `water` takes `quantityL` and is idempotent per day (`registry-livestock-bees-actions.ts:429-560`), but the bee action list has no Water option (`action-fields.ts:245-259`) and the form exposes only action and colony id (`action-fields.ts:840-845`). |
| Dearth badge from the bloom calendar | partial | partial | partial | The Bloom tab shows windows and "no bloom" (`apiary-desk.tsx:482-531`) and forage index (`639-650`), but no dearth state or severity is projected (`bees.ts:93,313,359-361`). |
| Alerts at 3 days of cover and stress onset | partial | partial | partial | One alert fires when stressed (`bees.ts:875-882`); there is no three-day warning and no cover basis to warn from. |
| Season comparison watered versus unwatered | no | no | no | The recap has no apiary water section (`season-recap.ts:347-450`). |
| In-dialog receipt for the haul | no | partial | no | The tool returns `newWaterL`, `costCents` and the key (`registry-livestock-bees-actions.ts:549-557`); the generic dialog shows no water ticket. |
| No raw hive id as the handle | no | no | partial | Colony ids head the hive cards (`apiary-desk.tsx:758-761`). |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- No draw or days-of-cover: the observation publishes reserve and a stress boolean only (`observe-views.ts:4469-4473`); the 1 L/tick draw (`bees.ts:86`) and the implicit 4 L default (`88`) are engine-side, so the UI cannot derive cover without inventing a basis.
- The haul verb is unreachable in both dashboard modes: the bee action list omits Water (`action-fields.ts:245-259`) and the form has no litres control (`840-845`), even though the tool supports both (`registry-livestock-bees-actions.ts:429-560`).
- The stress chip names no factor: health -0.5/tick and nectar x0.5 (`bees.ts:90-92`) are the reason to care and are never shown.
- The cost is invisible: 2 cents per litre and the 300 L cap (`bees.ts:94`; `registry-livestock-bees-actions.ts:443`) appear in no preview, and there is no total before Confirm.
- Dearth has no badge: the bloom calendar is drawn (`apiary-desk.tsx:482-531`) but the dearth state, severity and remaining days are not projected from the calendar or `forageDearthTicks`.
- An unrecorded reserve is shown as a real 4 L: `colonyWaterObservation` substitutes the default (`bees.ts:143-149`), so "never recorded" and "measured 4 L" look the same.
- No receipt: reserve before -> after, cost and cover after are not repeated after the haul.
- No season chart or counterfactual, and the hive id is the only handle.

## Proposed UX

- **Water block** on the Apiary desk above the hive list: per hive `Hive 1 · 340 L` with a tank gauge, `Draw about 4 L/day`, `About 5 days of cover (est.)`, and a stress chip `Stressed · health -0.5/tick · nectar x0.5` or `OK` or `Unavailable - the stress state is not published`; zero reads `Empty`, never `Unavailable`.
- **Dearth badge** beside it: `Dearth · no nectar sources in bloom · moderate` with the bloom-calendar window that caused it, and the remaining days only when the engine publishes them; otherwise `Dearth - the forage index is 22%`.
- **Haul water dialog**: hive picker (name, health, reserve, stress chip), a litres stepper `1-300` with quick chips 25 / 50 / 100, defaulted to the smaller of "fill the tank" and "cover the dearth", `2 cents/L · total $2.00`, `Cover after: 8 days (est.)`, and the note `One haul per hive per day; the order id is in the receipt`.
- **Receipt in the dialog**: hive, litres, cents per litre, total, reserve before -> after, days of cover after as an estimate, then `Haul to another hive`.
- **Inbox alerts**: `Hive 1: about 3 days of water left (est.)` and `Hive 1 is out of water in a dearth: health and nectar are reduced. Haul water.`
- **Season chart**: honey and colony health against hot days and hauls; the watered/unwatered comparison at the end only, labelled `model estimate`.
- **Empty state**: `No water events yet. Hot weather will start the draw.`

## Data and server needs

- The per-day draw and a published days-of-cover estimate, or the draw constant on the apiary observation (`bees.ts:86`).
- The stress factors (health loss, nectar factor) as fields beside `waterStressed` (`bees.ts:90-92`).
- Dearth state, severity and remaining days from the bloom calendar and `forageDearthTicks` (`bees.ts:93,313,359-361`).
- A null reserve for a never-recorded colony instead of the implicit default (`bees.ts:143-149`).
- The water free capacity (300 L), cost per litre and total in the haul form (`registry-livestock-bees-actions.ts:443,523`).
- A three-days-of-cover alert, in addition to the stress alert (`bees.ts:875-882`).
- A season counterfactual or an explicit unavailable state.

## Accessibility

- Keyboard: Water card -> Haul -> hive picker -> litres stepper -> Review -> Confirm; Escape closes and focus returns to the Water card.
- The gauge is announced as `reserve 340 litres, draw 60 a day, about 5 days of cover, estimate`; the stress chip is icon plus word plus factor.
- Litres, cents per litre and totals carry units; money uses the farm currency; figures are tabular.
- 360 px: gauge, stress chip and dearth badge stack with no horizontal overflow; litre chips and Confirm are 44 px.
- Reduced motion: the gauge snaps to values; no shimmer.
- Plain language once for "dearth", "cover" and "haul"; axe is clean with the haul dialog open.

## Player mental model and learnability

- **Prerequisites:** bees drink water, especially in heat; a colony can run dry; drought means less nectar.
- **Likely misconception:** "Bees get all the water they need from nectar." In a dearth there is little nectar and cooling demand rises - the draw and the dearth badge together explain why.
- **First success:** haul water during a hot dearth and see the stress chip clear.
- **Teaching order:** reserve -> draw -> days of cover -> stress -> refill cost -> dearth.
- **Safe practice:** practice mode; the first haul is cheap and the counterfactual shows the difference.

## Usability risks

- **Days of cover is read as exact** - prevention: label it an estimate from the current draw; recovery: the gauge updates as the draw changes.
- **Money is wasted on a full reserve** - prevention: the haul is disabled at full with `reserve is full - hauling would waste money` and the litres input shows the free capacity; recovery: no charge.
- **A refill is repeated accidentally** - prevention: one haul per confirm with a unique key (`registry-livestock-bees-actions.ts:488-506`); recovery: the receipt lists each haul.
- **Stress is blamed on disease** - prevention: the colony card names water stress; recovery: the season chart separates causes.
- **Trust risk: an unrecorded reserve looks measured** - prevention: `not recorded` is distinct from a litre reading; recovery: the last water event is listed.
- **A zero reserve is read as "not published"** - prevention: `Empty` and `Unavailable` are different words and chips; recovery: the colony card shows the last water event.

## Emotional experience and pacing

- **Before:** care and a little worry in the heat.
- **During:** a simple, physical act - hauling water - with a clear cost.
- **After:** relief when the colony recovers; fair accounting when the drought wins.
- **Peak and ending:** the peak is the first day after a haul when stress clears; the ending is the season comparison. Remove the feeling that water is decorative.

## Juice and feedback moments

- **Reserve refills** (level 2): the tank fills and the stress chip eases; reduced motion: final level; sound: water pour, opt-in.
- **Stress clears** (level 2): the chip flips to OK and the nectar factor ticks up; reduced motion: final value; sound: a calm bee hum, opt-in.
- **Dearth breaks** (level 3): the first bloom reopens and the flow number rises; reduced motion: final values; sound: soft rain, opt-in.

## Open questions

- Should water be a shared apiary resource or per hive?
- How visible should the stress factor be before a student has felt a loss?
- Is the counterfactual worth showing mid-season, or only at the end?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The Water card shows reserve, draw and days of cover per hive.
- [ ] The reserve falls with the draw each day.
- [ ] A dry colony in dearth shows the health and nectar penalties with their factors.
- [ ] The haul restores the reserve once, charges its cost, and can be repeated.
- [ ] Water stress is shown where published and honestly unavailable where not.
- [ ] The season summary compares watered and unwatered outcomes, or says it cannot.
- [ ] No raw tool name, JSON or hive id appears as the handle; the hive is a picker showing colony state.
- [ ] Litres are bounded by free capacity, unit-labelled and defaulted; the total cost updates live.
- [ ] The dialog shows litres, cost and cover after before Confirm, and the receipt repeats them.
- [ ] Days of cover is labelled an estimate; "empty" and "unavailable" are distinct.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names the behaviour: one haul restores the reserve once, charges its cost, and a second accidental confirm cannot re-charge under a new id.

## Core dependencies (out of scope)

- Water consumption, the stress factors, the haul cost and dearth severity are engine-owned (`bees.ts:84-94,313,359-361`).
- Publishing the draw, days of cover, stress factors and dearth state is engine work; the UI shows unavailable until then.
- Refill idempotency is engine-owned and already keyed per colony and day (`registry-livestock-bees-actions.ts:488-506`).
- Honey grade and settlement remain engine authority.
