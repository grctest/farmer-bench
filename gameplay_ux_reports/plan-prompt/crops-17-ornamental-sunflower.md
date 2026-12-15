# Ornamental/sunflower cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-17-ornamental-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the crop exists as its own ornamental id with bunch pricing and florist grades, and the field strip already names pollination shortfall and a bee hazard, but the "not seed oil" distinction, the hive card, the stem-quality outlook, the cooler check and the shared-Sclerotinia rotation warning have no dedicated surface.

## What the prompt asks for

- Grow a cut-stem sunflower distinct from the oilseed sunflower.
- Arrange pollination at bloom; a hired hive is a real input that improves stem and bloom quality.
- Cut at the bloom stage, grade bunches (a/b/c/cull) and keep them cool.
- Sell in stems and bunches, never bushels or pounds.
- Understand shared disease/rotation pressure with other sunflowers and dry beans.
- Guided Farm: a Cut sunflowers field card with a bloom meter, a pollination chip and a Hive card, plus a Florist Orders inbox.
- Manual: the crop guide, hive arrangement, cut work order, grade inspector, cooler and florist market.
- AI cockpit: pollination, cut-timing and grade decisions with their effect on bunch value.
- A bee-hazard warning at bloom with "spray at dusk or skip", and no bushel label anywhere.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Distinct cut-flower label everywhere | partial | partial | no | The catalog names it "Ornamental sunflowers (cut stems)" (`sunflower_flowers.json:3`) beside "Sunflowers" (`sunflower.json:3`), and the crop card prints that name (`crop-desk.tsx:385-450`); no "not seed oil" sentence exists and the glossary has no sunflower entry. |
| Pollination status chip | yes | no | no | The field risk strip shows set % and shortfall plus "bee hazard" (`crop-plan.ts:266-287`) from the field observation. |
| Hive card: density, cost, lift, deadline | no | no | no | No field-level hive card; hive facts show placement, siting hazard and bloom overlap in the Apiary desk (`apiary-desk.tsx:95-195`). |
| Place or arrange hives | partial | partial | no | `manage_bees` is curated (`action-catalog.ts:1094-1100`) with a "Place hives" option (`action-fields.ts:244-260`); the Apiary desk has a Siting tab (`apiary-desk.tsx:734-822`) but nothing prefills a flower field. |
| Bee-hazard warning with dusk or skip | partial | partial | no | The chip warns (`crop-plan.ts:280-285`) and the engine refuses a bloom-restricted spray while colonies forage (`application-constraints.ts:447-458,618-626`); no dusk option exists anywhere and the spray form only curates water volume and nozzle (`action-fields.ts:319`). |
| Cut at bloom and grade | partial | partial | no | Repeat-cut harvest gating works (`registry-work-order-harvest.ts:279-305`); grade is engine-assigned and shown in the bench (`florist-bench.tsx:209-305`), with no grade inspector. |
| Stem-quality outlook or stars | no | no | no | Stem length appears only on harvested lots (`protocol.ts:1490-1510`, `florist-bench.tsx:213-218`); nothing predicts it on the field. |
| Stems and bunches, never bushels | yes | yes | no | `bunch` is a unit option (`action-fields.ts:225`), the glossary defines bunch (`glossary.ts:863-869`), and `FLOWER_BUNCH_ONLY` copy exists (`language.ts:86`). |
| Shared Sclerotinia rotation warning | no | no | no | The host group is in the engine (`crop-quality.ts:1654-1682`) but the rotation UI shows only the previous crop and a penalty multiplier (`crop-plan.ts:491-532`, `crop-desk.tsx:1918-2032`). |
| Cooler visible before and after a cut | partial | partial | no | The bench shows holding temperatures and a no-cooler warning (`florist-bench.tsx:307-372`); the cut form does not check cooler space (`action-catalog.ts:259-268`). |
| Florist buyer panel | partial | partial | no | The bench shows one market price and the grade ladder (`florist-bench.tsx:209-305,419-456`); `settle_florist_demand` is a crop-plus-quantity form (`action-fields.ts:907-910`), with no standing orders. |
| Pollination, cut and grade effect on bunch value | no | no | partial | The transcript lists calls (`RunDetail.tsx:642-669`); there is no per-field pollination or bunch-value timeline. |

Legend: yes = the surface carries the requirement end to end; partial = a projection or control exists but the decision is incomplete; no = nothing player-facing exists; every evidence cell names the component, module or route.

## Gaps

- The only thing separating ornamental sunflowers from the oilseed crop is the catalog name; there is no repeated "cut flowers, not seed oil" label and no sunflower glossary entry.
- The pollination badge is unreachable for flowers: `ProduceGuideCard` returns early unless the handling class is produce (`crop-desk.tsx:284-297`), so `pollination_dependent` never appears in the crop guide even though both flower crops set it (`cut_flowers.json` flags, `sunflower_flowers.json:51-52`).
- There is no Hive card on the field: no hives per acre, no cost, no expected stem/bloom lift and no "place before bloom" deadline. The Apiary desk is a separate destination (`apiary-desk.tsx:32-40`).
- The bee hazard is a chip and a hard refusal, but the spray dialog neither previews the hazard nor offers a dusk/skip choice; no dusk input exists in any tool.
- Stem quality is invisible until after harvest; there is no stars or outlook row on the field, and no explanation that pollination lifts it.
- Shared pathogen pressure is engine truth that never reaches the player: the Sclerotinia group includes oilseed sunflower, ornamental sunflower, cut flowers and dry bean (`crop-quality.ts:1654-1682`), but the rotation verdict only speaks of the same crop id.
- The cooler is not checked before cutting, `hold_flowers` is effectively unreachable from curated actions (`action-catalog.ts:830-836,2656-2658`), and there is no grade inspector.
- The four-cut strip and bloom meter are missing, as with cut flowers; the stand card shows only GDD to the next cut (`field-stand-card.tsx:573-594`).
- Florist demand is a form, not an order book; a player cannot see what the florist wants by grade before selling.
- The AI cockpit does not connect a hive placement or a spray decision to the resulting bunch grade.

## Proposed UX

- **Field card with a mode label.** "Ornamental sunflowers - cut flowers, not seed oil" at the top, a bloom meter, stem-quality stars, a pollination chip ("Hive nearby" / "No hive") that opens the Hive card, and water/nitrogen stress chips.
- **Hive card.** Hives per acre stepper (default 1), live cost, expected stem/bloom lift range, and a "place before bloom" deadline; it prefills `manage_bees` with the field and the place action.
- **Bee-hazard banner in the spray dialog.** Icon plus sentence plus choices: "Spray at dusk" only if the engine supports a dusk window, otherwise "Skip or wait" with the refusal explained before the rate is confirmed.
- **Cut review.** Bunch estimate, grade range, stem length, rain/wind risk and a cooler-space check; a full cooler blocks with Sell, Cull or Hold.
- **Grade inspector and cooler card.** The same letter-word-shape badges, shelf freshness and warm warning as cut flowers, with the sunflower stem length and bloom openness named as the grade inputs.
- **Florist orders panel.** Standing orders by grade, price per bunch and terms; settle one order at a time with a receipt.
- **Rotation warning.** When planning the next crop, a chip "Sclerotinia host last year (sunflower or dry bean)" with the interval and the reason, sourced from the host group.
- **Guide entry.** "Cut sunflowers versus seed sunflowers": unit (bunch vs bushel), end use (florist vs crush), pollination need, and the shared pathogen.
- **AI cockpit.** Read-only rows: hive placed, spray day, cut number, grade mix and bunches sold.
- Primary flow: notice bloom and pollination -> place a hive before bloom -> cut at open bloom (review) -> cool and grade -> sell to a florist -> plan the next block with the rotation chip.

## Data and server needs

- Project the shared pathogen host group at plan time, e.g. a `pathogenGroup` name on the rotation view (`crop-quality.ts:1654-1682`).
- Publish hive density, cost, expected lift and the bloom deadline for a field; the apiary already knows bloom overlap and siting hazard (`apiary-plan.ts:116-124,527-545`).
- Publish the bloom stage share and cut window dates from `sunflower_flowers.json:6-20`.
- Add cooler capacity and used bunches to the cut context; `hold_flowers` already enforces it server-side (`storage.ts:1785-1805`).
- Project a stem-quality outlook (length, bloom openness) from the stand or the latest cut history.
- Fix the crop-guide guard so ornamental crops can show their pollination flag (`crop-desk.tsx:284-297`).
- Curate `hold_flowers` and the hive placement action with field prefill (`action-catalog.ts:830-836,1094-1100`).
- If a dusk spray window is wanted, it is a core engine input, not a label.

## Accessibility

- Bloom and stem quality show numbers and words, not icons alone.
- Bee-hazard warnings are announced and shown with an icon plus text, and the choice buttons say what they do.
- Keyboard path through hive, spray, cut, grade, cool and sell; `ActionDialog` traps focus and returns it (`action-dialog.tsx:137,217-230`).
- Units are always spelled out; reduced motion keeps the bloom meter readable.
- The hive card, cut review and florist panel fit 360 px in one column; hive and grade controls are at least 44 px targets.
- The pollination chip's accessible name reads exactly "Hive nearby" or "No hive", matching its visible text.

## Player mental model and learnability

- **Prerequisites:** the student has grown a cut flower or a pollinated crop and knows a bunch lot can carry a grade.
- **Likely misconception:** this is the oilseed sunflower crop. The label must appear wherever the crop does, and the glossary must define the difference.
- **First success:** place a hive before bloom, see stem quality improve, cut one bunch lot at open bloom and sell it to a florist.
- **Teaching order:** cut flowers versus seed oil, hives and stem quality, bloom-stage cutting, grading, the cooler, florist orders, then shared Sclerotinia pressure.
- **Safe practice:** the first block is guided - plant, watch, cut one bunch lot, sell - and the hive card shows cost and expected lift before placement.

## Usability risks

- **Spraying at bloom with hives present** - prevention: the warning offers dusk or skip; recovery: a pollination-impact line explains any grade loss.
- **Mixing the crop up with oilseed sunflower** - prevention: the cut-flower label and stem/bunch units everywhere; recovery: the lot card confirms the crop and channel.
- **Cutting too early** - prevention: the bloom meter and cut review warn of short stems and tight blooms; recovery: the grade inspector explains the result.
- **Expecting a premium without pollination** - prevention: the chip reads "No hive" beside the stem outlook; recovery: a late hive is offered if the window allows.
- **Trust risk: the expected lift read as a guarantee** - prevention: the hive card labels the lift a range and the chip says "settled" only for the observed set %; recovery: the sale receipt shows the actual grade mix.
- **A Cut blocked by cooler space with no visible reason** - prevention: the button says "Cooler full" with the free-space count; recovery: the same line opens the cooler to sell or cull.

## Emotional experience and pacing

- **Before:** cheerful ambition - growing sunshine by the stem.
- **During:** a bright, busy bloom-and-cut stretch with hives and weather to watch.
- **After:** pride in a full, tall bunch, or a clean lesson about timing.
- **Peak and ending:** the hive lifting stem quality is the peak; the florist sale ticket is the ending. Remove the feeling that these are just small oilseeds.

## Juice and feedback moments

- **Hive arrives** (level 2): bee glyphs cross the blooms and the stem-quality stars fill; reduced motion: stars and number; sound: opt-in buzz.
- **Bunch cut** (level 2): stems line up into a bunch with a grade preview; reduced motion: the bunch card appears; sound: opt-in snip.
- **Florist sale** (level 3, milestone): the price per bunch counts up by grade; reduced motion: final numbers highlighted; sound: opt-in register chime.

## Open questions

- Will a distinct label be enough to stop confusion with the oilseed crop across a whole season?
- Does the stem-quality star display communicate more than a single letter grade?
- How early must the hive deadline be stated so a missed hive feels fair?

## Acceptance criteria

- [ ] The crop is clearly labelled as cut flowers, distinct from oilseed sunflower, everywhere it appears.
- [ ] Pollination has a visible, explained effect on stem or bloom quality.
- [ ] All quantities are in stems or bunches, never bushels or pounds.
- [ ] Cutting is gated on the bloom stage and the reason for a block is shown.
- [ ] Cooler capacity and freshness are visible before and after a cut.
- [ ] Grades and prices are inspectable before sale.
- [ ] Keyboard-only play completes the loop.
- [ ] Hive density, spray rate and sell quantity are bounded, unit-labelled and defaulted; none accepts free text where a picker exists.
- [ ] The hive and spray dialogs show cost, effect range and the bee hazard before commitment, and each ends in a receipt.
- [ ] Every quantity on every surface reads in stems or bunches - a bushel or pound label fails the test.
- [ ] The cut review and florist panel at 360 px have no horizontal overflow and no serious or critical axe violations.
- [ ] The next-crop planner names the shared Sclerotinia host group.

## Core dependencies (out of scope)

- A distinct crop id, stem/bunch unit and florist grades must exist in the catalog and server.
- The pollination-boost response and the bloom-stage cut gate must be live mechanics, not notices.
- The cooler asset, bunch capacity and nightly stem decay are server-side systems.
- The shared pathogen/rotation group with sunflower and dry bean must be exposed at plan time.
- A dusk spray window would need engine support; without it the UI can only offer skip or wait.
