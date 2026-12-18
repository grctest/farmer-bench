# Hive water stress and forage dearth - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the read level only. The Apiary desk prints `Water 340 L · stressed` as a fact on each hive card (`src/_astro/src/components/game/apiary-desk.tsx:141-146`) and the Bloom tab shows bloom windows, blackout and `no bloom` copy (`apiary-desk.tsx:455-537`), so reserve and dearth are legible in outline. But there is no Water card or gauge, no daily draw, no days-of-cover, no dearth severity badge, no haul dialog or water verb anywhere in the bee action set (`src/_astro/src/game/action-fields.ts:249-263`), and no watered-versus-unwatered comparison (`src/_astro/src/game/season-recap.ts:40-41`). Missing stress is coerced to `false` rather than shown `unavailable` (`src/_astro/src/game/apiary-plan.ts:148-150,276`), so a zero reserve and an unpublished state can look identical.

## What the prompt asks for

- A Water card per hive with litres in reserve, daily draw and days of cover, where days of cover is labelled an estimate.
- A gauge that visibly falls as the draw runs each day, with a numeric litres label and a text state.
- Stress legible as health and nectar penalties with the factor explained, or honestly `unavailable` when not published.
- A dearth badge carrying severity and the bloom-calendar reason (`no nectar sources in bloom`).
- A haul dialog with a hive picker, litres stepper and quick chips (25/50/100 L), cents per litre, total cost and days of cover after.
- Litres bounded by free capacity, defaulted to the lesser of a full refill or the remaining dearth draw, with unit chips.
- One haul restores the reserve once, charges its cost and can be repeated without double-charging.
- Journal alerts at three days of cover and when stress begins; last water event on the colony card.
- A season comparison of a hot dry stretch with and without watering, only when a comparison exists.
- A full reserve shown as disabled with `reserve is full — hauling would waste money`, and an empty state.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water card: reserve, draw, days of cover | no | no | no | Only a `Water` fact row (`apiary-desk.tsx:141-146`); the desk tabs omit Water (`apiary-desk.tsx:35-40,935-950`) |
| Gauge falls with daily draw | partial | no | no | Snapshot `waterL` only (`src/_astro/src/game/apiary-plan.ts:273-275`); no daily series or gauge |
| Stress state shown vs unavailable | partial | no | partial | Stressed chip (`apiary-desk.tsx:763-765`, `apiary-plan.ts:381`), but `bool()` defaults missing to false (`apiary-plan.ts:148-150,276`; `src/_elysia/app/src/sessions/observation.ts:2372`) |
| Dearth badge + bloom-calendar reason | partial | no | no | Bloom windows, blackout and `no bloom` copy (`apiary-desk.tsx:455-476,480-509,531-537`); no hive dearth badge or severity |
| Haul dialog litres/cost/days after | no | no | no | No water verb in `beeAction` (`action-fields.ts:249-263`); no `haul_water` in the frontend |
| One haul restores once, repeatable | no | no | no | No UI verb exists; idempotency is engine work, out of scope |
| Season watered vs unwatered | no | no | no | Recap refuses counterfactuals (`season-recap.ts:40-41`); apiary rows cover colonies/honey only (`season-recap.ts:1001-1025`) |
| Empty state | partial | n/a | n/a | `No hives yet` (`apiary-desk.tsx:390`) and `No bloom calendar` (`483`), not `No water events yet` |
| Full reserve disabled + reason | no | no | no | `ApiaryHive` has no capacity field (`apiary-plan.ts:41-81`) |
| Journal cover/stress alerts | no | no | no | Only generic `Check the hives` (`src/_astro/src/game/suggestions.ts:283-305`) |
| Health / nectar factor explained | no | no | no | Forage percent only (`apiary-desk.tsx:247-249`); no nectar factor row |
| Numeric label, units, gauge | partial | partial | no | `N L` / `not published` (`apiary-desk.tsx:794-796`); generic unit chip (`action-fields.ts:71`) |
| Last water event on colony card | no | no | no | No last-event field is read or rendered |
| Pickers over ids | no | no | no | Hive id rendered (`apiary-desk.tsx:761`); buttons use `action.label` (`270-307`), but no hive picker exists |

## Gaps

- **No Water surface.** The Apiary desk's tab list (`apiary-desk.tsx:35-40,935-950`) has no Water tab and no dialog component; water is a single fact row (`141-146`).
- **The reserve is a snapshot, not a draw.** `parseHive` (`apiary-plan.ts:273-275`) reads `waterL` and `waterStressed` only — no `drawL`, `coverDays`, `capacityL`, `haulCostCentsPerL` or `lastWaterEvent`.
- **Missing stress becomes false.** `bool()` on a missing key yields `false` (`apiary-plan.ts:148-150,276`, mirrored server-side at `observation.ts:2372`), so an unpublished state is indistinguishable from `ok`.
- **Dearth is not on the hive card.** Bloom windows are on a separate tab (`apiary-desk.tsx:455-537`) with no severity badge or "no nectar in bloom" chip beside the gauge.
- **There is no water verb.** `beeAction` fields are action and colony only (`action-fields.ts:249-263`); a search for `haul_water` in the frontend is empty.
- **No enabling alert.** `apiary-care` suggestions (`suggestions.ts:283-305`) are generic and do not fire at three days of cover or stress onset.
- **No counterfactual.** The recap explicitly refuses comparison rows (`season-recap.ts:40-41`).
- **The API projection is untyped.** `record['apiary']` is forwarded as unknown (`observation.ts:3801-3807`; `protocol.ts:2742`), so even the engine's water facts are not a typed per-hive view.

## Proposed UX

- **Water card** as a tab on the Apiary desk beside Bloom and Colony: per hive, a tank gauge in litres with a numeric `340 L` label, `draw 60 L/day`, `about 5 days of cover (estimate)`, a stress chip `stressed / ok / unavailable` with icon and factor, and a dearth badge `Dearth — no nectar sources in bloom` with the bloom-calendar reason one tap away.
- **Colony card** gains the last water event (day, litres, cost) so a zero reserve is not confused with an unpublished value: `empty` and `unavailable` use different words and chips.
- **Haul dialog** in the shared `step | preview | receipt` shell (`src/_astro/src/components/game/action-dialog.tsx:115,474-506`): hive picker by name and colony state, litres stepper with quick chips (25/50/100 L), cents per litre and total cost updating live, and days of cover after. Litres are bounded below by 1 and above by free capacity, defaulted to the lesser of a full refill or the remaining dearth draw, with the clamp reason at the input.
- **Disabled haul at full** stays visible with `reserve is full — hauling would waste money` on its face and the free capacity shown; the stress chip and gauge make the full state obvious without opening the dialog (`action-dialog.tsx:846` is the existing disabled-gate pattern).
- **Receipt**: hive, litres hauled, cents per litre, total, reserve before → after, days of cover after as an estimate, with `Haul to another hive` before Done. One confirm is one haul; the receipt lists each so an accidental second confirm is visible.
- **Work order** in the Crew panel and plan queue with a crew cost per litre; a `haul when reserve is low` rule appears with an overrideable threshold chip and can be cancelled.
- **Journal alerts** at three days of cover and at stress onset, naming the hive and the draw; the season recap shows watered versus unwatered only where a comparison was actually run (`season-recap.ts:40-41`).
- **Empty state**: `No water events yet. Hot weather will start the draw.`
- **Per-mode:** Guided Farm gets the card, dialog and receipt; Manual keeps the schema form but gains a read-only reserve/draw strip; the AI cockpit lists reserve, draw and stress inputs, the haul call and its cost delta as sober rows.

## Data and server needs

- Publish a typed per-hive water view — reserve L, draw L/day, cover days with an estimate flag, capacity L, stress state including an explicit `unavailable`, haul cost cents/L and last water event — into `apiaryDesk` (`observation.ts:3801-3807`, `protocol.ts:2742`); today only `waterL`/`waterStressed` reach the wire view.
- Stop coercing missing stress to false in both the projection (`observation.ts:2372`) and the client (`apiary-plan.ts:148-150,276`); use a tri-state so `empty` and `unavailable` are distinct.
- Publish dearth severity and its bloom-calendar reason on the hive view, rather than only on the Bloom tab (`apiary-desk.tsx:455-537`).
- Add a water haul verb with a preview, a cost and a receipt; idempotency is engine work, out of scope, but the UI must render one haul per confirm once published.
- Add cover/stress journal alerts via the observation notice pipeline (`observation.ts:5240-5264`) so the journal can open the enabling action.
- Add a watered-versus-unwatered recap row only if the engine runs the comparison; otherwise keep `Not published` (`season-recap.ts:40-41`).
- Privacy: apiary state is farm data; no operator keys or model prompts on the card.

## Accessibility

- Keyboard path: Water card → Haul → hive picker → litres stepper → Review → Confirm, with Escape closing the dialog and focus returning to the Water card.
- The tank gauge has a numeric litres label and a text state, not just fill; the gauge is announced as `reserve 340 litres, draw 60 a day, about 5 days of cover, estimate`.
- Litres, cents per litre and totals carry units with tabular figures; stress is icon + word + factor; dearth is explained in words, not only a badge colour.
- Reduced motion: the gauge snaps to values with no shimmer; existing rules suppress `fb-rise`/`fb-pulse-dot` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for stress, dearth and days of cover via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the gauge, stress chip and dearth badge stack without overflow; litres chips and Confirm are 44 px targets.
- Axe serious/critical clean with the haul dialog open; accessible names match visible chip text and `empty` is distinguishable from `unavailable`.

## Player mental model and learnability

- **Prerequisites:** bees drink water, especially in heat, a colony can run dry, and drought means less nectar.
- **Likely misconception:** "Bees get all the water they need from nectar." In a dearth there is little nectar and cooling demand rises — the draw and the dearth badge together explain why.
- **First success:** hauling water during a hot dearth and seeing the stress chip clear.
- **Teaching order:** reserve → draw → days of cover → stress → refill cost → dearth.
- **Safe practice:** practice mode with a cheap first haul and a counterfactual that shows the difference if one exists.

## Usability risks

- **Trust risk: days of cover looks exact** — prevention: label it an estimate from the current draw; recovery: the gauge updates as the draw changes and the journal records the actual dry-out.
- **Wasting money on a full reserve** — prevention: haul disabled at full with the reason and free capacity shown; recovery: no charge is taken.
- **Refill repeated accidentally** — prevention: one haul per confirm; recovery: the receipt lists each haul and the last-water-event row shows the latest.
- **Stress blamed on disease when it is water** — prevention: the colony card names water stress; recovery: the season chart separates causes.
- **Haul disabled at full with no reason** — prevention: the disabled Haul says `reserve is full — hauling would waste money`; recovery: stress chip and gauge make the full state obvious without the dialog.
- **A zero reserve is read as unpublished** — prevention: `empty` and `unavailable` use different words and chips; recovery: the colony card shows the last water event.

## Emotional experience and pacing

- **Before:** care and a little worry in the heat.
- **During:** a simple physical act — hauling water — with a clear cost, on a calm level-1 surface.
- **After:** relief when the colony recovers; a fair accounting when the drought wins.
- **Peak and ending:** the peak is the first day after a haul when stress clears; the ending is the season comparison, or its honest `Not published` note. Remove the feeling that water is decorative.

## Juice and feedback moments

- **Reserve refills** (level 2): the tank fills to the new level and the stress chip eases; reduced motion: final level; sound: water pour, opt-in.
- **Stress clears** (level 2): the colony chip flips to ok and the nectar factor ticks up; reduced motion: final value; sound: a calm bee hum, opt-in.
- **Dearth breaks** (level 3): the first bloom reopens and the flow number rises; reduced motion: final values; sound: soft rain, opt-in.
- **Low-cover alert** (level 2): the chip enters with a firm stamp and the three-day warning in text; reduced motion: static chip; sound: one low note, opt-in.

## Open questions

- Should water be a shared apiary resource or per hive, and how is that decided by the engine?
- How visible should the stress factor be before a student has felt a loss?
- Is a counterfactual worth showing mid-season, or only at the end, and can it be honest without a second run?
- When no capacity is published, should the litres stepper be shown at all or only a `refill` verb with a cost preview?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Water card shows reserve, draw and days of cover per hive with cover labelled an estimate.
- [ ] The reserve falls with the draw each day where the engine publishes a daily series.
- [ ] A dry colony in dearth shows health and nectar penalties, or `unavailable` where not published.
- [ ] One haul restores the reserve once, charges its cost and can be repeated without a hidden double charge.
- [ ] A watered-versus-unwatered comparison appears only where the engine ran one.
- [ ] No raw tool name, JSON or hive id appears; the hive is a picker showing colony state.
- [ ] Litres are bounded by free capacity, unit-labelled and defaulted; total cost updates as the value changes.
- [ ] The haul dialog shows litres, cost and days of cover after before Confirm; the receipt repeats them.
- [ ] `empty` and `unavailable` are distinct states, not both rendered as zero.
- [ ] At 360 px there is no overflow, targets are 44 px, and axe is serious/critical clean with the haul dialog open.
- [ ] A test names the behaviour: one haul restores the reserve once, charges its cost, and a second confirm cannot re-charge under a new id.

## Core dependencies (out of scope)

- Water consumption, stress factors, haul cost and dearth severity are engine-owned; the UI displays them.
- Publishing the water-stressed state, a typed per-hive water view and refill idempotency are engine/server work; until then the UI shows an honest unavailable state.
- Honey grade and settlement remain engine authority; the recap claims no comparison the engine did not run.
