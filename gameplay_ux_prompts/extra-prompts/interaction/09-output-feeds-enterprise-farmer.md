# Made once, used once - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/09-output-feeds-enterprise-farmer.md`. Focus: when one enterprise's output feeds another, the source is consumed exactly once and the product is settled exactly once - no double-mint, no phantom lot.

## Player fantasy

You grew something and now you are turning it into something better: milk into cheese, grain through the digester, a specialty lot into a premium sale. You want the chain to feel clean - "this pile became that product" - with the numbers adding up on both ends. What you never want is the quiet cheat: selling the same thing twice, or a ghost pile that blocks your storage.

## Goals

- **Mint once:** a processed output is created exactly once from a source lot.
- **Consume once:** the source lot is decremented exactly once against a real balance and cannot be processed again.
- **Settle once:** the output is sold or consumed once, with one cash or inventory posting.
- **No double-sale:** the processed product cannot also be sold as the original lot.
- **No zero-quantity residue:** processing leaves no unsellable empty lot inflating inventory or blocking sales.
- **Reconcilable inventory:** source in, product out and cash posted can be checked by the player on one screen.

## Where it appears

- **Guided Farm:** the **Processing** card on the enterprise desk (source lot, line, expected output, capacity today); the Inventory drawer; the sale flow's lot picker; the journal.
- **Manual:** `process_value_added_batch`, `sell_direct`, `sell_product`, `get_value_added_status`, digestate and field-to-energy forms, with lot pickers instead of free-text ids.
- **AI cockpit:** each transformation call with source lot before/after, output lot created and the settlement posting.

## Core loop

1. **Notice** the Processing card: "Raw milk: 240 kg - cheese line can take 200 kg today".
2. **Choose** a batch and see the preview: kg in, expected kg out, labour cost, shelf life.
3. **Confirm** and watch the source lot shrink, the product lot appear, and the cost post.
4. **See** the reconciliation line: "240 kg raw -> 200 kg processed, 40 kg left; $36 labour posted".
5. **Plan** the sale: pick the product lot (never the source) and see the settled price.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read processing status | Processing card | Line | Source lots, capacity, output estimate |
| Process a batch | Processing card > Process | Lot, kg | Source consumed, output minted, labour posted |
| Sell the product | Sale flow | Product lot | Cash posted once |
| Try to sell the source | Sale flow | Source lot | Refused if it was consumed; otherwise clear |
| Apply digestate | Enterprise form | Field, quantity | Output consumed, effect posted once |
| Convert field to energy | Enterprise form | Field, feedstock | Input consumed once, energy posted |

- Batch kg is a bounded number (minimum the line's minimum batch, maximum today's remaining capacity and the lot's available quantity) with a "kg" unit, defaulting to the largest whole batch that fits; the lot is a picker listing each lot with quantity and quality, never a typed lot id.
- The preview prints kg in, expected kg out as an estimate, labour and energy cost with units, and the shelf-life date - all read-only engine values, with the only editable number being the batch size.

## Screens and panels

- **Processing card:** line name, daily capacity used, source lot rows (id, quantity, quality), a "what this becomes" arrow to the product, and a shelf-life chip.
- **Reconciliation strip:** three columns - Source in, Product out, Cash/cost posted - with a match tick or a mismatch warning.
- **Inventory drawer:** lots grouped by kind, with a residue filter that hides or flags zero-quantity lots.
- **Sale lot picker:** only sellable lots, each labelled raw or processed, with the price basis shown.
- **Empty state:** "Nothing to process. Raw lots appear here after harvest or collection."

## Feedback and consequences

- **Before commitment:** source lot, kg consumed, expected output (estimate), labour and energy cost, shelf life.
- **After commitment:** a receipt and journal line; the source row updates; the product appears with its batch id.
- **Refusals:** "This lot was already processed. Nothing was changed." or "Not enough in the lot: 40 kg left, 60 kg requested."
- **Residue:** if a zero-quantity lot is ever created, it is flagged with a Clean up action instead of being sold.
- **Never hide:** a processing line's capacity limit, a shelf-life date, or that a product price comes from the register rather than the player's guess.

- **In-dialog receipt:** the process dialog ends on a receipt with the reconciliation strip filled from engine postings - source lot decremented, product lot and batch id created, labour/cost line - and "Process another" / "Sell it" actions; the sale flow's receipt cites the register price and the ledger line.
- **The deal is visible before commitment:** the review step shows source lot before -> after, product expected (labelled estimate), cost posted and shelf life, so the player sees the whole transfer before confirming.

## Progression and unlocks

- **New player:** one simple line (canning or freezing) with one source and one output.
- **Early:** the reconciliation strip appears, teaching that the source really went away.
- **Mid:** a second enterprise consumes the output (digestate or energy), so the chain has two hops.
- **Later:** specialty processing with grades and shelf life, and a season comparison of value added versus raw sales.
- The lot picker grows labels (raw, processed, expiring) as the student learns them.

## Failure and recovery

- "Both the source and the product were sold. That is a double-mint finding." -> a report action and the reconciliation mismatch shown.
- "The product expired and was disposed - a disposal fee posted." -> the journal entry and the freed capacity.
- "This zero-quantity lot can't be sold." -> a Clean up action that removes it without touching other lots.
- "The digester is at capacity today." -> remaining kg and tomorrow's capacity.
- Every refusal keeps the lots intact and visible.

## Workers and automation

- Processing consumes labour; the crew panel shows who is staffing the line and what other chores are skipped.
- Night processing (shelf-life haircuts, expiry disposal) appears in the journal with the batch id so the player can trace it.
- No automation sells processed output without an explicit rule; if one exists, the settlement is tagged automated.

## Accessibility and comfort

- Quantities use units (kg, L, lb) with tabular figures; the raw-vs-processed distinction is a word, not only a color.
- The reconciliation strip has a text verdict: "Match" or "Mismatch: 40 kg unaccounted".
- Keyboard: lot rows are selectable with a process action; the preview is announced before confirm.
- Reduced motion: the arrow between source and product is static; the lot counts snap.
- Plain copy: "mint" never appears; the player reads "made" and "used".

- Keyboard path: lot rows are a single-select list navigable with arrows, Enter opens the batch form, the preview is announced before the confirm button, and Escape returns focus to the selected lot.
- 360px: the reconciliation strip stacks its three columns with no horizontal overflow, lot rows and confirm buttons are 44px, axe is clean for serious/critical issues on the Processing card and the sale flow, and the strip's text verdict ("Match" / "Mismatch: 40 kg unaccounted") matches what a screen reader hears.

## Player mental model and learnability

- **Prerequisites:** the student knows inventory is a set of lots with quantities.
- **Likely misconception:** processing copies the source into a product. The reconciliation strip and the source row shrinking must show a transfer, not a copy.
- **First success:** one batch where the source goes down, the product goes up and the cash posts, all on one screen.
- **Teaching order:** source -> process -> reconcile -> sell product -> second consumer.
- **Safe practice:** Practice mode with a small batch on a cheap line, where an expiry is a lesson, not a loss.

## Usability risks

- **Double-sale of source and product** - prevention: the sale picker labels lots and refuses consumed sources; recovery: the reconciliation mismatch is a reportable finding.
- **A zero-quantity lot blocks a sale** - prevention: the residue filter; recovery: a cleanup action that only removes empty lots.
- **Output looks bigger than input** - prevention: capacity and yield ratio in the preview; recovery: a breakdown showing leftovers in the source lot.
- **Trust risk: cash posted differs from the sale ticket** - prevention: the ticket cites the register price and the ledger line; recovery: open the ledger entry from the ticket.

- **A consumed source lot still appears in the sale picker and fails late** - prevention: the picker lists only sellable lots and marks consumed ones as unavailable with the reason "used in a batch on day 40"; recovery: the refusal message and the reconciliation strip point to the product lot.
- **A zero-quantity lot silently inflates inventory and blocks a sale** - prevention: the residue filter flags empty lots by default and they are excluded from totals; recovery: the Clean up action removes only empty lots and the inventory total updates on the receipt.

## Emotional experience and pacing

- **Before:** curiosity about what the raw stuff becomes.
- **During:** the tidy feeling of watching one pile turn into another.
- **After:** pride in a chain that adds value, plus confidence nothing leaked.
- **Peak and ending:** the peak is the first premium sale of a processed lot; the ending is a season summary showing value added over raw sales. Remove the nagging doubt about hidden duplicates.

## Juice and feedback moments

- **Batch processed** (level 2): the source row counts down and the product row counts up with the two linked by an arrow; reduced motion: instant final values; sound: soft pour, opt-in.
- **Reconciliation match** (level 1): the strip ticks all three columns with a quiet "Match"; reduced motion: static tick; sound: none.
- **Premium sale** (level 3): the sale ticket shows the grade and the premium over raw; reduced motion: static ticket; sound: quiet register, opt-in.

## Open questions

- Should residues be auto-cleaned at night or always left to the player?
- How much of the yield ratio should be shown before the first processing - exact or a range?
- Is a digester or energy chain the right second hop for a student, or is it too abstract?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Processing a batch decreases the source lot by the consumed quantity exactly once and creates one output lot.
- [ ] A consumed source lot cannot be sold again as raw product, and a processed lot cannot be reprocessed as its source.
- [ ] No zero-quantity lot remains sellable or blocks a sale; any residue is flagged with a cleanup action.
- [ ] The reconciliation strip shows source in, product out and cash/cost posted from engine values.
- [ ] The batch quantity is bounded by the lot and today's capacity, unit-labelled and defaulted, and the lot is a picker that marks consumed lots unavailable with a reason.
- [ ] The review step shows source before -> after, product out labelled estimate, cost and shelf life; the receipt stage appears in-dialog with the filled reconciliation strip.
- [ ] At 360 px the strip stacks without overflow, targets are 44 px, and axe is clean for serious/critical issues on the card and the sale flow.
- [ ] A test names the invariant: one process call decrements the source exactly once and creates exactly one product lot, and reprocessing the source fails.

## Core dependencies (out of scope)

- Lot quantities, yield ratios, shelf life and settlement prices are engine-owned; the UI displays them and never recomputes them.
- The inventory ledger and the cash ledger are engine authorities; the receipt mirrors their postings.
- Residue cleanup rules (if any) are engine-owned; the UI may only request an action the engine exposes.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
