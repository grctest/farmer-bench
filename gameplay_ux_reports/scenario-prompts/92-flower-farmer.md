# Cut-flower farmer (annual repeat-cut bunch enterprise) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/92-flower-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already runs repeat-cut windows, cut counters, vase-life decay, a cooler gate, state-derived florist grades and a flower-enterprise budget, and the processing desk renders a real Florist bench; but there is no Flower desk, no stand card with bloom stage or window dates, no cut panel that says the stand stays open, no florist channel panel, and the sale action is two bare fields that can silently cull the leftover bunches.

## What the prompt asks for

- Discover a bloom-capable crop before spending: its sale unit (stems or bunches), whether it can be cooled, who buys it, and the next step.
- Establish the stand honestly: order seed or plugs, raise and plant transplants where supported, and see acreage, unit and expected first bloom.
- Tend the bloom: scout, spray with label and re-entry respected, irrigate, manage the greenhouse, and see flowering stage and heat sensitivity change quality.
- Cut and keep cutting: each cut mints its own lot with its own labour and energy, increments the cut count, and leaves the stand open for the next window.
- Grade, bunch and cool: stems become graded bunches, shelf life ticks down in the cooler, spoilage happens once and visibly.
- Sell to florists: a ticket with buyer standing, capacity, grade and a settled price that ignores a typed price.
- Cull a lot with a reason and a loss line, never a silent disappearance.
- See warnings: window closing, heat at bloom, spray in bloom, cooler near full, shelf life under two days.
- Never hide: that a price is settled, that a grade is a band, or that a stand is exhausted after its final cut.
- End every cut, grade, cool, sale and cull in an in-dialog receipt with "Cut another" / "Sell another".
- Show the deal before commitment: expected stems, grade band, crew hours and energy, cooler before -> after, and a price band labelled as an estimate.
- Close the year with a recap that separates "the enterprise works" from "it made money".
- Teach the loop new -> mid -> later: one stand and the cut -> grade -> sell chain, then a second cut, a cooler and a cull, then staggered stands and premium buyers.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stand card: bloom stage, cuts taken, next window, grade trend, stress chips | partial | partial | no | `Flower cuts 1 of 4 this year · next cut after N GDD · cut with harvest_field` (`field-stand-card.tsx:573-590`); bloom stage explicitly not published (`:590-592`); no window date, no grade trend |
| Crop guide: unit, heat sensitivity, expected cuts, shelf life | partial | partial | no | `cutting.windows` and `expected_cuts_per_year` exist in `catalog/data/crops/cut_flowers.json:5-16` but `get_crop_guide` projects only planting/harvest windows (`observability.ts:1691-1719`); it renders only as a generic specialist form (`action-catalog.ts:2674-2701`) |
| Establish: seed or plugs, transplants, acreage, unit, first bloom | partial | partial | no | `order_input` (`action-catalog.ts:659`), `plant_field` (`:158`), `raise_transplants` (`:1568`), `plant_transplants` (`:1579`); Nursery card shows cells, window and establishment estimate (`nursery-card.tsx:113-191`) but no first-bloom date |
| Tend: scout, spray with label/REI, irrigate, greenhouse, flowering heat | partial | partial | no | Generic `spray_field` (`action-catalog.ts:232-238`), `scout_field` (`:243-248`), `irrigate_field` (`:252-258`); greenhouse houses (`field-desk.tsx:293-437`); bloom-spray hazard is a hive check (`pest-triage-wizard.tsx:27`) |
| Repeat cut: lot per cut, labour, cut count, stand stays open | partial | yes | no | Whole-field lot is `FL-${order.id}` with no cut suffix (`crop-completion.ts:1581`), labour posted per crop-year-cut (`:1485-1492`), counter incremented (`:1413`), stage reset to planted (`:1614-1635`); zone lots carry `cutNumber` (`protocol.ts:1518`, `lot-quality.ts:425-427`); no "stand stays open" copy |
| Grade, bunch, cool | partial | yes | no | Grade mix, ladder, shelf by grade and cooler strip in the Florist bench (`florist-bench.tsx:76-134,164-180,381-456`); `hold_flowers` under `manage_storage` (`storage.ts:1768-1848`); packhouse grading (`postharvest.ts:91-92,483-486`) |
| Shelf life and spoilage once | partial | partial | no | Vase life on the lot passport (`lot-quality.ts:507-523`); wilting line (`florist-bench.tsx:82-87,384-389`); Night expiry notices (`flower-enterprise.ts:981-1036`) |
| Florist sale: standing, capacity, grade, settled price, typed price ignored | partial | yes | no | `settle_florist_demand` card with only crop and quantity (`action-catalog.ts:1323-1329`, `action-fields.ts:916-919`); demand cap 120-480 bunches (`flower-enterprise.ts:36-37,442-443`); leftovers culled (`:586-613`); caller price ignored |
| Cull with a reason and a loss line | partial | partial | no | Cull tray with value, last disposal cost and actions (`florist-bench.tsx:319-379`); disposal costs read from ledger memos (`flower-cull-tray.ts:85-108`) |
| Bloom timeline | no | no | no | Nothing projects `cutting.windows`; only GDD to the next cut is on the wire (`observe-views.ts:3419-3432`) |
| Warnings: window closing, heat, spray in bloom, cooler near full, shelf < 2 days | partial | partial | partial | Cooler serviceable/full alerts (`observe-alerts.ts:2661-2685`); vase-life flags (`lot-quality.ts:514-522`); no window-closing warning |
| In-dialog receipt with "Cut another" / "Sell another" | partial | partial | no | Generic receipt stage with money lines and seal (`action-dialog.tsx:884-940`); no cut/bunch lines and no repeat verb |
| Deal visible before commitment | partial | partial | no | Generic preview stage (`action-dialog.tsx:435-505`); no grade band, cooler before -> after or price band for a flower cut or sale |
| Enterprise recap separating "works" from "made money" | partial | yes | yes | Flower enterprise panel: revenue, cost, margin, bunch cap, per-crop cuts and cost stack (`finance-desk.tsx:1390-1429`); no flower rows in `season-recap.ts` |
| Empty state teaching the first cut | no | n/a | n/a | The Florist bench returns `null` with no lots and no crop rows (`florist-bench.tsx:72`); no flower empty state |
| Keyboard, icon+word, units, text summary, reduced motion, 360 px | partial | partial | no | Focus-trapped dialog (`action-dialog.tsx:217`); glossary `vase-life`, `bunch`, `cool-chain`, `demand-cap` (`glossary.ts:855-884`); no timeline text alternative |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but misses state, preview or recovery; no = nothing player-facing exists; n/a = the mode has no such surface.

## Gaps

- **No Flower desk.** Flower surfaces are scattered: the Florist bench inside Processing (`processing-desk.tsx:818`), the Flower enterprise panel in Money (`finance-desk.tsx:1390`), and one cuts line on the stand card (`field-stand-card.tsx:573-590`). A grower with no flower lots sees nothing flower-specific at all.
- **The stand card cannot show the season.** The wire carries cuts taken, expected cuts and GDD only (`observe.ts:1281-1286`, `observe-views.ts:3419-3432`); the catalog windows (`flower-contract.ts:113-128`) and bloom stage are never projected, so "next window Jun 1-20" is unavailable.
- **The cut is a generic harvest.** The whole-field lot is `FL-${order.id}` (`crop-completion.ts:1581`) with no cut number, and no surface says "cut 2 of 4; the stand stays open" or that the final cut clears the stand (`:1413-1414,1603-1635`).
- **Stems are not a lot unit.** Yield is minted in bunches (`crop-completion.ts:1559,1581`), and `FLOWER_STEMS_PER_BUNCH` exists only for mass conversion (`flower-contract.ts:46-49`); the prompt's "1,240 stems -> 40 bunches" teaching cannot be shown honestly today.
- **The florist sale is two fields.** `settle_florist_demand` takes a crop and a quantity (`action-fields.ts:916-919`): no lot picker, no headroom or cap readout, no cull warning, no price. It culls every leftover bunch of a partially taken lot (`flower-enterprise.ts:586-613`) without saying so first.
- **Channel facts never reach the picker.** Channels appear as id + label only (`entity-options.ts:277-297`); accepted grades, capacity and standing live in the generic buyer board (`market-desk.tsx:1082-1100`) and `buyer-card.tsx:26-99`, not beside the flower sale.
- **The cooler is a warning, not a workspace.** The bench shows holding temperature and wilting (`florist-bench.tsx:89-106,381-446`) but not capacity, held bunches, energy per day, condition or a build/repair action; `build_structure` is Manual-only (`holdings-card.tsx:150`) although the cooler spec is published (`infrastructure-assets.ts:370-390,435-485`).
- **No teaching around flowers.** No suggestion, hint, tutorial or onboarding line mentions the repeat-cut loop (`suggestions.ts` has no flower branch; `hints.ts` and `tutorial.ts` have none), and the season recap has no flower rows.
- **A flower lot is called "Grain lot".** The guided `manage_storage` form labels the lot field "Grain lot" even when the action is `hold_flowers` (`action-fields.ts:724-727`).

## Proposed UX

- **Flower desk** as one more tab in the existing farm-office desk family, not a new shell: a stand list on the left, the selected stand workspace on the right, and exactly one drawer open at a time.
- **Stand card (always visible):** crop name and bloom glyph, a growth bar to flowering, `Cut 2 of 4 this season`, `Next window Jul 1-20`, a grade trend `A -> B`, and chips `Heat`, `Pest`, `Dry` each with an icon and a word. A footer links to cooler occupancy and florist headroom.
- **Cut panel:** a stand illustration, the fraction or zone to cut, `Expected 118 bunches`, a grade distribution bar with a table toggle, crew hours and the per-cut labour charge, and a primary `Cut (2 of 4)` button. The confirm copy says "The stand stays open; the next window opens in 9 days" and names the lot that will be minted.
- **Grading & cooler panel:** raw lots on the left with grade, bunches and vase life; graded bunches on the right; a cooler strip with `1,830 of 2,400 bunches`, `$9.00 energy today`, condition, holding `3.5 °C / 92% RH`, and `Build` / `Repair` when the gate refuses.
- **Florist channel panel:** one row per buyer with a standing band, delivery slot, accepted grades, bunches it will take and `about 6.50/bunch` marked as an estimate. The settle ticket restates requested, sellable and culled bunches, demand headroom and the engine price with `set by the market`.
- **Bloom timeline:** a horizontal strip of the catalog windows with completed cuts, the current window and projected regrowth, plus a one-sentence text summary and a table toggle.
- **Cull row:** each cull lot names its reason, its market value and any prior disposal cost, with `Sell to cull buyer` and `Dispose` as the only two paths.
- **Empty state:** "No stand yet. The Shop sells cut-flower seed or plugs; a bloom stand can be cut more than once." with `Shop seed` as the only primary.
- **Primary flow:** Flower desk -> read the stand card -> open Cut -> review bunches, grade band, labour and cut number -> confirm -> watch the new lot and the counter tick -> open Grading & cooler -> cool -> open Florist -> read standing and headroom -> settle -> read the ticket.
- **Progressive disclosure:** stand card and the one next action are always visible; cut, grading, florist and timeline are drawers; raw tool forms stay in Manual.

## Data and server needs

- Add a bounded `DeskViews.flower` slice beside `flowerEnterprise` (`protocol.ts:2468`) with per stand: crop, stage, cuts taken, expected cuts, window start/end, GDD to the next cut, the last two cut grades, and heat/pest/moisture flags.
- Project `cutting.windows` from the catalog contract (`flower-contract.ts:113-128`) through `get_crop_guide` instead of re-deriving them in the client.
- Publish cooler facts from `flowerCoolerStructures` and `flowerCoolingGate` (`infrastructure-assets.ts:390-485`): capacity, held bunches, energy and handling per day, condition, structure id.
- Carry `cutNumber` and `zoneId` on whole-field flower lots the way zone lots already do (`protocol.ts:1502-1518`), so the stand card and the lot passport agree.
- Extend the `settle_florist_demand` form and preview with the lot set, requested vs sellable vs culled bunches, demand headroom, accepted grades and a labelled price estimate; show the cull rule before commit (`flower-enterprise.ts:586-613`).
- Surface the Night notices `FLOWER_EXPIRY_DEADLINE`, `FLOWER_EXPIRED` and `FLOWER_SETTLEMENT` (`flower-enterprise.ts:981-1036`) in the inbox with a lot link and an enabling action.
- Publish the florist channel terms already in the catalog (`markets.json:101-116`): accepted grades, capacity unit, daily capacity and delivery slot.
- Keep `redactSeeds` unchanged; the demand cap is already a published number.

## Accessibility

- Keyboard path: Flower desk -> stand row -> Cut panel -> preview -> confirm, with focus trapped in the dialog and restored to the Cut button (`action-dialog.tsx:217`).
- No colour-only state: bloom stage, heat, pest, grade, vase life and standing each carry an icon and a word; the grade bar has a table toggle.
- Units everywhere with tabular figures: `118 bunches`, `6.50/bunch`, `6 days vase life`, `3.5 °C`, `1,830 of 2,400 bunches`.
- The bloom timeline has a text summary, and the cooler strip states `held of capacity` as text, not only a fill.
- Reduced motion stops the bloom-bar fill, petal drift and count-ups; the final numbers appear immediately.
- 8th-grade copy; reuse the glossary entries for vase life, bunch and cool chain (`glossary.ts:855-884`) and add bloom window and standing on first use.
- At 360 px the stand card, cut panel and florist ticket stack in one column with no horizontal overflow; cut, grade and sell controls keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** flowers are grown, cut and sold by the bunch; a stand can be cut more than once; buyers differ; cut flowers do not last forever.
- **Likely misconception:** that a cut ends the stand the way a grain harvest ends a field. The correction is the cut panel's explicit "stand stays open" line and the timeline's regrowth marker.
- **First success:** the first cut that mints a bunch lot and settles at least some bunches to a florist.
- **Teaching order:** stand and bloom window, then cut and grade, then cool and sell, then repeat cuts, then heat and pest management.
- **Safe practice:** practice mode; a cut is previewed with bunches, grade band and labour; a sale is inspectable; the first stand is small.

## Usability risks

- **The first cut is read as the harvest** - prevention: the preview says `Cut 1 of 4 this season`; recovery: the timeline shows the remaining windows and the stand card keeps the counter.
- **Bunches are confused with stems** - prevention: every number names `bunches` and a note says the engine mints bunches, not stems; recovery: the lot passport shows unit and grade.
- **Shelf life is forgotten in the cooler** - prevention: days remaining on every row, amber under two; recovery: inline `Sell` and `Cull`.
- **The settle is assumed to sell everything** - prevention: the ticket preview shows requested, sellable and culled bunches plus headroom; recovery: a smaller request or a cull sale.
- **A florist option is disabled with no reason** - prevention: the buyer stays listed with its reason in text ("standing too low", "accepts A-C only"); recovery: the reason links to the standing line or the next slot.
- **An ungraded lot reads as zero grade** - prevention: "not graded yet" with no price band, never `0% A`; recovery: the grade action sits on the same row.

## Emotional experience and pacing

- **Before:** quiet anticipation - the first green rows and the first bud.
- **During:** an attentive, hands-on rhythm: cut, grade, cool, sell, again.
- **After:** satisfaction when a florist order fills; a small pang when a cull is needed.
- **Peak and ending:** the peak is the first fully sold cut; the ending is the last cut of the season and the recap. Remove the treadmill feeling by showing what changed since the last cut: grade trend, vase life and headroom.

## Juice and feedback moments

- **First bloom** (level 3, milestone): the stand bar fills and the window chip flips to `In bloom`; reduced motion: a static chip; sound: a gentle chime, opt-in.
- **Cut complete** (level 2): the bunch count settles into the new lot and the cut counter ticks to 2; reduced motion: final numbers; sound: a snip, opt-in.
- **Bunches graded** (level 2): the grade bar settles and the shelf-life chips appear; reduced motion: static chips; sound: none.
- **Florist sale settles** (level 3, milestone): the ticket lines settle and the standing badge nudges; reduced motion: final ticket; sound: a warm register tone, opt-in.

## Open questions

- Does a student feel the difference between cutting a stand and harvesting a field, or does it need a separate verb and animation?
- Is the bunch the right teaching unit, or should the desk show stems as a secondary count when the engine can publish them?
- Should grade be shown first as a letter, a percentage, or a price band?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The stand card shows bloom stage (or an honest not-published state) and the next cut window before the first cut.
- [ ] A cut preview states that the stand remains open and which cut number this is.
- [ ] Stems and bunches are always labelled with their unit, and a conversion is shown only if the engine publishes stems.
- [ ] Each cut mints a lot with provenance and its own labour charge.
- [ ] Graded bunches show days of shelf life remaining, and spoilage happens once with a notice.
- [ ] A sale ticket shows grade, quantity, buyer standing and the engine-settled price; a typed price never settles.
- [ ] A settle preview shows requested, sellable and culled bunches and the demand headroom before commit.
- [ ] A disabled buyer or cooler slot carries its reason in visible text, and a missing grade is labelled, not shown as zero.
- [ ] The Cut and Sale dialogs are keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the repeat-cut behaviour: a second cut keeps the stand open, increments the cut number and mints a new lot.

## Core dependencies (out of scope)

- Stem-level lots and a stem grade path do not exist: the catalog yields `bunch/ac` and the sale unit is `bunch` (`flower-contract.ts:25-26`); the UI must not invent a stem count.
- Whether a flower cut or sale can proceed without a serviceable cooler is an engine rule (`crop-completion.ts:1445-1480`, `market-channels.ts:799-811`); the UI shows the refusal and the path.
- Grade tables, vase-life days, bloom fractions, heat sensitivity and channel prices are engine models; the UI displays their output.
- Repeat-cut regrowth rules and per-cut labour are engine authority (`flower-contract.ts:130-185`, `labor.ts:245-353`).
- If the engine cannot publish an expected price before a sale, the ticket shows "price at settlement" rather than an estimate.
