# Cheese processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-01-cheese-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the cheese line already exists end to end in the engine and the Shop card is unusually honest about capital, yield, shelf life, price and payback, but the Processing desk shows one oldest lot per line, the batch quantity the player types is not the quantity the main tool consumes, and there is no batch queue, hold control, quality carry-through preview or settled sale receipt.

## What the prompt asks for

- A clear, exciting $90,000 capital decision with an honest payback picture.
- A real batch: a raw lot goes in, a processed lot comes out, and the player can inspect it.
- The 60-day shelf life as a visible clock, not a surprise.
- An $85/kg sale price that feels market-set and trustworthy; the player never types a price.
- Raw quality carrying into the finished lot.
- A bad batch, a stale lot or a blocked sale that is recoverable.
- The loop: decide -> build -> pick lot -> preview -> run -> watch clock -> sell -> reconcile.
- A raw-lot picker with kg, grade and age; no lot or batch id typed.
- Shop card with payback estimate and a caution; build confirm with capital, inclusion, placement and "cannot be undone quickly".
- Line card with capacity gauge, batches in progress, oldest stock age, days to spoilage and "next best action".
- Batch dialog with kg slider capped by capacity and a live preview (in -> out, quality carried, shelf life, estimated gross).
- Lot inspector (batch id, source, made-on, age, shelf remaining, kg, grade, value) and a sale panel with read-only price, buyers, net proceeds and gate status.
- Empty state, aging warnings (amber 15, red 5, kg at risk), spoilage reported, NAV counted once.
- A receipt with the batch settled and the id in Details, plus a sale receipt with `$85/kg x kg`, net proceeds and lien line.
- Accessibility: keyboard path, text + bar clock, units, numeric field plus step buttons, reduced motion, 360 px stacking, 44 px steps, axe-clean, accessible names matching visible text.
- An AI cockpit with capacity, queue, input/output lots, countdown, spoilage risk, sale gate and NAV contribution.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build line with cost and economics | yes | yes | partial | Shop processing tab shows $90,000, 120 kg/day, 11% yield, 60-day shelf, $85/kg and a payback estimate with a caveat (`src/_astro/src/components/game/shop-dialog.tsx:451-510`); engine profile `cheese` (`src/farmbench/engine/value-added-processing.ts:56-69`) |
| Inspect line (capacity, yield, shelf, price) | partial | partial | partial | Line card shows capacity gauge and oldest lot, not the line's yield or price (`processing-desk.tsx:296-396`); price appears in the Sale panel (`:236-245`) |
| Raw-lot picker with kg / grade / age | yes | partial | no | Batch wizard lists id, product, grade, quantity, days held and value (`processing-batch-wizard.tsx:206-236`); generic action form is schema-based |
| Batch preview (in -> out, shelf, value) | partial | partial | no | `batchPreview` shows `planned kg -> output kg`, shelf life and estimate gross (`src/_astro/src/game/processing-plan.ts:543-622`); quality carried is not shown |
| Quantity bounded, default largest valid | partial | partial | no | Wizard caps at `min(lot kg, remainingKg)` and defaults the max (`processing-batch-wizard.tsx:74-109`); but `process_value_added_batch` takes no quantity, so the typed kg is not sent (`:149-154`) |
| Run batch and inspect output lot | partial | partial | partial | Process tool mints a finished lot (`src/farmbench/tools/registry/value-added-processing.ts:108-176`); lot inspector shows source, age, shelf, kg, grade and value for the oldest batch only (`processing-desk.tsx:371-385`) |
| 60-day clock visible | yes | partial | partial | `AgingClock` with cheese amber 15 / red 5 (`processing-plan.ts:225-237`; `processing-desk.tsx:158-195`); pending-expiry alert only at 7 days (`observe-alerts.ts:2195-2260`) |
| Sell or hold | partial | partial | no | Sale panel offers a read-only price and lien handling (`processing-desk.tsx:197-294`); no Hold control exists |
| Spoilage warned and reported | partial | partial | partial | Aging ladder sentence plus salvage line (`processing-desk.tsx:246-251`); spoilage alert aggregates batches (`observe-alerts.ts:2226-2236`) |
| NAV counted once | yes | yes | no | Lines are NAV-bearing structures (`value-added-processing.ts:1-7`); the cockpit has no NAV contribution card |
| Receipt with settled batch and id in Details | partial | partial | partial | Action dialog receipt stage (`action-dialog.tsx:428-445`); no cheese-specific settled lines or "Run another batch" |
| Specific failures and recovery | partial | partial | partial | Tool refusals carry codes (`value-added-processing.ts:139-150`); sale gate shows lien/hold reasons (`processing-desk.tsx:252-285`) |
| Crew / automation without auto-sell | partial | partial | no | Lifecycle chain exists (`src/farmbench/engine/lifecycle-chains.ts:369-405`); no duty card in the desk |

Legend: yes = the current surface carries the full requirement; partial = a related surface exists but a named piece is missing; no = nothing in the current dashboard carries it.

## Gaps

- The line card lists only the oldest batch (`processing-desk.tsx:310-317`); there is no batch queue with each batch's id, kg, age and shelf left.
- The wizard's quantity step is honest in its own note but misleading in effect: `process_value_added_batch` consumes the lot up to capacity, so a player who types 500 kg may have the whole lot processed (`processing-batch-wizard.tsx:149-154`).
- No quality carry-through: `batchPreview` reads yield and price from the line profile only (`processing-plan.ts:586-593`), and the lot inspector shows the output grade without the input grade.
- No Hold control on a finished lot; a lot ages simply by not being sold.
- The aging clock thresholds are presentation constants (`processing-plan.ts:220-237`), while the inbox alert fires at 7 days (`observe-alerts.ts:2195`); cheese can sit at "12 days left - plan the sale" with no inbox note.
- The Shop payback is gross-per-day only and says "before labour, energy and grade" (`shop-dialog.tsx:484-489`); it is not repeated in the build confirm.
- The sale receipt does not compare margin against selling the milk raw; the Sale panel only shows the register price and estimated revenue (`processing-desk.tsx:236-245`).
- No cheese-specific suggestion or tutorial step; the desk has a generic "Guided batch" button (`processing-desk.tsx:741-754`).

## Proposed UX

- Line card: add a compact queue strip under the capacity gauge - up to three rows "VAL-BATCH-… · 132 kg · 18 d old · 42 d left" with a chevron that opens the full list; the oldest lot stays the highlighted one.
- Batch dialog: make the quantity a real controlled step. If the engine tool cannot accept kg, say so on the field ("This line processes the lot up to today's capacity - 120 kg") and remove the editable kg, rather than accepting a number that is discarded.
- Preview: add "Grade in -> grade out" and "Quality carried: B -> artisan" when the engine publishes both; otherwise "grade before processing is not published".
- Lot inspector: add a "Sell now / Hold" pair; Hold is a no-op that pins the lot at the top of the card with "held - still aging".
- Sale panel: add a margin line "Cheese $4,275 vs milk at $X raw - difference $Y" when both registers are known, and a settlement receipt "85 $/kg x 50 kg = $4,250, lien clear".
- Aging: keep amber 15 / red 5, and mirror the 7-day inbox alert into the line card as "Inbox note sent at 7 days".
- AI trace: add a Processing card with line capacity, batches in flight, days to expiry, spoiled count and a NAV contribution line.

## Data and server needs

- `ValueAddedDeskView` already carries lines, batches, finished lots and line catalog (`src/_elysia/app/src/sessions/observation.ts:1208-1246`; `src/_elysia/app/src/protocol.ts:2647-2670`); the desk needs to render all batches, not the first one.
- A grade carry-through field needs the input lot grade and output lot grade on the same batch record; the output grade is already in the finished lot (`observe-alerts.ts:2350-2380`).
- A margin-vs-raw line needs the raw milk register price beside `salePriceCentsPerKg`.
- The batch receipt needs the engine's settled data (processed kg, output kg, lot id) rendered as named lines instead of a generic outcome banner.
- NAV contribution needs the line structure value and stock value in the value-added projection.

## Accessibility

- Keyboard path: Shop -> Build -> Details -> Review -> Receipt -> Processing desk -> batch wizard -> sale; Escape closes the batch dialog with a discard guard and returns focus to the line card.
- The shelf clock is text plus bar: "42 days left" is the accessible name of the bar, with amber/red also worded.
- Units are always kg, $/kg, $ and days; the kg input keeps a numeric field and 44 px step buttons at 360 px.
- The processed lot id sits in a Details disclosure, not in the card's accessible name.
- Reduced motion: the aging bar and count-ups settle instantly.

## Player mental model and learnability

- **Prerequisites:** the student has milk or can buy it, knows a lot is a unit of stock, and can read a cost line.
- **Likely misconception:** processing multiplies milk into cheese. The Shop card states 11 kg cheese per 100 kg milk before the $90,000 build.
- **First success:** pick a raw milk lot, preview the batch, run it, and sell the cheese with the ledger reconciled.
- **Teaching order:** the build cost and payback estimate, batching, the yield preview, the 60-day clock, then selling.
- **Safe practice:** a duplicate batch is refused without a double mint, and a lien-blocked sale explains how to release it.

## Usability risks

- **Building without understanding payback** - prevention: the Shop card shows a labelled estimate; recovery: the build confirm repeats capital and throughput.
- **Letting cheese pass 60 days** - prevention: amber at 15, red at 5, kg at risk; recovery: salvage sale for a stale lot.
- **Typing a kg that the tool ignores** - prevention: the field is removed or disabled when the tool consumes up to capacity; recovery: the receipt states the settled kg.
- **Batching more than capacity** - prevention: the cap is named on the kg field; recovery: reduce or split into days.
- **Expecting a typed price** - prevention: $85/kg is read-only everywhere; recovery: the sale panel shows the enforced price and net proceeds.
- **A batch dialog that traps after a capacity error** - prevention: the error sits on the kg field, Escape closes with a discard guard, focus returns; recovery: the draft kg is kept.

## Emotional experience and pacing

- **Before:** ambition - a real value-added business.
- **During:** operational focus - source milk, run batches, watch the clock.
- **After:** pride in a scarce product and a clean margin.
- **Peak and ending:** the first cheese sale is the peak; the hold-or-sell decision at the aging clock is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears in Holdings and capital posts once; reduced motion: instant card; sound: construction thud, opt-in.
- **Batch complete** (level 2): the processed lot id appears and the raw lot draws down; reduced motion: static lot card; sound: none.
- **Aging warning** (level 1): the clock shifts amber then red with days and kg at risk; reduced motion: static warning; sound: none.
- **Sale** (level 3): net proceeds count to the exact value and the ledger settles; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is $90,000 reachable in a first season, and if not, what should the card say about saving?
- Do students treat the 60-day clock as a decision or as a timer to ignore?
- Should cheese versus raw milk be compared side by side in the tutorial?

## Acceptance criteria

- [ ] A student can build the line, run a batch and sell cheese without JSON.
- [ ] The $90,000 cost and 11% yield are shown before commitment.
- [ ] The batch preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and enforced at every outlet.
- [ ] Shelf life and spoilage are visible before loss and reported after.
- [ ] Raw-lot quality carries into the finished lot, or the UI says it is not published.
- [ ] The line and stock contribute to NAV exactly once.
- [ ] Every failure is specific, non-destructive and recoverable.
- [ ] No tool name, JSON or raw lot id appears on the shop card, batch dialog or receipt; the batch id lives in Details.
- [ ] Batch kg is bounded and defaulted, and the UI never accepts a kg the tool ignores.
- [ ] Review shows in -> out, shelf life and estimated gross before the batch runs; the receipt settles the actual lot.
- [ ] The payback figure is labelled an estimate with its assumptions; a stale lot shows salvage value, not zero.
- [ ] At 360 px there is no overflow and axe is clean with the dialog open; a test names the capacity cap and the receipt stage.

## Core dependencies (out of scope)

- Exact line capital, throughput, yield, shelf-life and price tables.
- Spoilage share past shelf life, batch-minting rules and id formats.
- Sale-gate enforcement across outlets, lien checks and NAV computation.
- Accepting a batch quantity as a tool argument, or publishing why it cannot.
