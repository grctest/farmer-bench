# Cut-flower farmer (annual repeat-cut bunch enterprise) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/92-flower-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree does run a real repeat-cut flower enterprise: the stand card reports "Flower cuts X of Y this year · next cut after N GDD" (`src/_astro/src/components/game/field-stand-card.tsx:575-590`), the Florist bench renders graded lots, vase-life days, grade ladder, cull share and bunch headroom (`src/_astro/src/components/game/florist-bench.tsx:78-134,148-204,220-295`), and the lot passport carries a cut number (`src/_astro/src/game/lot-quality.ts:405-429`). But the experience is scattered across three desks, there is no dedicated Flower desk or stand workspace, no cut panel that says the stand stays open, the florist sale is a two-field form, and the stand card now states plainly that bloom stage is **not published** (`:592-593`) — an honest gap the UI must surface rather than invent.

## What the prompt asks for

- Discover a bloom-capable crop, its sale unit (stems or bunches), cooling support, buyers and next step before spending.
- Establish the stand: seed or plugs, transplants where supported, with acreage, unit and expected first-bloom date.
- Tend the bloom: scout, spray with label and re-entry, irrigate, greenhouse, and show flowering stage and heat sensitivity changing quality.
- Cut and keep cutting: each cut mints its own lot with its own labour and energy, increments the cut count, leaves the stand open.
- Grade, bunch and cool: stems into graded bunches, shelf life ticking down, one visible spoilage event.
- Sell to florists: a ticket with standing, capacity, grade and a settled price that ignores a typed price.
- Cull a lot with a reason and a loss line, never a silent disappearance.
- Warn on a closing window, heat at bloom, spray in bloom, a full cooler and shelf life under two days.
- Never hide that the price is settled, a grade is a band, or a stand is exhausted after its final cut.
- End every cut, grade, cool, sale and cull in an in-dialog receipt with "Cut another" / "Sell another".
- Show the deal before commitment: expected stems, grade band, crew hours and energy, cooler before -> after, and a labelled price estimate.
- Close the year with a recap separating "the enterprise works" from "it made money".

## Current UX support

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stand card: cuts taken, expected cuts, GDD to next cut | partial | partial | no | `field-stand-card.tsx:575-590` shows cuts X of Y, GDD and enabling tool; bloom stage explicitly "Not published" at `:592-593` |
| Crop guide: unit, heat, expected cuts, shelf life | partial | partial | no | `cutting.windows` and `expected_cuts_per_year` exist in catalog (`src/farmbench/catalog/data/crops/cut_flowers.json:5-16`, `schemas.ts:189`) but the guide projects planting/harvest only; no bloom timeline surface |
| Establish: seed/plugs, transplants, acreage, first bloom | partial | partial | no | Nursery card shows cells, ready window, expected establishment (`nursery-card.tsx:64-184`); `order_input`/`plant_field` exist in the tool catalog; no first-bloom date |
| Tend: scout, spray label/REI, irrigate, greenhouse, heat | partial | partial | no | Generic `spray_field`/`scout_field`/`irrigate_field` forms; Pollinator/hive hazard lives in `pest-triage-wizard.tsx`; no flower-specific bloom-heat chip |
| Repeat cut: lot per cut, labour, cut count, open stand | partial | yes | no | Cut number published on lot passport (`lot-quality.ts:405-429`), engine mint suffix `-cutN` (`src/farmbench/engine/crop-zones.ts:1391`); no "stand stays open" copy anywhere |
| Grade, bunch and cool | partial | yes | no | Grade mix, ladder, shelf-by-grade, cooler temp/RH, labour/cooler/packing lines in Florist bench (`florist-bench.tsx:78-134,148-204,220-295`); `hold_flowers` under `manage_storage` |
| Shelf life and one-time spoilage | partial | partial | no | Vase-life days on lot rows with amber/red under 2/5 days (`florist-bench.tsx:243-256`); wilting notice (`:84-88`); glossary `vase-life` (`glossary.ts:856-861`) |
| Florist sale: standing, capacity, grade, settled price | partial | yes | no | `settle_florist_demand` card carries crop and quantity only; headroom/cap and per-crop cuts shown on bench (`florist-bench.tsx:193-204`); "market price not published" on lot rows (`:270-272`) |
| Cull with reason and loss line | partial | partial | no | Cull rows/actions computed from `flowerCullRows`/`flowerCullActions` (`florist-bench.tsx:131-136`) and `flower-cull-tray.ts`; loss line in enterprise panel |
| Bloom timeline with cuts and regrowth | no | no | no | Nothing projects `cutting.windows` to the client; only GDD to next cut is on the wire (`field-stand-card.tsx:584-585`) |
| Warnings: window, heat, spray in bloom, cooler full, shelf < 2 | partial | partial | partial | Cooler alerts and vase-life flags on bench (`florist-bench.tsx:84-114`); no window-closing or bloom-heat warning |
| In-dialog receipt with "Cut another"/"Sell another" | partial | partial | no | Generic step/preview/receipt stages with focus trap (`action-dialog.tsx:115,166,476-506`); no flower cut lines or repeat verb |
| Deal visible before commitment | partial | partial | no | Preview stage shows digest and before/after hash (`action-dialog.tsx:516-546`); no stems/grade/cooler/price block for flower actions |
| Enterprise recap: "works" vs "made money" | partial | yes | yes | Flower enterprise panel revenue/cost/margin/bunch cap/cuts (`finance-desk.tsx:1387-1429`, `protocol.ts:2818`); season recap has no flower rows |
| Empty state teaching the first cut | no | n/a | n/a | Florist bench returns `null` with no lots (`florist-bench.tsx:72`); no flower empty state or first-cut hint |

## Gaps

- **No Flower desk or stand workspace.** Flower facts are split between the stand card on the Field desk, the Florist bench inside Processing, and the enterprise panel in Money. A grower with no flower lots sees nothing flower-specific.
- **The stand card cannot show the season.** It explicitly says "Bloom stage: Not published - the engine reports cuts taken and GDD to the next cut instead" (`field-stand-card.tsx:592-593`). Catalog `cutting.windows` (`src/farmbench/catalog/crops.ts:172-186`) never reach the client, so "next window Jun 1-20" cannot be shown honestly.
- **The cut is a generic harvest.** The lot passport does carry `cut ${lot.cutNumber}` (`lot-quality.ts:428-429`) and the engine mints a `-cutN` suffix (`crop-zones.ts:1391`), but no surface says "cut 2 of 4; the stand stays open" or that the final cut clears the stand.
- **Stems are not a lot unit.** The catalog yields bunches and `FLOWER_STEMS_PER_BUNCH` is a mass conversion (`src/farmbench/engine/flower-contract.ts:46-49`); the prompt's "1,240 stems -> 40 bunches" teaching cannot be shown as a player-visible conversion.
- **The florist sale is two fields.** No lot picker, headroom readout, cull warning or price; the bench even says "market price not published" on lot rows (`florist-bench.tsx:270-272`). Caller prices must not settle, but no ticket shows the settled figure either.
- **A lot field is mislabeled.** The guided `manage_storage` form labels the lot field "Grain lot" even when the action is `hold_flowers` (`action-fields.ts:751-754`).
- **No teaching around flowers.** `hints.ts` has six generic entries and none mention cutting; `tutorial.ts` has no flower branch; the glossary has `vase-life`, `bunch`, `cool-chain` (`glossary.ts:856-884`) but no "bloom window" or "standing" entry.
- **Receipt is generic and Escape-thin.** The dialog's Escape handler only fires a dirty-discard prompt and explicitly returns in the receipt stage (`action-dialog.tsx:262-271`); dismissal relies on buttons, and some tools state "This cannot be previewed; confirming acts right away" (`:427-428`).

## Proposed UX

- **One Flower desk** as a tab in the existing farm-office desk family (reusing Desk/Card/Dialog building blocks, not a new shell): stand list left, selected-stand workspace right, one drawer open at a time.
- **Stand card (always visible):** crop and bloom glyph, a growth bar to flowering, `Cut 2 of 4 this season`, `Next cut after 340 GDD` (or `next window Jun 1-20` only when the engine publishes it), grade trend `A -> B`, and chips `Heat`, `Pest`, `Dry` with icon + word. When bloom stage is unavailable, keep the honest "Not published" wording rather than a fake bar.
- **Cut panel:** stand illustration, fraction/zone to cut, `Expected 118 bunches`, a grade bar with a table toggle, crew hours and the per-cut labour charge, and `Cut (2 of 4)`. Confirm copy: "The stand stays open; the next window opens after N GDD" and name the lot that will be minted.
- **Grading & cooler panel:** raw lots with grade and vase life; graded bunches with days remaining; a cooler strip with `held of capacity`, energy today, condition, and Build/Repair when the gate refuses. Reuse the Florist bench rows rather than a new table.
- **Florist channel panel:** one row per buyer with standing band, accepted grades, bunches it will take and a labelled price estimate; the settle ticket restates requested, sellable and culled bunches plus the engine price marked `set by the market`, with "market price not published" when absent.
- **Bloom timeline / empty state:** a horizontal window strip with completed cuts and projected regrowth plus a text summary; empty state "No stand yet. The Shop sells cut-flower seed or plugs; a bloom stand can be cut more than once."
- **Primary flow:** Flower desk -> stand card -> Cut -> review bunches/grade/labour/cut number -> confirm -> new lot and counter -> Grading & cooler -> Florist -> read headroom -> settle -> ticket. Raw tool forms stay in Manual; AI cockpit gets a read-only flower job view with codes.

## Data and server needs

- Add a bounded `DeskViews.flower` slice beside `flowerEnterprise` (`protocol.ts:2818`, `observation.ts:2702`) with per-stand crop, cuts taken, expected cuts, GDD, window start/end where published, last two cut grades, and heat/pest/moisture flags.
- Project `cutting.windows` (`flower-contract.ts:111-128`) through the crop guide rather than leaving it engine-only, or keep the honest "not published" line on the stand card.
- Publish cooler facts (capacity, held bunches, energy/day, condition) from the cooler structures; the bench currently only infers cooler records from generic records/alerts (`florist-bench.tsx:105-115`).
- Carry `cutNumber` and zone provenance on whole-field flower lots the way zone lots already do (`protocol.ts:1591`, `observation.ts:540`) so the stand card and lot passport agree.
- Extend `settle_florist_demand` preview with lot set, requested vs sellable vs culled, headroom, accepted grades and a labelled estimate; keep `redactSeeds`.
- Surface `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices (`language.ts:96`) in the inbox with a lot link and enabling action.

## Accessibility

- Keyboard path: Flower desk -> stand row -> Cut -> preview -> receipt, with focus trapped and restored (`action-dialog.tsx:166,282-284`). Because Escape is gated to a dirty-discard case (`:262-271`), provide an explicit Close/Back control and announce it.
- No colour-only state: bloom stage, heat, pest, grade, vase life and standing each carry icon + word; the grade bar has a table toggle.
- Units with tabular figures: `118 bunches`, `6.50/bunch`, `6 days vase life`, `3.5 °C`, `1,830 of 2,400 bunches` ("market price not published" when absent, never 0).
- At 360 px the stand card, cut panel and florist ticket stack in one column with no horizontal overflow; 44 px controls; axe clean with Cut and Sale dialogs open.

## Player mental model and learnability

- **Prerequisites:** flowers are cut and sold by the bunch; a stand can be cut more than once; buyers differ; cut flowers do not last forever.
- **Likely misconception:** a cut ends the stand like a grain harvest. Correction: the cut panel's "stand stays open" line and the `cut ${n}` on the lot passport (`lot-quality.ts:428-429`).
- **First success:** the first cut that mints a lot and grades into at least one sellable bunch on the Florist bench.
- **Teaching order:** stand and GDD window, cut and grade, cool and sell, repeat cuts, then heat/pest management. Reuse glossary `vase-life`, `bunch`, `cool-chain` (`glossary.ts:856-884`) and add bloom window and standing on first use.
- **Safe practice:** practice mode; a cut is previewed; a sale is inspectable; the first stand is small.

## Usability risks

- **The first cut is read as the harvest** - prevention: preview says `Cut 1 of 4 this season`; recovery: the counter and timeline show remaining cuts.
- **Bunches confused with stems** - prevention: every number names its unit and the conversion appears only if the engine publishes stems; recovery: lot passport unit and grade.
- **Shelf life forgotten in the cooler** - prevention: days remaining on every row, amber under two (`florist-bench.tsx:243-256`); recovery: inline Sell/Cull.
- **A typed price assumed to settle** - prevention: price read-only with `set by the market`, "market price not published" when absent (`florist-bench.tsx:270-272`); recovery: ticket shows the settled figure.
- **A florist option disabled with no reason** - prevention: buyer stays listed with "standing too low", "no order window", "accepts grade A only"; recovery: reason links to standing or next window.
- **An ungraded lot read as zero grade** - prevention: `ungraded` word (`florist-bench.tsx:43-46`), never `0% A`; recovery: grade action on the same row.

## Emotional experience and pacing

- **Before:** quiet anticipation - first green rows and first bud.
- **During:** attentive hands-on rhythm: cut, grade, cool, sell, again.
- **After:** satisfaction when a florist order fills; a small pang at a cull.
- **Peak and ending:** first fully sold cut; the ending is the last cut and the recap. Remove the treadmill feeling by showing what changed since the last cut: grade trend, vase life, headroom.

## Juice and feedback moments

- **First bloom** (level 3, milestone): stand bar fills and an `In bloom` chip appears; reduced motion: static chip; sound: gentle chime, opt-in. Only if the engine publishes bloom; otherwise a static "next cut after N GDD" chip.
- **Cut complete** (level 2): bunch count settles into the new lot and the cut counter ticks to 2; reduced motion: final numbers; sound: a snip, opt-in.
- **Florist sale settles** (level 3, milestone): ticket lines settle and standing nudges; reduced motion: final ticket; sound: warm register tone, opt-in.
- **Cull** (level 1): a neutral loss line, no celebration; reduced motion: static line; sound: none.

## Open questions

- Does a student feel the difference between cutting a stand and harvesting a field, or does it need a separate verb and animation?
- Is the bunch the right teaching unit, or should stems appear as a secondary count when the engine can publish them?
- Should grade be shown first as a letter, a percentage, or a price band?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The stand card shows cuts, expected cuts and GDD (or an honest "Not published" bloom state) before the first cut.
- [ ] A cut preview states that the stand remains open and which cut number this is.
- [ ] Stems and bunches are labelled with their unit; a conversion is shown only if the engine publishes stems.
- [ ] Each cut mints a lot with provenance and its own labour charge.
- [ ] Graded bunches show days of vase life, and spoilage happens once with a notice.
- [ ] A sale ticket shows grade, quantity, standing and the engine-settled price; a typed price never settles.
- [ ] A settle preview shows requested, sellable and culled bunches and headroom before commit.
- [ ] A disabled buyer or cooler slot carries its reason in visible text, and an ungraded lot is labelled, not zero.
- [ ] The Cut and Sale dialogs are keyboard-complete with a visible dismiss, axe-clean, and free of horizontal overflow at 360 px.
- [ ] A test names the repeat-cut behaviour: a second cut keeps the stand open, increments the cut number and mints a new lot.

## Core dependencies (out of scope)

- Stem-level lots, per-cut labour and repeat-cut regrowth are engine/catalog truth (`flower-contract.ts:46-49,111-128`, `src/farmbench/engine/labor.ts`); the UI shows what exists and an honest gap otherwise.
- Bloom stage, grade tables, vase-life days, heat sensitivity and channel prices are engine models; the stand card already says "Not published" when the model is absent (`field-stand-card.tsx:592-593`).
- Whether a flower cut/sale can proceed without a serviceable cooler is an engine gate; the UI shows the refusal, not a workaround.
- Per Night expiry notices and the bunch demand cap are engine-issued; the UI only surfaces them.
