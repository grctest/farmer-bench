# Mixed flower + oilseed sunflower farmer (bunches and pounds) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/95-mixed-flower-oilseed-farmer.md`. Focus: the Guided Farm experience of running two enterprises on one farm - ornamental flower bunches and oilseed sunflower pounds - without letting their IDs, units or channels bleed into each other.

## Player fantasy

You run a farm with two crops that look alike in the field and could not be more different at the sale: a flower block sold by the bunch to florists, and a sunflower block sold by weight as oilseed. Your pride is separation - you always know which lot is which, which buyer takes which, and which dollars came from where. The fantasy is a clean double ledger with dust on it.

## Goals

- **Tell the two blocks apart at a glance**: a flower block and a sunflower oilseed block with distinct crop, stand and lot identities, and both price sets visible.
- **Keep IDs honest**: no generic sunflower id standing in for a cut flower; every lot traceable to its block.
- **Share the field and rotation fairly**: both blocks write history, neither double-applies a rotation penalty, and a tight sunflower sequence is warned before planting.
- **Share labour without misbinding**: one labor pool, capacity contention shown, and a flower cut never silently bound as a grain harvest.
- **Keep units separate**: bunches for flowers, pounds or bushels for oilseed, integers only, no bushel fallback converting a bunch lot.
- **Keep channels separate**: florist/direct for flowers, elevator/identity-preserved for sunflower, and each channel rejecting the other enterprise's lot.
- **Allocate profit honestly**: each enterprise's contribution shown separately in cash, receivables, inventory and NAV.
- **Repeat both cycles** in one year and cross a year boundary without contaminating either.

## Where it appears

- **Guided Farm:** a Farm desk with a **Two-block board** (flower block and sunflower block as separate cards with unit badges), a **Rotation strip**, a **Shared crew panel**, an **Inventory split** view, and a **Channel router** that shows which lots each buyer accepts. Suggestion cards, journal and inbox.
- **Manual:** the fields, crop-plan, inventory and markets tool groups - `get_fields`, `get_field_status`, `get_variety_ranking`, `record_crop_plan`, `harvest_field`, `sell_direct`, `sell_product`, `sign_specialty_contract` - as schema-driven forms. Brief here.
- **AI cockpit:** a mixed-enterprise job view listing plantings, harvests, sales and rejected calls with codes. Brief here.

## Core loop

1. **Notice** the Two-block board: each block's stage, unit badge, and any cross-contamination warning.
2. **Choose** a move on one block: plant, cut, harvest, grade, or sell.
3. **Confirm** after a preview that names the enterprise, the unit, the channel and the price.
4. **See** the result: a lot with its prefix, a journal line naming the enterprise, and the inventory split updated.
5. **Plan** the other block's next operation or the next shared-labour window on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read both blocks | Farm desk > Two-block board | - | Flower block and sunflower block with stage, unit and price set |
| Plant | Block card > Plant | Crop, field | Creates the stand under the right enterprise id |
| Record the plan | Rotation strip | Crop, year | Writes history for the block; shows rotation verdict |
| Cut flowers | Flower block > Cut | Fraction | Mints a bunch lot with the flower prefix |
| Harvest sunflower | Sunflower block > Harvest | Field | Mints a weight lot with the oilseed prefix |
| Grade | Flower block > Grade | Lot | Graded bunches |
| Sell flowers | Channel router | Lot, florist | Direct sale by the bunch |
| Sell sunflower | Channel router | Lot, elevator or contract | Spot or identity-preserved sale by weight |
| Assign crew | Shared crew panel | Worker, task | Binds a worker to one block's operation |

- **Pickers over ids:** lots are chosen from the Inventory split rows by prefix, crop and unit, and buyers from the Channel router with the enterprise and unit each accepts - never a typed lot id or channel id.
- **Bounded numbers:** cut fraction and harvest acres are bounded to the block; quantities are whole and carry their unit (bunches, lb), and a field entered in the other enterprise's unit is refused; crew assignment defaults to a free worker and shows the wait when none is free.

## Screens and panels

- **Two-block board (always visible):** two large cards side by side, each with a crop name, a colored block stripe, a unit badge ("bunches" or "lb"), the current stage, and a today's-numbers row. A thin "shared" band between them shows shared field and crew.
- **Rotation strip:** field timeline with both blocks' crops per year and a verdict chip per sequence.
- **Shared crew panel:** one list of workers with the block and task each is bound to; contention shown as "busy on sunflower harvest until 14:00".
- **Inventory split:** two columns with lot prefix, quantity, unit and grade; a cross-column tint appears if a lot ever lands in the wrong column.
- **Channel router:** buyer rows with the enterprise and unit they accept; a lot that does not match is disabled with the reason.
- **Profit split:** two columns for cash, receivables, inventory and NAV, with a total row.
- **Empty state:** "Two blocks, two units. Plant one of each to see the split; the flower block sells by the bunch."

## Feedback and consequences

- **Before commitment:** the enterprise, unit, field, shared-labour cost and expected price for each action, with estimate markers.
- **After commitment:** "Cut 320 stems from the flower block -> 10 bunches, prefix FL"; "Harvested 18,400 lb sunflower -> lot L-2204 at 0.31/lb"; "Crew bound to sunflower harvest; flower cut queued".
- **Warnings:** a sunflower sequence too tight; a flower lot offered to a grain channel; a bushel unit appearing on a bunch lot; crew contention on a cutting peak.
- **Never hide:** which enterprise a lot belongs to, which unit it is in, or that a shared cost was split between the two.
- **In-dialog receipt:** a cut, harvest, grade or sale ends in place with the lot prefix, unit, quantity, price and the enterprise named - with "Do another on this block".
- **Deal visible before commitment:** each action preview names the enterprise, unit, channel, price and shared-labour cost, and shows a wrong-channel attempt as a refusal with the correct channel before anything is committed.

## Progression and unlocks

- **New player:** one block, one unit, one channel; the second block unlocks after the first sale.
- **Mid game:** shared crew, rotation awareness, and the channel router's rejection reasons.
- **Later:** identity-preserved sunflower contracts alongside premium florist orders, and a year-boundary recap of both enterprises.

## Failure and recovery

- "This lot is sunflower (lb) and the florist channel takes flower bunches." -> the correct channel.
- "The flower block was harvested as a grain lot." -> a lot-correction card with the prefix mismatch and a support action.
- "Sunflower was planted after sunflower last year; rotation penalty expected." -> the strip and an alternative crop.
- "The crew is fully on sunflower harvest; the flower cut waits 4 hours." -> the queue.
- "No bunch unit is available for this product." -> an honest unavailable state, not a bushel fallback.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- One shared labor pool serves both blocks; the crew panel shows the binding per worker and the contention.
- Scheduler carry-over moves a worker from one block to the other with a notice, never a silent swap.
- Any automation is per block and labeled with its enterprise; a flower cooler is not an elevator.

## Accessibility and comfort

- Full keyboard path: Farm desk -> block card -> action -> confirm; focus is trapped and restored.
- No color-only enterprise: each block has a name, a stripe pattern and a unit badge, not just a color.
- Units always with tabular figures: "10 bunches", "18,400 lb", "0.31/lb".
- The two-block board has a list view for narrow screens; rotation strip has a table toggle.
- Reduced motion stops block transitions; final numbers appear.
- 8th-grade copy; "oilseed", "identity-preserved", "bunch" and "rotation penalty" are explained on first use.
- At 360 px the Two-block board becomes the promised list view and the Channel router stacks, with no horizontal overflow; block actions and crew rows keep 44 px targets.
- Axe is clean (no serious/critical) on the desk with a sale dialog open, and each control's name carries its block ("Sell flower lot", "Sell sunflower lot") so the enterprises never rely on color.

## Player mental model and learnability

- **Prerequisites:** two crops can share a farm but not a buyer; a unit tells you what you are selling; rotation matters.
- **Likely misconception:** that sunflower is "basically a flower" because it looks like one. The correction is the unit badges - bunches versus pounds - and the channel router that refuses the wrong lot.
- **First success:** both blocks planted with distinct lot prefixes visible in the inventory split.
- **Teaching order:** one block and its unit, then the second block and its different unit, then the shared crew, then the channel rejections, then the profit split.
- **Safe practice:** practice mode; a sale is previewed; a plan can be edited before planting.

## Usability risks

- **The two blocks are confused** - prevention: names, stripes and unit badges everywhere, never a bare color; recovery: each lot's prefix identifies its enterprise.
- **A shared crew is assumed to work both at once** - prevention: the crew row shows one binding at a time; recovery: the queue with wait time.
- **A bushel fallback silently converts a bunch lot** - prevention: the unit is on every quantity and a mismatch is refused; recovery: an unavailable state with the nearest valid unit.
- **A shared cost is double-counted** - prevention: the profit split shows the allocation rule and a total that reconciles; recovery: the allocation detail.
- **A channel row disabled with no visible reason** - prevention: the row keeps the buyer name and writes "takes sunflower lb only" or "flower bunches only"; recovery: the matching channel is one tap away.
- **A missing unit read as zero** - prevention: every quantity shows its unit or "unit not published", never a bare number; recovery: the lot passport names the unit or the honest gap.

## Emotional experience and pacing

- **Before:** the pleasure of a plan with two engines.
- **During:** attentive switching, with a small satisfaction each time a channel accepts exactly the right lot.
- **After:** pride when both columns are positive; a sharp concern when one is not.
- **Peak and ending:** the peak is a day where a flower bunch sale and a sunflower pound sale both settle; the ending is the two-column season recap. Remove confusion: one wrong-unit moment is one too many.

## Juice and feedback moments

- **Both blocks planted** (level 2): the two cards settle with their unit badges and lot prefixes; reduced motion: static cards; sound: a soft two-note pattern, opt-in.
- **Flower bunch sale settles** (level 2): the bunch ticket settles with the florist standing; reduced motion: final ticket; sound: a warm register tone, opt-in.
- **Sunflower load sold** (level 2): the weight ticket settles by the pound; reduced motion: final ticket; sound: a low grain chime, opt-in.
- **Year recap** (level 3): the two profit columns settle and the total reconciles; reduced motion: final columns; sound: quiet completion, opt-in.

## Open questions

- Should the two enterprises ever share a field in the same year, or is a block-per-enterprise the clearer teaching model?
- Does a unit badge alone prevent the "sunflower is a flower" confusion, or does it need a short explicit contrast?
- How should a shared crew's cost be allocated for the profit split to feel fair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each block's card shows its enterprise, unit and lot prefix distinctly, without relying on color.
- [ ] A lot's unit is shown on every quantity, and a mismatched channel is disabled with a reason.
- [ ] No bushel fallback can convert a bunch lot; a missing unit shows an honest unavailable state.
- [ ] Rotation history includes both blocks and shows a verdict for a tight sunflower sequence.
- [ ] A shared crew member shows one binding at a time and a wait estimate when contended.
- [ ] The profit split shows each enterprise separately and a total that reconciles.
- [ ] Each stage (orientation, IDs, rotation, shared labor, units, channels, profit) has a player-facing surface with an enabling action.
- [ ] No raw tool name, JSON or id appears on the Two-block board, Inventory split or Channel router; lots are picked by prefix and crop, buyers by enterprise.
- [ ] Each action preview names the enterprise, unit, channel and price, and the receipt repeats them with the lot prefix.
- [ ] A mismatched channel is disabled with a visible reason, and a lot with no published unit shows an unavailable state, not a bushel fallback.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the separation rule: a sunflower lot can never settle through the florist channel and a flower lot can never settle by weight.

## Core dependencies (out of scope)

- Flower crop ids, lot-id namespaces, stem or bunch units and flower sale paths are catalog/engine truth; the UI must not fabricate them.
- Sunflower yields, oilseed prices, rotation penalties and identity-preserved settlement are engine models.
- Shared-labor cost allocation and NAV buckets per enterprise are engine/scoring authority.
- If the engine has no separate flower NAV line, the profit split shows the combined line with an honest note rather than a fabricated split.
