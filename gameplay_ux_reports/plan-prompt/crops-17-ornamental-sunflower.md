# Ornamental / cut sunflowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-17-ornamental-sunflower.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard has real pollination and flower infrastructure: a field chip showing "% set", a shortfall and a "bee hazard at bloom" warning with "do not spray beside foraging hives at bloom" (`src/_astro/src/game/crop-plan.ts:286-313`), an apiary channel with hives in bloom, pollination contracts, delivery basis and settlement risk (`src/_astro/src/components/game/neighbours-desk.tsx:743-806`), "Place hives" / "Read pollination offers" options (`src/_astro/src/game/action-fields.ts:252,256`), and a florist bench with grade ladders, vase life and cull handling (`src/_astro/src/components/game/florist-bench.tsx:121-299`, `:489-531`). But the crop's identity is not protected: a lot whose product is plainly "sunflower" classifies as a **grain** with a 10% moisture band (`src/_astro/src/game/lot-quality.ts:707,791`), while only the token "ornamental" routes it to the flower class (`:604-618`, `:735-737`). There is no "cut flowers, not seed oil" label, no hive-cost/bloom-lift preview, no bloom meter, no per-grade price and no shared Sclerotinia rotation warning.

## What the prompt asks for

- Grow a cut-stem sunflower crop distinct from oilseed sunflower.
- Arrange pollination at bloom; a hired hive improves stem and bloom quality.
- Cut at the bloom stage, grade bunches (a/b/c/cull) and keep them cool.
- Sell in stems and bunches, never bushels or pounds.
- Understand the shared disease/rotation pressure with other sunflowers and beans.
- Guided Farm: field card with bloom meter, pollination chip and Hive card; Florist Orders inbox.
- Manual: guide, hive action, cut work order, grade inspector, cooler, florist market.
- AI cockpit: pollination, cut-timing and grade decisions with effect on bunch value.
- Hive density bounded (hives/acre, default 1) with live cost; spray product picker, bounded rate, dusk window choice.
- Zone/cutter/crew/cooler-slot pickers; derived read-only bunch count; sale quantity bounded by graded bunches in stems/bunches.
- Accessibility: numbers and words for bloom/stem quality, announced bee hazard, 360 px, 44 px, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| "Cut flowers, not seed oil" label everywhere | no | no | no | No crop label; class is inferred from product tokens (`lot-quality.ts:604-618`, `:707`) |
| Bloom meter and stem-quality outlook | no | no | no | Field card says bloom stage not published for flowers (`field-stand-card.tsx:591-594`); no stem-quality stars |
| Pollination status chip | yes | yes | partial | "% set" with shortfall and bee hazard (`crop-plan.ts:286-313`) |
| Hive card with density, cost and bloom lift | partial | partial | no | Apiary channel shows hives in bloom and contracts (`neighbours-desk.tsx:743-799`); "Place hives" option (`action-fields.ts:252`); no cost/lift preview |
| Bee-hazard warning before spraying | partial | partial | no | Chip detail says "do not spray beside foraging hives at bloom" (`crop-plan.ts:304-311`); spray product has a pollinator-friendly option (`action-fields.ts:890-891`) |
| Cut at bloom with stage gate | no | no | no | No cut dialog or bloom gate; generic harvest action (`action-catalog.ts:264-272`) |
| Grade mix a/b/c/cull | yes | yes | no | Florist grade ladder and mix (`processing-plan.ts:305-311`; `florist-bench.tsx:160-176`) |
| Cooler and vase life | partial | partial | no | Flower storage band 2-5 °C (`lot-quality.ts:934-960`); vase-life lines and no-cooler warning (`florist-bench.tsx:243-260`, `:406-412`) |
| Units in stems/bunches, never bushels | partial | partial | no | Bunch is defined as the sale unit in the glossary (`glossary.ts:865-868`); a plain sunflower lot reads grain moisture/test weight (`lot-quality.ts:791`) |
| Per-grade price and bunch sale gate | no | no | no | Price ladder not published (`florist-bench.tsx:489-494`; `flower-plan.ts:97-103`) |
| Shared Sclerotinia rotation warning | no | no | no | Rotation verdict shows consecutive years and reasons (`crop-desk.tsx:1990-2023`); no shared-host naming |
| Apiary contracts preview | partial | partial | no | "Preview only; accept contracts through the action desk" (`neighbours-desk.tsx:803-805`) |

## Gaps

- **The crop can be misclassified.** A lot named "sunflower" reads as grain with a 10% safe-moisture band (`lot-quality.ts:707,791`); only "ornamental" routes it to the flower class (`:604-618`, `:735-737`). A bushel-style label could leak onto a player surface.
- **No identity label.** Nothing says "cut flowers, not seed oil" where the crop or lot appears.
- **No hive economics.** The apiary channel is explicitly preview-only (`neighbours-desk.tsx:803-805`), and no cost or expected stem/bloom lift is shown before placement.
- **No bloom meter or cut gate.** The field card cannot publish bloom stage (`field-stand-card.tsx:591-594`).
- **Bee hazard is a warning, not a choice.** The chip says do not spray (`crop-plan.ts:304-311`), but there is no "spray at dusk or skip" decision.
- **No shared-host rotation warning** and no per-grade price.

## Proposed UX

- **Crop identity label.** Wherever the crop or its lots appear: "Ornamental sunflowers — cut flowers, not seed oil". Units are stems or bunches with `glossary.ts:865-868` as the definition; a stray bushel or pound label is a defect.
- **Field card and Hive card.** Keep the pollination chip (`crop-plan.ts:286-313`), add bloom percentage and stem-quality stars once published, and a Hive card with density (default 1 hive/acre), live cost, expected stem/bloom lift range and a "place before bloom" deadline. Apiary contracts are opened through the action desk, never accepted from the preview card (`neighbours-desk.tsx:803-805`).
- **Spray dialog.** Product picker, bounded rate and a window select where "dusk" is a choice, not typed text; with hives present a bee-hazard warning offers "spray at dusk or skip", paired with icon and sentence, never colour alone. Reuse `language.ts:55` ("Use the apiary tools for bees") where relevant.
- **Cut review and grade inspector.** Zone/cutter/crew/cooler-slot pickers, derived read-only bunch count, grade range, stem length and rain/wind risk on one card before Confirm; grade inspector describes stem length, bloom openness and petal damage for each a/b/c/cull rung (`processing-plan.ts:305-311`; `florist-bench.tsx:221-282`).
- **Cooler and florist market.** Capacity, temperature/humidity and freshness per lot; per-grade bunch price and standing orders once published, otherwise "market price not published". Culls route to the cull channel or disposal with no cash (`flower-cull-tray.ts:49-121`).
- **Rotation warning.** When planning the next crop, name the shared Sclerotinia pressure with sunflower and dry bean; build on the rotation reasons list (`crop-desk.tsx:2013-2023`).
- Reuse **Records/Crop guide**, **farm map**, **field card**, **neighbours desk**, **action dialog**, **florist bench**, **storage desk**, **market desk**, **inbox**, **suggestions** and the **AI cockpit**; no new desk.

## Data and server needs

- Publish a distinct crop identity (or a handling class) so ornamental sunflower never falls into the grain branch (`lot-quality.ts:735-737`).
- Publish hive density cost and expected stem/bloom lift range on the apiary projection; contracts are currently preview-only (`neighbours-desk.tsx:803-805`) and hive supply pressure is not modelled (`apiary-plan.ts:559`).
- Publish bloom stage, stem-quality outlook and a bloom-stage cut gate.
- Publish shared Sclerotinia pressure with sunflower and dry bean at plan time.
- Publish per-grade bunch price and cooler capacity.
- Redaction: unpublished price/hive figures read "not published", never zero.

## Accessibility

- Bloom and stem quality show numbers and words, not just icons; bee-hazard warnings are announced with icon plus text.
- Keyboard path through hive, spray, cut, grade, cool and sell; units always spelled out; reduced motion keeps the bloom meter readable.
- At 360 px hive card, cut review and florist panel stack in one column with no horizontal overflow; hive and grade controls at least 44 px.
- Axe reports no serious/critical violations; pollination chip's accessible name reads "Hive nearby" or "No hive", matching visible text.

## Player mental model and learnability

- **Prerequisites:** grown a cut flower or pollinated crop; knows a bunch lot can carry a grade.
- **Likely misconception:** this is the oilseed sunflower crop. The identity label and stem/bunch units must appear everywhere.
- **First success:** place a hive before bloom, see stem quality improve, cut one bunch lot at open bloom and sell it.
- **Teaching order:** cut flowers versus seed oil, hives and stem quality, bloom cutting, grading, cooler, florist orders, shared rotation pressure.
- **Safe practice:** first block is guided; hive card shows cost and lift before placement.

## Usability risks

- **Spraying at bloom with hives present** - prevention: bee-hazard warning offers dusk or skip; recovery: pollination-impact line explains any grade loss.
- **Mixing up with oilseed sunflower** - prevention: identity label and stem/bunch units everywhere; recovery: lot card confirms crop and channel.
- **Cutting too early** - prevention: bloom meter and cut review warn of short stems; recovery: grade inspector explains the result.
- **Premium expected without pollination** - prevention: chip reads "No hive" beside the outlook; recovery: late hive offered if the window allows.
- **Bee-hazard warning carried by colour alone** - prevention: icon plus sentence plus dusk/skip choices; recovery: pollination-impact line explains loss.
- **Cut blocked by cooler space with no reason** - prevention: button says "Cooler full" with free count; recovery: same line opens the cooler.

## Emotional experience and pacing

- **Before:** cheerful ambition — growing sunshine by the stem.
- **During:** bright bloom-and-cut stretch with hives and weather to watch.
- **After:** pride in a full, tall bunch, or a clean timing lesson.
- **Peak and ending:** the opened hive lifting stem quality is the peak; florist sale ticket is the ending. Remove "just small oilseeds" feeling.

## Juice and feedback moments

- **Hive arrives** (level 2): bee glyphs cross blooms and stars fill; reduced motion: stars and number; sound: opt-in buzz.
- **Bunch cut** (level 2): stems line up with a grade preview; reduced motion: bunch card; sound: opt-in snip.
- **Florist sale** (level 3): price per bunch counts up by grade; reduced motion: final numbers; sound: opt-in chime. Policy from `juice.ts:4-34`.

## Open questions

- Will a distinct label stop confusion with oilseed sunflower across a whole season?
- Does a stem-quality star display communicate more than a letter grade?
- How early must the hive deadline be stated so a missed hive feels fair?

## Acceptance criteria

- [ ] The crop is labelled cut flowers, distinct from oilseed sunflower, everywhere.
- [ ] Pollination has a visible, explained effect on stem or bloom quality.
- [ ] All quantities read stems or bunches — a bushel or pound label fails.
- [ ] Cutting is gated on bloom stage and the block reason is shown.
- [ ] Cooler capacity and freshness are visible before and after a cut.
- [ ] Grades and prices are inspectable before sale.
- [ ] Keyboard-only loop; hive density, spray rate and sell quantity bounded and unit-labelled.
- [ ] Hive and spray dialogs show cost, effect range and bee hazard before commitment and end in receipts.
- [ ] No raw tool name, JSON or id appears on player surfaces.
- [ ] Cut review and florist panel fit 360 px with no overflow and no serious/critical axe violations.

## Core dependencies (out of scope)

- Distinct crop id, stem/bunch unit and florist grades in the catalog and server.
- Pollination-boost response and bloom-stage cut gate as live mechanics.
- Cooler asset, bunch capacity and nightly stem decay.
- Shared pathogen/rotation group with sunflower and dry bean exposed at plan time.
