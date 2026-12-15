# Cut flowers (repeat-cut bouquet flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-16-cut-flowers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Florist bench is a genuine flower enterprise surface with a grade mix, vase life, cooler temperatures, a sale gate and packing-line estimates, and the stand card counts cuts and GDD, but there is no bloom meter, no four-cut plan, no player grading, and the cooler-hold verb is not reachable from any curated flower action.

## What the prompt asks for

- Plan four cuttings a season and manage the stand so it regrows after each cut.
- Cut at the flowering stage, not too early (short stems) or too late (faded, seeding).
- Grade bunches honestly (a/b/c/cull) and understand what each grade earns.
- Move bunches into the cold chain quickly and keep temperature and humidity in range.
- Teach why a warm cooler quietly destroys value overnight.
- Guided Farm: a Cut flowers field card with a four-cut counter and bloom meter, a Cooler card and a Florist Orders inbox.
- Manual: the crop guide, cut work order, grade inspector, cooler hold action and florist market sale.
- AI cockpit: a per-cut cycle view of bloom decisions, cooler nights, grades and bunch sales.
- Receipts inside dialogs, a keyboard loop, and no colour-only grade badge.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Four-cut counter and plan | partial | no | no | The stand card shows "2 of 4 this year" and GDD to the next cut (`field-stand-card.tsx:573-594`); the catalog cut windows (`cut_flowers.json:6-20`) are not projected, and there are no cut dots. |
| Bloom meter | no | no | no | The stand card states plainly "Bloom stage: Not published" (`field-stand-card.tsx:590-592`); only GDD to the next cut is shown. |
| Cut at flowering, gated | yes | partial | no | The harvest verb is curated (`action-catalog.ts:259-268`) and the engine gates repeat cuts on flowering inside a cut window (`registry-work-order-harvest.ts:279-305`); the refusal is the generic "crop is not mature" copy (`language.ts:143`). |
| Cut review with cooler-space check | no | no | no | The harvest form is generic (`action-catalog.ts:259-268`); cooler capacity is checked only when holding, after the cut (`storage.ts:1785-1805`). |
| Grade bunches a/b/c/cull | no | no | no | Grade is state-derived by the engine (`crop-zones.ts:1314-1360`); the bench displays it and the ladder (`florist-bench.tsx:209-305,419-456`), but there is no grading action or grade inspector. |
| Cool the bunches | no | partial | no | `hold_flowers` exists (`storage.ts:1745-1830`) but the only curated storage verb is dry grain (`action-catalog.ts:830-836`), and the specialist fallback excludes a tool already covered (`action-catalog.ts:2656-2658`). |
| Cooler card: capacity, temp, RH, shelves | partial | partial | no | The bench shows holding temperatures and a no-cooler warning (`florist-bench.tsx:307-372`); structure capacity is in the Storage desk (`storage-desk.tsx:390-415`); no bunch-denominated shelves or days-held card. |
| Florist orders inbox | partial | partial | no | `settle_florist_demand` is a curated form with crop and quantity (`action-catalog.ts:1322-1327`, `action-fields.ts:907-910`); the demand cap appears in the bench (`florist-bench.tsx:183-186`), but there is no order book. |
| Warm-cooler loss attributed | partial | partial | no | The bench says cooling preserves but does not upgrade grade (`florist-bench.tsx:307-315`) and flags wilting; the sale gate names cooler and vase-life blocks (`flower-plan.ts:27-115`); no nightly report exists. |
| Sale price by grade | partial | partial | no | One market price per product beside the lot (`florist-bench.tsx:261-265`); the A/B/C ladder and cull price are explicitly not projected (`florist-bench.tsx:419-424`). |
| Bunch and stem units | yes | yes | no | `bunch` is a unit option (`action-fields.ts:225`), the glossary defines bunch and vase life (`glossary.ts:856-874`), and `FLOWER_BUNCH_ONLY` has copy (`language.ts:86`). |
| Season recap of bunches by grade | no | no | no | The recap has forage and irrigation rows (`season-recap.ts:560-571`) but no flower lines. |
| Per-cut cycle view | no | no | partial | The run transcript lists calls (`RunDetail.tsx:642-669`); harvest maps to crops (`decision-trace.ts:69`) but there is no bloom/cooler/grade timeline. |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- The bloom meter cannot be built honestly today: the catalog has a flowering maturity stage and four windows (`cut_flowers.json:6-20`), but the field surface says the bloom stage is not published (`field-stand-card.tsx:590-592`).
- The four-cut plan is one sentence, not a plan: no dots, no next-window date, no stem-length outlook and no stand health.
- The cut has no review: no bunch estimate, no grade range, no cooler reservation and no crew hours before committing (`action-catalog.ts:259-268`).
- Cooler space is checked after the cut, inside `hold_flowers` (`storage.ts:1785-1805`), so a full cooler is discovered too late.
- The hold verb is effectively unreachable in Guided Farm: `manage_storage` is already covered by the dry-grain definition, so the specialist fallback never offers it (`action-catalog.ts:830-836,2656-2658`).
- The bench infers cooler readings from held lots (`florist-bench.tsx:82-95,316-328`); it cannot show capacity in bunches, shelves, or days held per shelf.
- Grade is engine-assigned and the player never grades; there is no inspector explaining the defects behind A versus C, only a haircut ladder (`florist-bench.tsx:419-456`).
- Florist demand is a two-field form, not an order book: no standing orders, contract terms or per-grade price (`action-fields.ts:907-910`).
- There is no mandatory "Cool now" step or countdown after cutting, so a delayed cool has no visible freshness penalty at the moment of delay.
- Warm-cooler loss is not attributed in a nightly report; it shows up indirectly as lower vase life (`florist-bench.tsx:235-252`) and a blocked sale gate (`flower-plan.ts:48-75`).
- The price ladder is missing; the bench admits it is a settlement input not projected (`florist-bench.tsx:419-424`).
- The season recap ignores flowers entirely, so there is no "best cut" or cooler-loss ending.

## Proposed UX

- **Four-cut strip on the field card.** Four dots with done/next/missed states, a bloom meter (GDD share plus stage name), stem outlook, next window date and stand health; one primary Cut verb.
- **Cut review dialog.** Bunch estimate, grade range, reserved cooler shelf, crew hours and weather risk on one card; if no shelf is free, block with "Free space or cull first" and offer Sell, Cull or Hold.
- **Mandatory Cool now step.** Immediately after the cut, a countdown card with a prefilled hold form (lot, shelf, nights 1-14) and the freshness penalty shown as it accrues; "Cool now" is the default button.
- **Cooler card.** Capacity in bunches, a temperature and humidity gauge, shelves by lot with days held and a freshness bar; warm shelves carry a worded warning, not just colour.
- **Grade inspector.** Stems, bloom condition and defects with a picture and a sentence per grade; badges pair the letter, the word and a shape ("A - premium").
- **Florist orders panel.** Standing orders by grade, price per bunch and terms; settle one order at a time with a receipt.
- **Sale receipt.** Bunches by grade, market quote, grade haircut, net; cull earns little and says why.
- **Season recap.** Bunches sold by grade, cooler losses, best cut of the year.
- **AI cockpit.** A read-only per-cut table: cut number, day, bloom stage, grade mix, cooler nights, bunches sold.
- Primary flow: field card -> Cut (review) -> Cool now (countdown) -> Grade inspector -> Sell or Hold -> receipt -> next flush.

## Data and server needs

- Publish the bloom stage share and the current cut window dates from the catalog cutting plan (`cut_flowers.json:6-20`) beside `flowerCutting` (`field-stand-card.tsx:225-240`).
- Expose cooler capacity, used bunches, shelf list and holding setpoints as a flower-cooler view; the storage structure already carries capacity (`storage-desk.tsx:390-415`) and `hold_flowers` enforces it (`storage.ts:1785-1805`).
- Curate a `cool-flowers` action over `hold_flowers`, or add `hold_flowers` to the existing storage action's choice list so it is reachable (`action-catalog.ts:830-836`).
- Project florist order terms and the demand headroom into the flower enterprise view (`protocol.ts:3123-3143`).
- Project the grade price ladder or keep the "not published" note; do not invent a price.
- Add flower rows to the season recap from the flower enterprise budget (`flower-enterprise` fields, `observation.ts:3209-3273`).
- Attribute nightly cooler decay to a journal line with lot, temperature and grade step.
- Keep `vaseLifeDaysRemaining`, grade, stem length, bloom count, turgor and damage on the storage lot view (`protocol.ts:1490-1510`).

## Accessibility

- The bloom meter shows a text percentage and stage name, never a bare ring.
- Grade badges pair the letter, the word and a shape; colour is redundant (`florist-bench.tsx:19-38`).
- Cooler temperature is announced on focus and in the nightly summary.
- Full keyboard path through Cut, Cool, Grade and Sell; `ActionDialog` traps focus and Escape returns it (`action-dialog.tsx:137,217-230`).
- Reduced motion stops bloom and freshness animations but keeps the values.
- The cut review, grade inspector and cooler fit 360 px in one column; grade tiles and cooler shelves are at least 44 px targets.
- The grade badge's accessible name reads "A, premium", matching the visible letter and word.

## Player mental model and learnability

- **Prerequisites:** the student has harvested a specialty crop, can read a bloom stage, and knows a lot can carry a grade.
- **Likely misconception:** flowers keep on the field once cut. The mandatory Cool now step with its countdown must show freshness falling immediately.
- **First success:** complete one guided cut, see the a/b/c grade mix, cool the bunches and sell a premium bunch.
- **Teaching order:** the four-flush cycle, cutting at bloom, grading, the cold chain, cooler capacity, florist orders, then stand termination after cut 4.
- **Safe practice:** the first cut is guided end to end, and the cut review shows the grade range and the cooler check before committing.

## Usability risks

- **Cutting with a full cooler** - prevention: the cut dialog checks cooler space and blocks with "Free space or cull first"; recovery: it offers Sell, Cull or Hold from the same card.
- **Delaying the cool step** - prevention: the Cool now countdown is mandatory; recovery: the freshness penalty is shown immediately and attributed to the delay.
- **Cutting too early or too late** - prevention: the bloom meter names the stage and the stem outlook; recovery: the grade inspector explains short stems or faded, seeding blooms.
- **Trusting a warm cooler** - prevention: warm shelves carry a worded warning and the temperature; recovery: the nightly report attributes the grade loss and offers a salvage sale.
- **Trust risk: a grade badge carried by colour alone** - prevention: every badge pairs letter, word and shape; recovery: the inspector lists the defects that produced the grade.

## Emotional experience and pacing

- **Before:** florist excitement - armfuls of colour ahead.
- **During:** a brisk, rhythmic cut-grade-cool rush against the decay clock.
- **After:** delight at a premium bunch sale, or a clear reason a lot went cull.
- **Peak and ending:** the first bouquet graded A is the peak; the season recap of best cut and cooler losses is the ending. Remove the panic of a silent cooler failure.

## Juice and feedback moments

- **Bunch lot graded** (level 2): the grade badge settles with its letter, word and shape; reduced motion: text badge only; sound: none.
- **Bunches enter the cooler** (level 2): the freshness bar resets and the shelf fills; reduced motion: the bar value updates; sound: opt-in cooler hum.
- **Nightly cooler report** (level 1): a warm shelf loses one freshness notch with the loss attributed; reduced motion: static values; sound: none.

## Open questions

- Is four flushes per season the right rhythm, or does it exhaust the player before cut 4?
- How much cooler management is fun before it becomes babysitting?
- Do grades a/b/c/cull teach market judgement, or only a price ladder?

## Acceptance criteria

- [ ] A student can cut, grade, cool and sell bunches without reading JSON or a tool name.
- [ ] Cooler capacity is checked before a cut is confirmed.
- [ ] Every bunch lot shows grade, cooler history and price before sale.
- [ ] The four-cut counter and regrowth are visible after each cut.
- [ ] Cull handling is clear and never pays cash.
- [ ] Warm-cooler losses are attributed and recoverable.
- [ ] The flow works keyboard-only with reduced motion.
- [ ] Zone, cooler slot and buyer are pickers; no typed ids appear on the cut or sale surface.
- [ ] The bunch count is derived and read-only, and the sale quantity is bounded by the graded lot.
- [ ] The cut review shows the cooler reservation and grade range before commitment, and the cut ends in a receipt.
- [ ] The cooler and grade inspector at 360 px have no horizontal overflow and no serious or critical axe violations.
- [ ] Every grade badge carries letter, word and shape, never colour alone.

## Core dependencies (out of scope)

- The cut counter must be published in field status for the four-cut UI to be truthful.
- A hard cooling gate immediately after cutting is a core guarantee; without it the UI can warn but cannot enforce.
- A bunch unit with florist grades, a bunch-denominated cooler and nightly decay must exist server-side.
- Per-cut Celsius GDD and the flowering maturity gate must be exposed, or the bloom meter is decoration.
- Whether the player grades bunches or the engine assigns grades is a core design decision; the current engine assigns them.
