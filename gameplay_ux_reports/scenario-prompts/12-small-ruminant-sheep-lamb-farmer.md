# Sheep / small-ruminant farmer (wool and lamb) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Animals desk already reads the facts a small-ruminant player needs: wool grade, days since shear and a "clip taken this year" flag (`src/_astro/src/components/game/animals-desk.tsx:1260-1330`, `src/_elysia/app/src/protocol.ts:3922-3927`), a four-component ration readout with missing components (`src/_astro/src/components/game/animals-desk.tsx:578-660`, `src/_elysia/app/src/protocol.ts:3777-3800`), a copper-toxicity projection with withdrawal clock and sale gate (`src/_astro/src/components/game/animals-desk.tsx:807-956`), drench resistance and vaccine cold chain in the herd-work card (`:101-174`), predation band with a guardian-dog note (`:1433-1471`), and due species chores with enabling tools (`:3166-3336`). What is absent is the *doing*: no Flock screen with Home/Feed/Health/Wool/Pasture/Predation/Sell/History tabs, no shearing gate that refuses a second clip with a receipt, no FEC-evidenced drench dialog, no pasture map with rest days/residual/density, no procedure operator picker with skill and complication risk, and several raw ids are shown as labels.

## What the prompt asks for

- Read the flock: days to shearing, hoof/drench due dates, body condition, pasture cover, predator risk, care reasons and next enabling action.
- Acquire and pasture: buy ewes, a ram or a guardian dog and see species, age, weight, fence and pasture capacity before arrival.
- Run the chores: register species detail, do hoof/parasite checks, walk guardian dogs, keep feed/water/copper-safe minerals right.
- Do procedures: tag, castrate, trim, dental check and dehorn with operator skill, cost and complication risk visible.
- Health and shearing: FEC-test, drench on evidence, vaccinate with withdrawal, shear once a year without double-clipping the wool lot.
- Manage predation and pasture: install controls, dispose of dead stock, rotate paddocks within rest/residual limits and keep density honest.
- Sell wool/lamb lots through the right outlets with a season recap of fleece, lamb crop and cost.
- A Sheep card on the farmstead map and a Flock screen with Home, Feed, Health, Wool, Pasture, Predation, Sell and History tabs, plus suggestion cards and journal/inbox results.
- A shearing/drench/sale receipt naming ewes shorn, kg of wool, lots created, withdrawal days and the cash line; presets for mob, FEC product and next ready paddock.
- Warnings for worm burden, resistance, heat, overdue shear, low residual, predator sighting and lameness; "not measured" where no FEC or heat-relief reading exists.
- 360 px single-column tabs, a pasture list view, 44 px targets, axe-clean, 8th-grade explanations and unit-labelled bounded quantities.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic herd cards, a work card or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flock header (ewes, lambs, condition, shearing chip) | partial | partial | no | Herd cards show head, health, product units and wool rows (`src/_astro/src/components/game/animals-desk.tsx:1260-1330`; `src/_elysia/app/src/protocol.ts:3935-3966`) |
| Wool grade and annual clip gate | partial | no | no | "taken this year" / "available" chip, grade and days since shear (`src/_astro/src/components/game/animals-desk.tsx:1282-1284`) |
| Four-component ration with missing list | yes | partial | no | Ration card names missing components and completeness (`src/_astro/src/components/game/animals-desk.tsx:609-660`) |
| Copper-safe mineral flag | yes | partial | no | Copper dose, toxic threshold, margin and recommended product (`src/_astro/src/components/game/animals-desk.tsx:807-956`, `src/_elysia/app/src/protocol.ts:3807-3834`) |
| FEC / drench resistance evidence | partial | no | no | Drench resistance percentages in herd-work card (`src/_astro/src/components/game/animals-desk.tsx:158-166`) |
| Vaccine cold chain | yes | no | no | Fridge °C, excursions and vaccine efficacy (`src/_astro/src/components/game/animals-desk.tsx:116-135`) |
| Withdrawal clock on sale | yes | partial | no | `Clock` with days remaining and until-day (`src/_astro/src/components/game/animals-desk.tsx:910-926`, `src/_astro/src/components/game/sale-gate-banner.tsx:17-21`) |
| Due species chores with enabling action | partial | partial | no | `SpeciesChoresView` with dueDay, severity and enablingTool (`src/_elysia/app/src/protocol.ts:3146-3160`, `src/_astro/src/components/game/animals-desk.tsx:3334-3336`) |
| Predation risk and guardian dog | partial | no | no | Risk band, protection % and "a guardian dog is a working animal" note (`src/_astro/src/components/game/animals-desk.tsx:1433-1471`) |
| Pasture paddock map, rest days, residual, density | partial | no | no | Pasture desk slice is typed (`src/_elysia/app/src/protocol.ts:1919-1993`, `:2804`) but no Flock-tab map exists |
| Procedure operator picker (skill/complication) | no | partial | no | No operator/projection control; generic action form only |
| Shearing / drench / sale receipt | no | no | no | Generic tool receipt, no kg of wool or lots created (`src/_astro/src/components/game/action-dialog.tsx:984-1082`) |
| Buy ewes/ram/dog with capacity preview | partial | partial | no | Shop has animals; housing/capacity facts on herd cards (`src/_astro/src/components/game/animals-desk.tsx:578-660`) |
| "Not measured" for absent FEC / heat relief | partial | no | no | Honest absence wording exists across desks; no FEC-specific rule |

## Gaps

- No dedicated Flock screen or Sheep map card; the facts are spread across the Animals desk (`src/_astro/src/components/game/animals-desk.tsx:3166-3343`), so the prompt's teaching order has no single home.
- The wool card shows grade and clip flag but not the annual gate as a disabled action with the reason "Already shorn this year - next clip day 210" (`src/_astro/src/components/game/animals-desk.tsx:1260-1330`).
- No wool-lot minting receipt: shearing is a generic action with no kg, grade or "lots created" line; the receipt stage is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- No FEC dialog: drench resistance is a read-only percentage (`src/_astro/src/components/game/animals-desk.tsx:158-166`), with no egg count, resistance cost or withdrawal preview; an absent FEC could be read as zero.
- No operator picker with skill, cost and complication risk for tag/castrate/trim/dental/dehorn.
- Pasture rests and residual are typed on the wire (`src/_elysia/app/src/protocol.ts:1919-1993`) but not rendered as a paddock map/list with a rotation warning in the flock context.
- Raw ids appear as primary labels: `ration.rationId` in `font-mono` (`src/_astro/src/components/game/animals-desk.tsx:623`), `copper.recommendedProductId` (`:861-867`) and `session.herdId` (`:147`).
- No "not measured" rule for heat relief or FEC; the prompt explicitly requires it.
- No season recap of fleece, lamb crop and cost; `season-recap` is generic (`src/_astro/src/components/game/season-recap.tsx`).

## Proposed UX

- Add a **Sheep card** on the farmstead map that opens a **Flock screen** using the existing `workspace-tabs.tsx` shell (Home, Feed, Health, Wool, Pasture, Predation, Sell, History). Reuse the Animals desk's herd cards and `HerdWorkCard` rather than duplicating them.
- **Home**: mob cards with class, head and condition, housing/pasture capacity bar and the species-detail badge; buy ewes/ram/dog through `Shop` with species, age, weight, fence and capacity preview before arrival.
- **Care**: the existing `SpeciesChoresView` rendered as a due-date calendar with intervals, costs and an "Act" button resolved from `enablingTool`; hide no unavailable chore without its reason.
- **Health**: FEC results as a table with text summary, drench resistance over time, fridge temperature and withdrawal countdown. A drench dialog shows egg count, resistance cost, withdrawal days and cash before → after; with no FEC on file it says "no egg count recorded - resistance cost unmeasured", never 0 epg.
- **Wool**: fleece length, shearing date, annual clip guard, the wool lot with grade and weight, and a heat-relief chip that says "not measured" if the engine cannot confirm it. `Shear` is disabled on its face with the next clip date; confirm opens a preview and ends in an in-dialog receipt ("Sheared 96 ewes; 384 kg wool lot created; heat relief active for 14 days").
- **Pasture**: paddock list/map with cover (cm), rest days, residual height and stocking density, a `Graze` action and a rotation warning; provide a list view at 360 px.
- **Predation**: risk meter, installed controls with permits/decay, guardian dog card naming its assigned mob, and dead-stock disposal. Reuse `SaleGateBanner` for withdrawal/standstill blocks.
- **Procedures**: operator picker grouping available and unavailable hands with reasons, showing skill, cost and complication risk before confirm; reuse `schema-form.tsx`.
- **Sell and History**: wool, lamb and cull tickets with grade, micron/weight, fees and gate; a season recap of fleece, lamb crop and cost in Records. Suggestions surface "Shearing is due in 6 days - book the shed".
- No new desk beyond the Flock screen the prompt requires; everything else reuses Animals, Shop, Records, plan queue, suggestions, inbox and the shared action dialog.

## Data and server needs

- Publish a typed sheep/small-ruminant slice: mob id (human label), class, head, condition, wool length, shearing date, annual clip flag, FEC result with date, drench history, resistance, vaccine record, withdrawal days, predator band, paddock rest/residual/density, guardian-dog assignment and care reasons.
- Publish a shearing result with ewes shorn, kg of wool, grade, lot label, clip date and whether heat relief was applied (or `not measured`).
- Publish the annual clip gate as a typed block with the next eligible date so the UI can disable with a visible reason.
- Publish FEC absence distinctly from zero, and heat relief absence distinctly from false.
- Publish procedure cost, operator skill and complication risk from the engine; the UI never invents a rate.
- Redaction: mob, paddock and dog ids are internal; surface human names with head counts. Journal lines keep plain-language codes and next steps.

## Accessibility

- Full keyboard path: map → Sheep card → tabs → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- No colour-only status: withdrawal, heat, worm burden and predator risk each carry an icon and a word; `standingTone`-style colour is supplemental.
- Units everywhere: "96 ewes", "384 kg wool", "micron", "FEC 640 epg", "cm pasture", "days rest"; tabular figures for money.
- The pasture cover chart and FEC history have text summaries and table toggles.
- Reduced motion removes shearing and count-up animations; numbers are final (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy for FEC, resistance, micron, residual, AU/ha and guardian dog through the glossary.
- At 360 px the Flock tabs stay one column, mob cards stack and the pasture map has a list view; tab and dialog controls are 44 px targets and each tab is axe-clean, with the withdrawal chip's accessible name matching its visible label.

## Player mental model and learnability

- **Prerequisites:** sheep eat pasture; wool grows and is cut once a year; worms and feet need care; a dog can guard; pasture needs rest.
- **Likely misconception:** a drench always works and shearing can be repeated for more wool. Show resistance rising with each drench and the annual clip gate with the last clip date.
- **First success:** shearing the first mob and selling the first wool lot.
- **Teaching order:** buy → pasture → chores → trim → FEC and drench → shear → lambing → predation and rotation.
- **Safe practice:** practice mode with a small flock; drench and sale previewed; pasture move reversible.

## Usability risks

- **Drenching without a FEC is read as harmless** - prevention: show egg count, resistance cost and withdrawal; recovery: Health tab shows resistance over time (`src/_astro/src/components/game/animals-desk.tsx:158-166`).
- **A second shear is expected to pay** - prevention: Wool tab shows the annual gate and last clip; recovery: the button carries the reason and next date.
- **Heat relief is assumed after shearing** - prevention: the card states active or not measured; recovery: the journal line states the actual effect.
- **Trust risk - the wool lot weight looks settled before sale** - prevention: mark weight measured and price estimate; recovery: the sale ticket shows settled grade and net.
- **A guardian dog is assumed to guard the wrong mob** - prevention: the dog card names its herd; recovery: a one-click move with preview.
- **"Shear" is disabled with an invisible reason** - prevention: a greyed button reads "Already shorn this year - next clip day 210"; recovery: the Wool tab shows the gate.
- **A missing FEC reads as zero eggs** - prevention: "no egg count recorded - resistance cost unmeasured", never 0 epg; recovery: the Health tab offers the FEC test first.

## Emotional experience and pacing

- **Before:** quiet affection for a flock and a dog, and the satisfaction of a clean paddock.
- **During:** a steady chore rhythm with small spikes - a worm count, a predator sighting, a lambing.
- **After:** pride in a fleece and a lamb crop; a pang when a ewe is culled.
- **Peak and ending:** first shearing and the wool sale are the peak; the season recap is the ending. Remove tedium - a chore that teaches nothing should be assignable.

## Juice and feedback moments

- **Shearing** (level 3): the fleece peels off and the wool lot card settles on kg and grade; reduced motion: final numbers; sound: a soft shear buzz, opt-in.
- **Lamb born** (level 3): the lamb card appears with weight and a colostrum timer; reduced motion: static card; sound: a warm bleat, opt-in.
- **Wool sale** (level 2): ticket lines fill and the net counts to the settled value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Predator warning** (level 2): a calm amber card with the paddock and control action; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces stay at level 1; no celebration plays over the drench or sale form.

## Open questions

- Should the flock be one mob or many, and when does individual detail become worth the clicks?
- How much of the shearing shed should be a mini-session versus a single work order?
- Do guardian dogs need to be characters, or are they a control with a condition bar?
- How harsh should worm resistance be - a slow lesson or a sudden flock crash?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Shearing shows the annual gate and creates one wool lot with a grade.
- [ ] A drench shows FEC evidence, withdrawal and resistance cost.
- [ ] Pasture shows rest days, residual height and stocking density before grazing.
- [ ] A predator control shows permits, decay and the paddock it protects.
- [ ] A guardian dog is assigned to a specific mob and that assignment is visible.
- [ ] A copper-bearing mineral is flagged as unsafe for sheep before it is fed.
- [ ] Every sale outlet applies the same withdrawal, standstill and movement gate.
- [ ] No raw tool name, JSON or lot/animal id appears on a player surface; pickers show human names with head counts.
- [ ] Every quantity (head, mL, cm, days) is bounded, unit-labelled and defaulted; absent FEC or heat relief is "not measured", never zero.
- [ ] The drench and sale dialogs show current state next to the choice and the full deal before commitment; each ends in an in-dialog receipt.
- [ ] The Flock screen is axe-clean at 360 px with no horizontal overflow; a test names the annual gate and the FEC-evidenced drench dialog.

## Core dependencies (out of scope)

- Species lifecycle baselines, wool yield, FEC and resistance, pasture growth and predation are engine models; the UI displays their outputs.
- Wool, lamb and cull prices and processor rules are catalog/engine truth.
- Chore intervals, procedure skill and the annual shearing gate are engine rules; the UI surfaces the state and reason.
- Guardian-dog compatibility and copper thresholds are engine/catalog truth.
- If the engine cannot confirm heat relief after shearing, the card says "not measured" rather than claiming relief.
