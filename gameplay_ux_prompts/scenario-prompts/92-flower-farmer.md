# Cut-flower farmer (annual repeat-cut bunch enterprise) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/92-flower-farmer.md`. Focus: the Guided Farm experience of a bloom stand you cut again and again, grade, cool, and sell as bunches to florists.

## Player fantasy

Your field is a living stand of blooms, not a one-shot harvest. You plant, tend, and then come back to the same rows for a second and third cut, each stem counted, graded and cooled before it wilts. You want to feel the rhythm of a repeat-cut season - bloom, cut, bunch, sell, regrow - and to understand why a stem sold as premium, why another became a cull, and why a florist said yes or no.

## Goals

- **Discover the enterprise before spending**: find a bloom-capable crop, what unit it sells in (stems or bunches), whether you can cool it, who buys it, and what the next step is - all before buying seed or plugs.
- **Establish the stand honestly**: order seed or plugs, raise and plant transplants where the crop supports it, and see the stand created with the acreage, unit and expected first-bloom date.
- **Tend the bloom**: scout, spray with label and re-entry respected, irrigate, and manage the greenhouse, with the flowering stage and heat sensitivity visible as they change quality.
- **Cut and keep cutting**: harvest the stand for the first cut and see it stay open for a second and third, with each cut minting its own lot and carrying its own labour and energy.
- **Grade, bunch and cool**: turn stems into graded bunches, watch shelf life tick down in the cooler, and see spoilage happen once, visibly.
- **Sell to florists**: a direct-channel ticket with buyer standing, capacity, grade and a settled price that ignores any price you type.
- **Close the year**: a recap that separates "the enterprise works" from "it made money".

## Where it appears

- **Guided Farm:** a Flower desk with a **Stand card** (crop, bloom stage, cuts taken, days to the next window), a **Cut** panel, a **Grading & cooler** panel, a **Florist channel** panel with standing and open orders, suggestion cards, journal and inbox.
- **Manual:** the crop, postharvest and market tool groups - `get_crop_guide`, `harvest_field`, `process_harvest_lot`, `build_postharvest_line`, `get_market_channels`, `sell_direct` - as schema-driven forms with stand and lot pickers. Brief here.
- **AI cockpit:** a flower job view listing cuts, graded lots, sales and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Stand card: bloom stage, days to the next cut window, cuts taken, grade trend, and any heat, pest or moisture chip.
2. **Choose** the next move: scout, spray, irrigate, cut, grade, bunch, cool, or sell.
3. **Confirm** after a preview: stems expected, grade range, labour and energy cost, cooler space, and the estimated price range for a sale.
4. **See** the result: a new lot with its provenance, the stand's cut count, the cooler shelf ticking down, a journal line and an inbox entry.
5. **Plan** the next cut or the next sale on the plan queue, guided by the stand's regrowth date and the florist's order window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the crop guide | Flower desk > Stand | Crop | Bloom stage, unit, heat sensitivity, expected cuts, shelf life |
| Order seed or plugs | Shop > Inputs | Crop, quantity | Delivers next morning; reserves cash |
| Raise and plant transplants | Stand > Plant | Batch, field | Creates the stand with acreage and a bloom date |
| Scout | Stand > Scout | Field | Records pest and disease pressure against thresholds |
| Spray | Stand > Spray | Product, rate | Applies with label, re-entry and bloom-hazard checks previewed |
| Irrigate | Stand > Irrigate | Amount | Waters within capacity; moisture updates |
| Cut the stand | Stand > Cut | Stand fraction, crew | Mints a stem lot, increments the cut count, keeps the stand open |
| Grade and bunch | Grading panel | Raw lot, line | Converts stems to bunches with a grade and a shelf-life clock |
| Cool | Cooler panel | Graded lot, slot | Extends shelf life; shows capacity and energy cost |
| Sell bunches | Florist channel | Lot, quantity, buyer | Settles at the engine price; posts cash or receivable |
| Cull | Stand or lot | Lot | Removes unsellable stems with a reason and a loss line |

- **Pickers over ids:** the stand, raw lot, graded lot, cooler slot and florist are chosen from named rows with context on each option (crop, stems, grade, days of shelf life, standing) - never a typed stand or lot id.
- **Bounded numbers:** the cut fraction is a percentage with a step and a live "stems expected" readout; bunch quantity is a whole number capped by the lot and by what the buyer will still take; every field carries its unit (stems, bunches, $/bunch, days) and opens on a safe default (the ready stand, the oldest sellable lot, the florist with an open window).

## Screens and panels

- **Stand card (always visible):** crop name, bloom stage with a small growth bar, cuts taken this season, next cut window, current grade average, and chips for heat stress, pest pressure and moisture.
- **Cut panel:** a stand illustration with the fraction to cut, expected stems, grade distribution as a simple bar, crew hours and energy, and a cut button that explains that the stand remains open.
- **Grading & cooler panel:** raw lots on the left with stems and quality, graded bunches on the right with grade and days of shelf life remaining, and a cooler strip with slots used and energy per day.
- **Florist channel panel:** each buyer with its standing band, open order windows, quantity it will take, and the price it will pay; a sale ticket with lines for grade, quantity and any adjustment.
- **Bloom timeline:** a simple horizontal timeline showing the flowering window, the cuts inside it, and the projected regrowth.
- **Empty state:** "No stand yet. The Shop sells seed or plugs; a bloom crop can be cut more than once."

## Feedback and consequences

- **Before commitment:** seed or plug cost, expected bloom date and first cut, spray cost and bloom hazard, cut cost, grading capacity, cooler energy, and an estimated sale price range labeled as an estimate.
- **After commitment:** "Cut 1,240 stems (grade 72% A) from block 3; stand remains open - next cut in 9 days"; "Graded 40 bunches; cooler shelf 6 days"; "Sold 28 bunches to Rosewood Florist at 4.10/bunch".
- **Warnings:** bloom window closing; heat stress during flowering; spray within the bloom window with pollinator or grade risk; cooler near capacity; shelf life under two days.
- **Never hide:** that a price is the engine's settled price, that a grade is a band rather than a promise, or that a stand is exhausted after its final cut.
- **In-dialog receipt:** every cut, grade, cool, sale and cull ends in place - the minted lot id, the stems-to-bunches conversion, the grade band, the money lines and the shelf-life date - with "Cut another" or "Sell another", instead of a toast while the panel silently updates.
- **Deal visible before commitment:** one block before the cut and the sale shows the stand fraction, expected stems, grade band, crew hours and energy, cooler space before -> after, and the buyer's price band labelled as an estimate.

## Progression and unlocks

- **New player:** one stand, one crop, the cut -> grade -> sell chain taught step by step.
- **Mid game:** a second cut, a cooler, a second florist, and a cull decision.
- **Later:** multiple stands with staggered bloom, premium buyers, and a year-over-year recap.

## Failure and recovery

- "This lot has 1 day of shelf life left. Sell or cull now; a cooled slot may add 2 days." -> both actions.
- "The florist is not accepting deliveries - standing is low after the last short order." -> how standing recovers.
- "This spray is not allowed in bloom without a pollinator warning." -> the hazard and the alternative product.
- "The stand has no stems ready; the next cut window opens in 4 days." -> the timeline.
- "The cooler is full (60 of 60 bunches). Cull, sell, or add capacity." -> the three actions.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Cutting is hand labour: the Cut panel shows crew hours, who is assigned, and the per-cut labour charge; automation can cool and irrigate but never hides the manual cut.
- Standing duties for flower care appear in the crew panel with what was skipped and why.
- The cooler is an asset with condition and energy; if it fails, the panel says so and shelf life is honest about it.

## Accessibility and comfort

- Full keyboard path: Flower desk -> Stand card -> Cut panel -> confirm; focus is trapped in dialogs and restored.
- No color-only state: grade, heat, pest, shelf life and standing each carry an icon and a word.
- Units everywhere with tabular figures: "1,240 stems", "40 bunches", "4.10/bunch", "6 days shelf life".
- The bloom timeline has a text summary; the grade distribution has a table toggle.
- Reduced motion stops the bloom and count-up animations; final numbers appear.
- 8th-grade copy; "bloom window", "grade", "vase life" and "standing" are explained on first use.
- At 360 px the Stand card, Cut panel and florist ticket stack in one column with no horizontal overflow; cut, grade and sell controls keep 44 px targets and the grade bar keeps its text ("72% grade A").
- Axe reports no serious or critical violations with the Cut or Sale dialog open, and each control's accessible name matches its visible label ("Cut the stand", not the engine tool name).

## Player mental model and learnability

- **Prerequisites:** flowers are grown, cut, and sold as stems or bunches; different buyers pay different prices; cut flowers do not last forever.
- **Likely misconception:** that a cut ends the stand the way a grain harvest ends a field. The correction is the cut panel's explicit "stand remains open" and the timeline's regrowth marker.
- **First success:** the first cut that mints a lot and grades into at least one sellable bunch.
- **Teaching order:** the stand and the bloom window, then cut and grade, then cool and sell, then repeat cuts, then heat and pest management.
- **Safe practice:** practice mode; a sale is previewed; a cull is confirmed; the first stand is small.

## Usability risks

- **The first cut is read as the harvest** - prevention: the cut preview says "cut 1 of up to 3 this season"; recovery: the timeline shows the remaining cuts.
- **Stems are read as bunches** - prevention: every number names its unit and the grading step shows the conversion ("1,240 stems -> 40 bunches"); recovery: the lot passport shows both.
- **Shelf life is forgotten in the cooler** - prevention: days remaining are always on the bunch row and turn amber under two; recovery: a sell-now or cull action.
- **A typed price is assumed to settle** - prevention: the price field is read-only with "set by the market"; recovery: the ticket shows the settled price and the grade behind it.
- **A florist option disabled with no visible reason** - prevention: the buyer stays in the list with its reason in text ("standing too low", "no order window", "accepts grade A only"); recovery: the reason links to the standing line or the next window.
- **An ungraded lot read as zero grade** - prevention: an ungraded lot shows "not graded yet" with no price band, never "0% A"; recovery: the grade action sits on the same row.

## Emotional experience and pacing

- **Before:** quiet anticipation - the first green rows and the first bud.
- **During:** attentive, hands-on rhythm: cut, grade, cool, sell, again.
- **After:** satisfaction when a florist order fills; a small pang when a cull is needed.
- **Peak and ending:** the peak is the first fully sold cut; the ending is the last cut of the season and the recap. Remove the feeling of a treadmill: every repeat cut should show what changed since the last one.

## Juice and feedback moments

- **First bloom** (level 3): the stand card's bar fills and the bloom window opens with a soft petal drift; reduced motion: a static "in bloom" chip; sound: a gentle chime, opt-in.
- **Cut complete** (level 2): stems count into the raw lot and the cut counter ticks to 2; reduced motion: final numbers; sound: a snip, opt-in.
- **Bunches graded** (level 2): the grade bar settles and shelf-life chips appear; reduced motion: static chips; sound: none.
- **Florist sale settles** (level 3): the ticket lines settle and the standing badge nudges up; reduced motion: final ticket; sound: a warm register tone, opt-in.

## Open questions

- Does a student feel the difference between cutting a stand and harvesting a field, or does it need a separate verb and animation?
- Is a stem-to-bunch conversion a good teaching moment, or does it obscure the economics?
- Should grade be shown as a letter, a percentage, or a price band first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The stand card shows the bloom stage and the next cut window before the first cut.
- [ ] A cut preview states that the stand remains open and which cut number this is.
- [ ] Stems and bunches are always labeled with their unit, and the conversion is shown.
- [ ] Each cut mints a lot with provenance and its own labour charge.
- [ ] Graded bunches show days of shelf life remaining, and spoilage happens once with a notice.
- [ ] A sale ticket shows grade, quantity, buyer standing and the engine-settled price; a typed price never settles.
- [ ] Each stage (orientation, establishment, bloom, first cut, repeat cuts, grading, sale) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or lot id appears on the Stand card, Cut panel or florist ticket; stands, lots and buyers are picked from named lists.
- [ ] The cut and sale dialogs show the deal before commitment (expected stems, grade band, cost, cooler space, price band labelled as an estimate) and end in a receipt with "Do another".
- [ ] A disabled buyer or cooler slot carries its reason in visible text, and a missing grade is labelled, not shown as zero.
- [ ] The Cut and Sale dialogs are keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the repeat-cut behaviour: a second cut keeps the stand open, increments the cut number and mints a new lot.

## Core dependencies (out of scope)

- Whether the catalog carries flower crop ids, stem or bunch units, a cooler asset and a florist channel is engine/catalog truth; the UI shows what exists and an honest "not available" state for what does not.
- Grade tables, vase-life days, bloom fractions, heat sensitivity and channel prices are engine models; the UI displays their output.
- Repeat-cut regrowth rules and per-cut labour are engine authority.
- If the engine cannot publish an expected price before a sale, the ticket shows "price at settlement" rather than an estimate.
