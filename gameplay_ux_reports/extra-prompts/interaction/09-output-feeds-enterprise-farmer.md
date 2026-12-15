# Made once, used once - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/09-output-feeds-enterprise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Processing desk has a bounded batch wizard with an estimate preview, a capacity planner and a read-only sale panel, but there is no reconciliation strip, no residue filter or cleanup, and the lot picker does not mark consumed lots.

## What the prompt asks for

- **Mint once:** a processed output is created exactly once from a source lot.
- **Consume once:** the source lot is decremented once against a real balance and cannot be processed again.
- **Settle once:** the output is sold or consumed once, with one cash or inventory posting.
- **No double-sale:** the processed product cannot also be sold as the original lot.
- **No zero-quantity residue:** processing leaves no unsellable empty lot inflating inventory or blocking sales.
- **Reconcilable inventory:** source in, product out and cash posted can be checked on one screen.
- **Processing card:** source lot, line, expected output and capacity today.
- **Preview before commit:** kg in, expected kg out, labour cost and shelf life.
- **Bounded batch:** kg is a whole number between the line minimum and today's capacity and the lot's quantity, defaulting to the largest batch that fits.
- **Lot picker:** each lot with quantity and quality, never a typed lot id.
- **In-dialog receipt:** the reconciliation strip filled from engine postings, with "Process another" / "Sell it".
- **Inventory drawer:** lots grouped by kind with a residue filter that hides or flags zero-quantity lots.
- **Sale lot picker:** only sellable lots, labelled raw or processed, with the price basis shown.
- **Estimates labelled:** expected output is an estimate; settled values come from the engine.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Source -> product -> cash on one screen | no | no | no | No reconciliation strip; source, batch and sale sit in separate cards (`processing-desk.tsx:398-467, 691-940`) |
| Mint once / consume once | partial | partial | partial | The batch view carries `sourceLotId`, `outputLotId`, `processedKg` and `outputQuantity` (`protocol.ts:2573-2591`), but the desk never shows them together |
| Settle once | partial | partial | partial | Read-only sale panel with register price and estimate (`processing-desk.tsx:197-295`); selling is a separate generic action |
| No double-sale | partial | partial | partial | The sale panel shows a hold/lien gate (`processing-desk.tsx:217-230, 252-260`); the lot picker does not label raw vs processed |
| No zero-quantity residue | no | no | no | Empty lots appear only as "Waiting" leftovers with reason "The lot is empty." (`processing-plan.ts:452-460`); no global residue filter or cleanup |
| Processing card with capacity | yes | yes | partial | Line cards with remaining kg (`processing-desk.tsx:296-395`) and the capacity planner (`398-467`) |
| Preview: kg in, estimated out, cost, shelf life | partial | partial | partial | `batchPreview` shows planned kg, output kg, shelf life and an estimated gross (`processing-plan.ts:529-622`); cost reads "posted by the engine" |
| Quantity bounded by line and lot | partial | partial | partial | Input caps at `min(lot, remainingKg)` (`processing-batch-wizard.tsx:76-89, 327-345`); `process_value_added_batch` takes no quantity, so the engine consumes up to capacity (`processing-batch-wizard.tsx:149-152`) |
| Lot picker with quantity and quality | partial | partial | partial | Lot rows show id, product, grade, quantity with unit, held days and value (`processing-batch-wizard.tsx:207-236`); no consumed/unavailable marker |
| Inventory drawer residue filter | no | no | no | Storage lot passport lists lots with flags (`storage-desk.tsx:168-227`); no residue filter, no cleanup action |
| In-dialog receipt | partial | partial | partial | Generic action receipt (`action-dialog.tsx:86, 443, 901-960`); no reconciliation stage |
| Estimates vs settled labelled | partial | partial | partial | `PreviewPanel state="estimate"` and "(estimate)" on gross (`processing-batch-wizard.tsx:241-286`; `processing-desk.tsx:797`) |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- No reconciliation strip. Batches already carry `sourceLotId`, `processedKg`, `outputLotId`, `outputQuantity` and `outputValueCents` (`protocol.ts:2573-2591`), and finished goods carry `sourceLotId` (`protocol.ts:2601`), yet the desk never puts source in, product out and cash posted side by side.
- `reconcileTicket` is a settlement-ticket helper (net vs posted) used only by the Settlement desk (`settlement-desk.tsx:17, 278`); it is not a processing reconciliation and never compares source with output.
- The lot step lists every matching record without reading a status, consumed or lien field (`processing-plan.ts:77-110`), so a consumed source can still be selected and fails only at submit.
- `process_value_added_batch` has no quantity argument (`registry/value-added-processing.ts:111-140`), yet the wizard shows a quantity stepper and says the engine caps at remaining capacity (`processing-batch-wizard.tsx:149-152, 346-353`) - the control promises something the engine ignores.
- No residue filter and no Clean up action anywhere; empty lots are only named in the planner's leftovers (`processing-plan.ts:452-460`).
- The sale panel is read-only and does not distinguish raw from processed lots or refuse a consumed source (`processing-desk.tsx:197-295`).
- The shelf-life clock is per selected batch (`processing-desk.tsx:158-195`), not a list-level expiry view, so expiring lots are found one record at a time.
- The packhouse card says only the graded stage is projected (`processing-desk.tsx:515-518`), so the harvest -> cool -> sell chain is incomplete on screen.
- `dispose_expired_finished_good` is named by the engine when a finished good expires (`registry/value-added-processing.ts:119-121`), but the action catalog has no entry for it, so the player cannot act on the disposal line.

## Proposed UX

- **Processing card per line:** line name, capacity used today, source lot rows (id, quantity, quality, days held), a "what this becomes" arrow to the product, a shelf-life chip and the cost basis.
- **Batch flow, step by step:**
  1. Pick a line; only lines with capacity today are enabled, the rest say "no capacity left - next batch tomorrow".
  2. Pick the source lot from a picker that marks consumed lots unavailable with the reason "used in a batch on day 40" and shows quantity, quality and shelf.
  3. Quantity step only when the engine accepts one; otherwise a read-only line: "The whole lot runs up to today's capacity (200 kg)" with the max and unit.
  4. Review: source lot before -> after, expected product (labelled estimate), cost posted, shelf life.
  5. Confirm -> the receipt fills the reconciliation strip from engine postings: Source in 240 kg -> Product out 200 kg -> Cash/cost posted $36, with "Process another" and "Sell it".
- **Reconciliation strip:** three stacked columns with a text verdict "Match" or "Mismatch: 40 kg unaccounted" and a link to the ledger line; a mismatch is reportable, never silently accepted.
- **Sale flow:** the lot picker lists only sellable lots, labels each raw or processed and shows the price basis; a consumed source is refused with the reason and a pointer to the product lot; the settlement ticket cites the register price and the ledger line.
- **Inventory drawer:** lots grouped by kind, a residue filter on by default that flags empty lots and excludes them from totals, and a Clean up action that removes only empty lots (when the engine exposes one).
- **Expiry:** expired finished goods get a Dispose action and the disposal fee appears in the journal with the batch id.
- **Empty state:** "Nothing to process. Raw lots appear here after harvest or collection."

## Data and server needs

- `ValueAddedDeskView` already carries most of the strip: `sourceLotId`, `processedKg`, `outputLotId`, `outputQuantity`, `outputValueCents` per batch and `sourceLotId` per finished good (`protocol.ts:2573-2607`).
- A per-batch labour and energy cost (or its ledger posting id) is missing from `ProcessingBatchView` (`protocol.ts:2573-2591`); the receipt needs it to show "cash/cost posted" rather than a UI estimate.
- A residue flag (`quantity <= 0`) and a cleanup tool are needed from the engine; no lot-cleanup tool exists in `tool-codes.ts`, and `dispose_expired_finished_good` is not in the catalog.
- The source lot's consumed state needs to be readable by the picker; `processingInputs` reads quantity but not status (`processing-plan.ts:77-110`), so either the record projection or the lot view must expose "consumed by batch X on day N".
- The sale lot picker needs a raw/processed marker and the register price from the sales projection (`protocol.ts:2594-2606`).

## Accessibility

- Quantities use units (kg, L, lb) with tabular figures, and the raw-vs-processed distinction is a word, not only a colour.
- The reconciliation strip has a text verdict ("Match" / "Mismatch: 40 kg unaccounted") that matches what a screen reader hears.
- Lot rows are a single-select list navigable with arrows; Enter opens the batch form, the preview is announced before the Confirm button, and Escape returns focus to the selected lot.
- At 360 px the strip stacks its three columns with no horizontal overflow; lot rows and confirm buttons are 44 px.
- Axe reports no serious or critical issues on the Processing card and the sale flow.
- Reduced motion: the source-to-product arrow is static and lot counts snap instead of counting.

## Player mental model and learnability

- **Prerequisites:** the player knows inventory is a set of lots with quantities.
- **Likely misconception:** processing copies the source into a product. The reconciliation strip and the shrinking source row must show a transfer, not a copy.
- **First success:** one batch where the source goes down, the product goes up and the cash posts, all on one screen.
- **Teaching order:** source -> process -> reconcile -> sell product -> second consumer.
- **Safe practice:** Practice mode with a small batch on a cheap line, where an expiry is a lesson rather than a loss.

## Usability risks

- **Double-sale of source and product** - prevention: the sale picker labels lots and refuses consumed sources; recovery: the reconciliation mismatch is a reportable finding.
- **A zero-quantity lot blocks a sale** - prevention: the residue filter; recovery: a cleanup action that removes only empty lots.
- **Output looks bigger than input** - prevention: capacity and yield ratio in the preview; recovery: a breakdown showing what stayed in the source lot.
- **Trust risk: cash posted differs from the sale ticket** - prevention: the ticket cites the register price and the ledger line; recovery: open the ledger entry from the ticket.
- **A consumed lot still appears in the picker and fails late** - prevention: the picker marks it unavailable with the reason; recovery: the refusal points to the product lot.
- **The quantity control promises a batch the engine will not run** - prevention: hide the stepper when the tool takes no quantity; recovery: the receipt states the kg the engine actually consumed.

## Emotional experience and pacing

- **Before:** curiosity about what the raw stuff becomes.
- **During:** the tidy feeling of watching one pile turn into another.
- **After:** pride in a chain that adds value, plus confidence that nothing leaked.
- **Peak and ending:** the peak is the first premium sale of a processed lot; the ending is a season summary showing value added over raw sales. Remove the nagging doubt about hidden duplicates.

## Juice and feedback moments

- **Batch processed** (level 2): the source row counts down and the product row counts up, linked by an arrow; reduced motion: instant final values; sound: soft pour, opt-in.
- **Reconciliation match** (level 1): the strip ticks all three columns with a quiet "Match"; reduced motion: static tick; sound: none.
- **Premium sale** (level 3): the sale ticket shows the grade and the premium over raw; reduced motion: static ticket; sound: quiet register, opt-in.

## Open questions

- Should residues be auto-cleaned at night or always left to the player?
- How much of the yield ratio should be shown before the first processing - exact or a range?
- Is a digester or energy chain the right second hop for a student, or too abstract?

## Acceptance criteria

- [ ] A student can process a batch and sell the product without reading JSON or a tool name.
- [ ] Processing a batch decreases the source lot by the consumed quantity exactly once and creates one output lot.
- [ ] A consumed source lot cannot be sold as raw product, and a processed lot cannot be reprocessed as its source.
- [ ] No zero-quantity lot remains sellable or blocks a sale; any residue is flagged with a cleanup action.
- [ ] The reconciliation strip shows source in, product out and cash/cost posted from engine values, with a text verdict.
- [ ] The batch quantity is bounded, unit-labelled and defaulted when the engine accepts one, and the lot picker marks consumed lots unavailable with a reason.
- [ ] The review shows source before -> after, product out labelled estimate, cost and shelf life; the receipt stage appears in-dialog with the filled strip.
- [ ] At 360 px the strip stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues on the card and the sale flow.
- [ ] A test names the invariant: one process call decrements the source exactly once and creates exactly one product lot, and reprocessing the source fails.

## Core dependencies (out of scope)

- Lot quantities, yield ratios, shelf life and settlement prices are engine-owned; the UI displays them and never recomputes them.
- The inventory ledger and the cash ledger are engine authorities; the receipt mirrors their postings.
- Residue cleanup rules are engine-owned; the UI may only request an action the engine exposes, and no lot-cleanup tool exists yet.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
