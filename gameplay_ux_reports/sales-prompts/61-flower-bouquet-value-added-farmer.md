# Bouquets and wreaths (value-added flowers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/61-flower-bouquet-value-added-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Processing desk already hosts a Florist bench with grade mix, vase-life countdowns, cooler readings and a per-lot sale gate, and the batch wizard previews yield, shelf life and an estimated gross on the bouquet, wreath and dried lines, but there is no workshop card, no recipe tile with labour and a price band, no packaging or disposal verb in the action catalog, finished goods are booked and priced per kilogram rather than per piece, and no suggestion, tutorial or cockpit view connects stems to finished goods.

## What the prompt asks for

- A Flower Workshop card on the farmstead map with stems by grade, finished stock, the soonest expiry and today's finished-good price.
- A Finishing Bench of recipe tiles (bouquet, wreath) carrying a picture, input summary, labour minutes, output count, shelf life and a published price range.
- A batch dialog with a stem-lot picker capped by on-hand stems and grade requirement, a whole-batch quantity stepper, and a review of stems consumed, labour, expected output, shelf-life start, price range and cash before -> after, each projection tagged "(estimate)".
- Finished-lot cards with product name, inherited grade badge, quantity, made-on day, a days-and-hours shelf-life countdown, storage condition and a price preview.
- Package, hold-in-cooler and dispose-expired verbs as real, findable actions rather than engine-only tools.
- A sale dialog that prints the published price, the grade adjustment, quantity and net, and states that the player cannot re-price the lot.
- A recipe flow strip: stems -> finishing -> finished goods -> buyer, with each stage's cost and value.
- Warnings before commitment (stems, labour, output, shelf life, price range) and after (expires in two days, cull-stem discount, no cooler space).
- Recovery for an expired lot, a grade shortfall and a booked finishing crew, each with a next action.
- A teaching empty state and an AI cockpit production-versus-waste view of batches started, stems consumed, lots sold or wasted, and why.
- Accessibility: keyboard path, icon-plus-text grade and expiry, day-and-hour countdowns with a screen-reader sentence, text-described recipe tiles, reduced motion, and a 360 px layout with 44 px targets and no horizontal overflow.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower Workshop card with stems by grade, finished stock, next expiry | no | no | no | The Farmstead board renders only field, herd, building and apiary cards (`farm-board.tsx:477-580`); the flower surface is a sub-card of Office > Processing (`processing-desk.tsx:818`). |
| Finishing bench with grade mix and shelf state | yes | yes | no | Florist bench section with grade mix bar and counts (`florist-bench.tsx:152-168`), per-lot vase life `x of y d left` (`:235-252`), shelf by grade (`:373-382`). |
| Recipe tiles with labour, output count and price range | no | partial | no | No recipe tile exists. The lines are `bouquet`, `wreath`, `dried_flowers` with kg capacity, labour minutes per kg and a per-kg register (`value-added-processing.ts:158-199`); the bench strips them to a 100 kg gross estimate (`florist-bench.tsx:383-418`). |
| Batch dialog with capped stem picker and estimate preview | partial | partial | no | Line, lot and quantity steps with the lot and remaining kg cap (`processing-batch-wizard.tsx:34-89`); the engine has no quantity argument, so the whole capacity-sized batch runs (`processing-batch-wizard.tsx:149-154`); preview is labelled estimate and says the engine settles yield, grade and value (`:241-286`). |
| Finished-lot card with made-on day, inherited grade and countdown | partial | partial | no | Line card shows source lot, made day/year, age, shelf days, output kg and grade (`processing-desk.tsx:380-395`); the aging clock uses bouquet 3-day amber and 1-day red bands (`processing-plan.ts:233`; `processing-desk.tsx:164-182`). |
| Package / hold in cooler / dispose as player verbs | no | partial | no | Packaging is a server-only `packaged` flag with a +7 day shelf bonus (`value-added-processing.ts:296-297, 991-993`) and no form field; `hold_flowers` is only a `manage_storage` option (`action-fields.ts:181-195`) behind the single `dry-grain` catalog entry (`action-catalog.ts:830-836`); `dispose_expired_finished_good` is registered (`tools/registry/value-added-processing.ts:309-311`) but absent from the catalog. |
| Sale at the published price, not player-set | partial | partial | no | Sale panel prints the register price read-only (`processing-desk.tsx:236-245`); the sale board quotes finished goods at the register with a 0 grade rate (`observe-views.ts:1265-1279`) while settlement applies the unknown-grade haircut to `bouquet`/`wreath` labels (`market-sale-paths.ts:580-590, 398-406`). |
| Warnings before and after commitment | partial | partial | no | Capacity and quantity warnings only (`processing-plan.ts:552-585`); no cull-stem, no-cooler or expiry-before-start warning; cooler absence is only stated after the fact (`florist-bench.tsx:335-342`). |
| Failure recovery with a next action | partial | partial | no | Sale gate names cooler and vase-life blocks (`flower-plan.ts:33-110`); expired finished goods get salvage or dispose guidance only inside the line card (`processing-desk.tsx:255-295`); no grade-shortfall or crew-booked card. |
| AI cockpit production versus waste | no | no | partial | The decision trace groups value-added calls by round with rejected calls (`decision-trace-panel.tsx:120-278`); no batches, stems, sold or wasted summary exists. |
| Teaching empty state | no | partial | no | The bench returns `null` with no lots and no active enterprise (`florist-bench.tsx:64-66`); Processing falls back to "No processing records match." (`processing-desk.tsx:840-844`). |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The bench has no "Make" verb of its own: a bouquet is started from the generic Processing batch wizard (`processing-batch-wizard.tsx:20-371`), which never says "bouquet", shows no recipe, and cannot choose how many bouquets - the engine consumes a whole capacity-sized batch of the lot (`value-added-processing.ts:888-897`).
- Finished goods are kilograms: the output lot is `unit: 'kg'` with `processed_<line>` product id (`value-added-processing.ts:1029-1045`), so the player never sees "24 bouquets" and the shelf-life clock is attached to a kg lot, not a piece.
- The ageing ladder is the only expiry pressure: bouquet amber at 3 days and red at 1 (`processing-plan.ts:233`), but there is no pre-batch warning, no expiry warning on the workshop surface, and the hard `EXPIRED_PRODUCT` block appears only when the sale is attempted (`value-added-processing.ts:613-628`).
- Inherited grade is shown once, in the line-card inspector (`processing-desk.tsx:389-394`), and the batch wizard's lot list prints the raw grade string without explaining that the finished good keeps it (`processing-batch-wizard.tsx:217-219`; inheritance at `value-added-processing.ts:1037-1043`).
- Packaging is unreachable: `packaged` is read by the tool (`value-added-processing.ts` registry `:131`) but has no field in `action-fields.ts`, so the +7 day shelf-life bonus and packaging cost cannot be chosen.
- Disposal is hidden: `dispose_expired_finished_good` exists with a disposal charge (`value-added-processing.ts:308-324`) but the catalog offers only `collect_waste` as "Dispose or compost waste" (`action-catalog.ts:823-828`).
- No flower branch in suggestions (`suggestions.ts:100-462` covers harvest, herds, hives, ponds, storage heat, seed, market events and deadlines) and no flower objective in the tutorial (`tutorial.ts:97-172`), so the first bouquet is discovered by browsing desks.
- The price ladder, packing strip and finished lot are three disconnected readings: haircuts at `florist-bench.tsx:425-456`, a hypothetical 100 kg gross at `:383-418`, and a register price per kg at `processing-desk.tsx:236-245`; none is attached to the lot being sold.
- The AI cockpit can list `process_value_added_batch` calls but cannot say how much finished stock spoiled or what it cost, so the model's waste is invisible (`decision-trace-panel.tsx:120-278`).

## Proposed UX

- **Flower Workshop card** on the Farmstead board beside the field cards: one compact line - grade dots with counts, finished pieces, `next expiry 2 d`, today's bouquet price - that opens a dedicated Workshop panel instead of a Processing sub-card.
- **Workshop header** with three tabs `Make`, `Finished`, `Sell`; the grade mix bar and cooler chip stay visible across all three so the shelf state is never a hidden tab.
- **Recipe tiles** for `Bouquet`, `Wreath` and `Dried`, each text-described: `Takes A/B/C bunches`, `40 min labour per kg`, `10 d shelf`, `$42/kg register`, plus a per-piece estimate from the catalog net weight per bunch (`flower-contract.ts:47-52`). A tile with no accepted stems is disabled with `Needs flower bunches - you have none`.
- **Batch dialog** in three calm steps: stem lot (grade, bunches, vase days, made-on day); how many bunches (stepper capped by the lot and the line's remaining kg, showing the kg it converts to); review with stems in, labour minutes, expected kg and pieces, shelf-life start, register estimate and cash before -> after. One batch never starts from a single click.
- **Finished lot card** per batch: `Bouquet`, inherited grade badge with `from A stems`, `18 pieces`, `made day 182`, `5 of 10 days left` (amber at 3, red at 1), cooler condition, and the verbs `Package`, `Hold in cooler`, `Sell`, `Dispose` when expired.
- **Sale dialog** keeps the ladder visible: base `$42/kg`, grade line with its percent, standing line, net, and a read-only price row with `The buyer sets the price; you cannot re-price this lot`. The receipt stays in-dialog with the net and the pieces left.
- **Warnings**: before a batch `This uses your whole A-grade stock`; after `Expires in 2 days`, `Made from cull stems - the cull haircut applies`, `No cooler: vase life runs faster`.
- **Recovery cards**: expired -> `Dispose for $X` and `What went wrong`; grade short -> `Pick another recipe` with the nearest feasible one; capacity gone -> `Queue for tomorrow`.
- **Empty state**: "No finished goods yet. Bunch your stems at the bench to make your first bouquet" with one `Make a bouquet` button.
- **AI cockpit strip** under the trace: `2 batches · 40 stems in · 24 sold · 4 wasted (2 expired lots, $18 lost)`, each figure linking to its call.

## Data and server needs

- Project recipe rows beside `lineCatalog` in `ValueAddedDeskView` (`protocol.ts:2657-2672`): input product, kg per batch, labour minutes, shelf-life band, register price and net weight per bunch so a per-piece count is honest.
- Add `madeOnDay`, `madeOnYearIndex`, `inheritedFromLotId`, `inheritedGrade` and `initialShelfLifeDays` to `ProcessingBatchView` (`protocol.ts:2601-2622`).
- Return a typed batch receipt in the tool result: consumed bunches, consumed kg, labour cents, energy cents, output kg, shelf-life date and estimate cents, so the receipt stage can itemize instead of printing four arbitrary `*Cents` keys (`action-dialog.tsx:920-940`).
- Add `package_finished_good` and `dispose_expired_finished_good` to `action-catalog.ts` with argument hints in `action-fields.ts`; expose `hold_flowers` as its own catalog entry instead of a hidden `manage_storage` option.
- Publish the cooler capacity used and free, and the per-day decay, so "no cooler space" is a number rather than a mood.

## Accessibility

- Keyboard path: Workshop card -> `Make` -> recipe tile -> stem lot -> bunch count -> review -> confirm, with focus trapped in the dialog and returned to the tile on close.
- Grade and expiry always pair icon with word (`A`, `cull`, `expired`), never colour alone; the grade mix bar is duplicated by its text list (`florist-bench.tsx:164-166`).
- The countdown is written in days and hours and mirrored as a sentence in an `aria-live="polite"` region when it crosses the two-day threshold.
- Money, stems and pieces use tabular figures with units; the price range reads `$8-$10 per bunch` and estimates carry the word "(estimate)".
- Reduced motion turns the bouquet assembly into an instant card and countdown; no meaning depends on it.
- At 360 px the recipe tiles stack in one column, the batch dialog becomes a bottom sheet with sticky actions, and the stepper, wrap picker and lot rows keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a flower lot is counted in bunches, that stems carry a grade, and that a processing line turns an input lot into a finished product.
- **Likely misconception:** a bouquet is automatically worth more. Shelf life starts at the batch, and the finished lot keeps the source grade, so the countdown and the grade badge must be on the card from the first second.
- **First success:** make one bouquet from A-grade stems, read `9 of 10 days left`, and sell it before it wilts.
- **Teaching order:** read the grade mix, pick a recipe, preview stems and shelf life, run the batch, package and sell, then meet one expired lot deliberately.
- **Safe practice:** the first bouquet is a small batch on a line with spare capacity, sold the same day; a refused sale leaves stems, cash and inventory unchanged.

## Usability risks

- **Letting finished goods expire on the shelf** - prevention: countdown on the lot, the workshop card and an amber warning at three days; recovery: `Sell now` or `Dispose` with the charge shown first.
- **Selling a cull-stem bouquet as premium** - prevention: the inherited grade badge and the haircut line in the sale ladder; recovery: the receipt prints the settled net with the grade line.
- **Starting a batch with no accepted stems** - prevention: the recipe tile states the accepted grades and the picker caps at on-hand; recovery: `Pick another recipe` names the nearest feasible line.
- **Trust risk: the board quote reading as the payout** - prevention: the board marks the finished-good quote an estimate and the sale dialog prints `settlement applies the grade haircut`; recovery: the receipt compares estimate and settled net.
- **Packaging or disposal that cannot be found** - prevention: both are catalog verbs on the finished lot with their cost and shelf-life effect; recovery: the expired block links straight to disposal with its charge.

## Emotional experience and pacing

- **Before:** creative anticipation - a field of stems and a bench that promises gifts.
- **During:** focused craft as stems, labour and shelf life compete; the review step is the calm decision surface.
- **After:** pride in a premium piece; a small, honest loss when something wilts.
- **Peak and ending:** the finished card appearing with its grade badge is the peak; the sale receipt before expiry is the ending. Remove the feeling that wilting is sudden or unfair by showing the clock early.

## Juice and feedback moments

- **Batch complete** (level 2): the bouquet card assembles while the countdown starts; reduced motion: instant card and countdown; sound: ribbon pull, opt-in.
- **Shelf-life warning** (level 1): the countdown turns amber at three days with the dispose hint; reduced motion: static amber text; sound: none.
- **Sale receipt** (level 2): net proceeds count up and the lot empties; reduced motion: final net; sound: none.
- **First expired lot** (level 3, once): the lot greys with `expired` and the charge appears; reduced motion: static state; sound: none.

## Open questions

- Is the ten-day bouquet shelf life the right pressure, or should it vary by recipe and cooler state?
- Should the per-piece count be the primary unit on the bench, with kg kept only as the engine's batch basis?
- Do students learn grade inheritance better from a pre-batch warning or from a discounted receipt?

## Acceptance criteria

- [ ] A student can start a batch, inspect a finished lot and sell it without reading JSON or a tool name.
- [ ] The preview shows stems consumed, labour, expected output, shelf-life start and price range before the batch starts.
- [ ] A bouquet made from cull stems is visibly discounted and never sells as premium.
- [ ] An expired lot cannot be sold, and the block explains the disposal option and its charge.
- [ ] The shelf-life countdown is visible on the lot and in the workshop card.
- [ ] The published price is used; a player-entered price has no effect and the UI says so.
- [ ] Packaging and cooler holding are reachable from the finished lot with their cost and shelf-life effect.
- [ ] Every batch and sale appears in the journal/inbox and can be inspected.
- [ ] A failed batch or sale leaves stems, cash and inventory unchanged.
- [ ] No raw tool name, JSON or lot id appears on the bench; stem lots and finished lots are chosen by name, grade and quantity.
- [ ] Every number is bounded and unit-labelled: batch size is whole and capped by stems and capacity, countdowns show days, and a price range is tagged "(estimate)".
- [ ] Current state sits beside the choice: stems by grade on hand, cooler space and cash before -> after in the batch dialog.
- [ ] The batch dialog ends in an in-dialog receipt (stems consumed, labour posted, output with shelf-life date) with "Do another" and "Done".
- [ ] A 360 px render of the bench and both dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- Bouquet and wreath recipe definitions (yields, costs, published prices, shelf-life bands) are processing/catalog data; the UI renders them.
- Shelf-life spoilage share, labour rate and the expiry block are engine rules; the UX shows the outcome.
- Grade preservation from source stems is engine truth; the UI displays the inherited grade.
- The finished-good market price and buyer availability come from the market systems.
