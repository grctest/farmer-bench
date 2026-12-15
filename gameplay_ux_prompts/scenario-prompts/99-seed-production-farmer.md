# Seed-production farmer (seed SKUs as the product) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/99-seed-production-farmer.md`. Focus: the Guided Farm experience of growing certified seed as the product, not grain.

## Player fantasy

Your harvest is not grain - it is seed, and seed is a promise. Every lot carries an identity, a purity, a license. You want to feel the care of a grower whose crop will be planted by someone else next year: isolated fields, clean equipment, honest tests, and a seed ticket that settles like real inventory and cash.

## Goals

- **Keep seed identity**: an approved seed SKU follows the crop from planting to lot, distinct from a commercial grain crop.
- **Meet purity gates**: isolation distance and refuge respected; a breach downgrades or blocks the lot.
- **Never replant saved trait seed**: the fine posts once and the planting is refused.
- **Relicense legitimately**: restore a purchase at the engine quote, with caller prices ignored.
- **Settle as seed**: the lot's revenue goes through the specialty path, not a grain default.
- **Repeat a seed year**: the program survives a second season with invariants intact.

## Where it appears

- **Guided Farm:** a Seed desk with a Seed lot board; a Purity card (isolation, refuge); a Saved-seed alert card; a Relicense drawer; a Seed ticket; suggestion cards ("Isolation buffer short on Field 2 - 180 m of 200 m"); journal and inbox.
- **Manual:** the inputs and specialty-market tool groups - relicense seed, file specialty document, record isolation - with lot and field pickers.
- **AI cockpit:** a seed view of calls and deltas - SKU gate state, isolation, refuge, fines, relicensing, lot settlement, rejected calls with codes.

## Core loop

1. **Notice** the seed lot board: each lot with its SKU, purity state, isolation margin, refuge share, and the next enabling action.
2. **Choose** plant the isolation crop, file evidence, relicense, or sell the lot.
3. **Confirm** after a preview: the lot's identity, the purity check result, the fine if any, the relicense quote.
4. **See** the result: purity state updates, the journal records it, and the seed ticket settles.
5. **Plan** the next isolation block and the next seed year on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read seed status | Seed desk > Lot board | - | SKU, purity, isolation, refuge, license state |
| File isolation evidence | Purity card > File | Document type, isolation record | Records the isolation distance and block |
| Read refuge | Purity card > Refuge | Crop | Required versus planted refuge share |
| Relicense a lot | Relicense drawer > Relicense | Lot | Restores a legitimate purchase at the engine quote |
| Plant | Field card > Plant | Field, crop, seed units, machine, operator | Plants; the SKU gate decides whether it is a seed crop |
| Sell a lot | Lot board > Sell | Lot, outlet, quantity | Settles through the specialty path with a seed ticket |

- **Pickers over ids:** lots are chosen from the Seed lot board by crop, variety and SKU badge, and fields by name and isolation margin - never a typed lot id or SKU id.
- **Bounded numbers:** seed units are whole and capped by the field, isolation evidence takes a measured distance in metres bounded to the block, and the relicense price is read-only with the engine quote shown beside any typed value.

## Screens and panels

- **Seed lot board:** rows with lot id, crop and variety, SKU badge (approved or not), purity state, isolation margin in metres, refuge %, license chip, quantity and value.
- **Purity card:** isolation required versus measured, refuge required versus planted, and a breach banner that names which gate failed and whether the lot is downgraded or blocked.
- **Saved-seed alert:** the lot, the trait, the fine amount, and the refused planting with the relicense alternative.
- **Relicense drawer:** lot details, the engine quote, a price field that echoes any typed value as "ignored - the engine sets the price".
- **Seed ticket:** lot, quantity, purity grade, base price, premium or discount by line, fees, net - with estimate/settled markers.
- **Empty state:** "No seed lots yet. Plant an approved seed SKU to start a seed crop."

## Feedback and consequences

- **Before commitment:** the SKU gate result, isolation and refuge margins, the fine, the relicense quote, the ticket net.
- **After commitment:** a journal line ("Filed isolation record for lot S-114: 210 m measured, 200 m required; refuge 11%"), the purity state, and the cash line.
- **Warnings:** isolation short, refuge short, saved seed with protected trait, unlicensed lot, lot downgraded.
- **Honest gaps:** a purity test result that is not available yet is shown as pending, not guessed.
- **Never hide:** that a breach downgrades versus blocks, or that the relicense quote comes from the engine.
- **In-dialog receipt:** filing evidence, relicensing or selling ends in place - the gate result, the fine or quote lines, the ticket net with estimate/settled markers - with "File another" or "Sell another lot".
- **Deal visible before commitment:** the plant preview shows the SKU gate result, isolation and refuge margins and the fine risk; the sale shows the ticket net before the lot settles; the relicense shows the engine quote before it posts.

## Progression and unlocks

- **New player:** one seed field, one SKU, the isolation rule explained.
- **Mid game:** refuge, saved-seed fine, relicensing.
- **Later:** multiple seed lots, purity grades and the seed ticket comparison.
- **Unlock rule:** the purity card opens with the first seed crop; relicensing appears with a saved lot.

## Failure and recovery

- "Isolation short: 180 m measured, 200 m required. The lot will be downgraded." -> show the nearest isolation block.
- "This is saved seed with a protected trait. Planting is refused; relicense or buy certified seed." -> relicense action with quote.
- "Refuge shortfall: 8% planted, 10% required." -> refuge planner.
- "The seed SKU is not approved for this crop. The harvest will be a commercial grain lot." -> explain the difference and the approved SKU list.
- Every rejection stays in the journal with the reason and the next valid action; the inputs are kept.

## Workers and automation

- Planting, isolation filing and lot handling are work orders with machines and operators; the queue shows binding.
- The plan queue stages "plant -> file isolation -> sell lot".
- No automation hides the purity check or the saved-seed refusal.

## Accessibility and comfort

- Full keyboard path: map -> Seed desk -> lot row -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only purity: each state has a word (met, short, breached) and a value.
- Units everywhere: m, %, bu, $/bu, $ - tabular figures.
- The lot board has a table mode; the purity card has a text summary.
- Reduced motion stops the margin bar animation; final values appear.
- 8th-grade copy; "SKU", "isolation", "refuge", "purity", "relicense" and "trait" are explained on first use.
- At 360 px the Seed lot board and seed ticket stack as labelled rows with no horizontal overflow; gate, relicense and sell controls keep 44 px targets and margins keep their metres and words.
- Axe is clean (no serious/critical) on the Seed desk with the relicense drawer open, and each control's name matches its visible label ("File isolation record", "Sell lot").

## Player mental model and learnability

- **Prerequisites:** seed is different from grain; some traits are licensed; a field can contaminate a neighbour.
- **Likely misconception:** a seed crop is just a grain crop with a better price. The board must show the SKU gate, isolation and refuge as conditions of the price.
- **First success:** a seed lot with all purity gates met and a ticket that shows the seed premium.
- **Teaching order:** SKU identity, then isolation, then refuge, then saved seed, then relicensing, then the ticket.
- **Safe practice:** practice mode with one seed field; evidence can be filed and inspected before a lot is sold, and a relicense is quoted before it posts.

## Usability risks

- **The seed premium is assumed without the gates** - prevention: the lot board shows purity and SKU state beside the value; recovery: the breach banner names the failed gate.
- **A saved-seed fine posts twice** - prevention: the fine card shows one posting and its receipt; recovery: the journal links the single fine line.
- **The relicense price is typed by the player and believed** - prevention: the field echoes the input as ignored and shows the engine quote; recovery: the receipt is the engine amount.
- **A commercial grain lot is sold as seed** - prevention: the SKU badge on every lot; recovery: the ticket states the path it settled through.
- **A pending purity test read as failed or zero** - prevention: the row says "pending" with the last known result and its date; recovery: the test action or the journal entry.
- **A relicense field that looks like it sets the price** - prevention: any typed value is echoed as "ignored - the engine sets the price" beside the quote; recovery: the receipt shows the engine amount.

## Emotional experience and pacing

- **Before:** pride in growing something that another farmer will plant.
- **During:** careful attention to margins and documentation - a grower's craft with a compliance edge.
- **After:** satisfaction when the gates are met and the ticket settles; a lesson when a margin is short.
- **Peak and ending:** the peak is a clean seed ticket with the premium; the ending is the second seed year's summary. Remove the feeling of blind paperwork: every gate shows its number and its consequence.

## Juice and feedback moments

- **Purity gates met** (level 2): the isolation and refuge rows turn to met with their margins; reduced motion: static rows; sound: none.
- **Relicense settles** (level 2): the quote posts and the lot chip returns to licensed; reduced motion: final values; sound: one paper sound, opt-in.
- **Seed ticket settles** (level 3): the premium line counts to its settled value above the grain baseline; reduced motion: final ticket; sound: none.

## Open questions

- Should the grain-versus-seed difference be shown as two side-by-side tickets the first time?
- Is isolation best taught as a distance ring on the map or a number in a table?
- How much of the trait-license world should a first seed year include?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lot shows its SKU approval state and purity state beside its value.
- [ ] Isolation and refuge show required versus actual with a breach consequence.
- [ ] A saved-seed refusal offers the relicense path and its engine quote.
- [ ] The relicense field marks any typed price as ignored.
- [ ] The seed ticket settles through the specialty path and says so.
- [ ] No raw tool name, JSON or id appears on the Seed lot board, purity card or seed ticket; lots are picked by crop, variety and SKU.
- [ ] Planting shows the SKU gate, isolation and refuge margins before it commits, and a saved-seed refusal keeps the inputs with the relicense path.
- [ ] The relicense field visibly marks a typed price as ignored and confirms the engine quote, and the receipt is the engine amount.
- [ ] The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.
- [ ] A test names the seed settlement rule: a seed lot settles through the specialty path and never as a commercial grain lot.

## Core dependencies (out of scope)

- Seed SKU approval, purity gates, isolation and refuge requirements are engine authority.
- Saved-seed trait rules and fine amounts are engine/catalog truth.
- Relicensing quotes are engine-derived; the UI never sets them.
- Specialty lot grading and settlement prices are engine truth.
