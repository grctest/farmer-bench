# Cheese processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-01-cheese-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the cheese line exists in the engine with its $90,000 capital, 120 kg/day capacity, 11% yield and 60-day shelf life, and a guided batch wizard can open the processing form, but there is no build card or payback, no line card, no aging clock, no yield preview and no shelf-life-aware sale, and the wizard never selects which line runs the batch.

## What the prompt asks for

- Make the cheese line a clear, exciting capital decision with an honest payback picture.
- Make the batch real: a raw lot goes in, a processed lot comes out, and the player can inspect it.
- Make the 60-day shelf life a visible clock, not a surprise.
- Make the $85/kg sale price feel market-set and trustworthy - the player never types a price.
- Teach that raw quality carries into the finished lot.
- Make a bad batch, a stale lot or a blocked sale recoverable.
- Provide a Shop card, a build confirm, a line card, a batch dialog with a raw-lot picker and live preview, a lot inspector, a sale panel, aging warnings at 15 and 5 days, a spoilage report, and NAV counted once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build the line with cost and economics | partial | partial | no | `build_processing_line` is reachable only as a quick action in the Processing desk (`processing-desk.tsx:15-16, 158-167`) opening the generic form (`action-dialog.tsx:133-211`); the Shop has no processing tab (`shop-dialog.tsx:8-16`) and there is no payback card |
| Line card with capacity, batches, age, next action | no | no | no | No line card exists; line entities only appear as records in the Processing list (`processing-desk.tsx:197-240`) and never in Holdings (`holdings-card.tsx:248-268`) |
| Batch dialog with valid raw-lot picker | partial | partial | no | The wizard lists lots matching a kind regex (`processing-plan.ts:42-109`; `processing-batch-wizard.tsx:117-156`) and caps quantity at the lot quantity (`41-47`) |
| Live preview of in kg -> out kg, quality, shelf, gross | partial | partial | no | Preview shows input id, product, quantity, value, expected output only if the engine reports it, and a shelf life read from raw-lot fields (`processing-plan.ts:112-189`); the wizard itself says the engine settles yield later (`processing-batch-wizard.tsx:74-95`) |
| Choose which line runs the batch | no | no | no | The wizard picks the first available process action (`processing-batch-wizard.tsx:33-35`) and prefills only lot and quantity - never `line_id` (`61-72`), so a farm with cheese and butter lines cannot tell which one is used |
| Inspect the finished lot (id, source, age, shelf left, value) | partial | partial | no | Lots are records with generic fields and hints (`processing-desk.tsx:95-132, 242-275`); no shelf-life countdown, no source-lot link, no expected revenue |
| Sale at a read-only market price | partial | partial | no | Finished goods settle at the engine register ($85/kg for cheese, `value-added-processing.ts:207-215`; `markets.ts:171`), but the Market desk quote comes from `market.pricesCents[productId]` (`observe-views.ts:868-883`), which has no `processed_cheese` row, so a one-cent quote can face an $85/kg settlement |
| 60-day clock visible; amber 15, red 5 | no | no | no | The engine raises one expiry alert at 7 days (`observe-alerts.ts:2111-2174`); no clock, bar or threshold colours exist in the UI |
| Spoilage reported, never silent | partial | partial | no | Engine alerts and marks the batch spoiled (`observe-alerts.ts:2136-2155`); the lot keeps 40% of value (`value-added-processing.ts:295, 1063`); the UI only shows Inbox prose |
| NAV counts line and stock once | partial | partial | no | NAV lives only in the Finance desk (`finance-desk.tsx:225-283, 483`); nothing links a processing line or its stock to it |
| Duplicate batch refused, no double mint | yes | yes | no | The engine allows one line per kind and refuses invalid batches (`value-added-processing.ts:642-666, 723-760`); the wizard surfaces only generic action reasons (`processing-plan.ts:175-183`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The $90,000, 120 kg/day, 11% yield, 60 days and $85/kg figures are engine constants (`value-added-processing.ts:56-69`) that never appear together before the build; the generic form shows no capital, throughput or payback.
- The wizard cannot choose a line: it takes the first available process action (`processing-batch-wizard.tsx:33-35`) and prefills `lot_id` and quantity only (`61-72`), leaving `line_id` for the raw form.
- The preview has no yield math: `Expected output` is `unknown until processed` unless the raw lot record already carries a yield field (`processing-plan.ts:142-147`), so `1,200 kg milk -> 132 kg cheese` is never shown before commitment.
- `Shelf life` in the preview reads the raw lot's `shelf|expiry|days` fields (`processing-plan.ts:116-119`), not the batch's 60-day clock, so it can be absent or misleading.
- Quantity is capped by the lot, not by the line's remaining daily capacity (`processing-batch-wizard.tsx:41-47`); the engine silently processes only up to `capacityKgPerDay` and leaves the rest (`value-added-processing.ts:786-810`), so a 500 kg choice may quietly become a 120 kg batch.
- No aging clock or thresholds: the only warning is a 7-day Inbox alert (`observe-alerts.ts:2111-2174`), not the amber-15/red-5 design, and it does not say the kg at risk.
- No lot inspector: source lot, batch id, made-on day, age, shelf remaining and expected revenue live inside `get_value_added_status` (`tools/registry/value-added-processing.ts:180-260`), a tool the player never sees in the desk.
- The sale price shown can disagree with the settlement price: `saleableLots` derives the quote from the market register (`observe-views.ts:874-883`) while `sell_direct` and `sell_product` use the finished-good register (`market-channels.ts:514`; `markets.ts:171`).
- Spoilage is only prose in the Inbox; the spoiled lot is not visually marked in the Processing list and the salvage value is not shown before the sale.
- The build has no confirmation story: `this cannot be undone quickly`, what is included, and where the line appears are all missing from the generic dialog.

## Proposed UX

- **Shop -> Processing card**: `Cheese line - $90,000. Turns milk into cheese. 120 kg/day, about 11 kg cheese per 100 kg milk, 60-day shelf life, sells near $85/kg.` with a small `Payback at current prices: ~N seasons (estimate)` line and a caution that it is an estimate.
- **Build confirm**: exact capital, what is included (the line, its daily capacity and the processed-lot minting), where it appears (`Holdings -> Cheese line`), cash before -> after, and `This cannot be undone quickly`.
- **Line card** in Holdings: capacity gauge `0 / 120 kg today`, `2 batches in progress`, `oldest stock 41 d - 19 d to spoilage`, and a `Next best action` sentence.
- **Batch dialog**: line selector first (only owned lines that accept the chosen raw product), raw-lot picker with product, grade and value, a kg slider plus numeric field capped by `min(lot kg, remaining capacity)`, and a live preview: `1,200 kg milk -> 132 kg cheese · grade artisan · shelf 60 d · est. gross $11,220` with `cost $X` and an estimate label.
- **Lot inspector**: batch id, source lot, made-on day, age, `shelf life 60 d · 19 left`, kg, grade and register value, with a link back to the line.
- **Aging clock** on the line and lot: a bar plus text, amber at 15 days, red at 5, always with `kg at risk`.
- **Sale panel**: read-only `$85.00/kg`, buyer list, net proceeds and gate status; a lien-blocked sale explains `Release the lien first` and links the release.
- **Primary flow:** Shop card -> build confirm -> line card -> pick milk lot -> preview 132 kg -> run batch -> inspect VAL-LOT -> watch the clock -> sell at $85/kg -> ledger reconciles.
- **Empty state:** `No raw milk lots available - harvest or buy milk first.`

## Data and server needs

- A typed `valueAdded` desk slice with lines (kind, label, capacity, used today, resale value), batches (id, output lot, source lot, produced day, shelf life, days remaining, spoiled) and finished lots (price per kg, expected revenue) - the projection exists as `unknown` (`protocol.ts:949`) and is unused by the frontend.
- Publish the line profile constants (capital, capacity, yield, shelf, price) to the build card (`value-added-processing.ts:56-69`).
- Prefill `line_id` in the guided batch, or have the action resolve the line from the lot.
- Expose remaining daily capacity per line and the capacity-capped processed kg in the batch preview (`value-added-processing.ts:786-810`).
- Make the saleable-lot quote for `processed_*` products use the finished-good register (`observe-views.ts:874-883` versus `value-added-processing.ts:207-215`).
- Surface the expiry deadline fields already present in the alert data (`observe-alerts.ts:2146-2173`) as structured lot facts for the clock.
- Add processing verbs to the decision-trace domains; today `process_value_added_batch` and `build_processing_line` fall through to `other` (`decision-trace.ts:20-94`).

## Accessibility

- Keyboard path: Shop -> build confirm -> batch -> sell, with the slider mirrored by a numeric field and step buttons.
- The shelf-life clock is text plus bar (`19 days left`) and colour-blind-safe; the bar has an accessible name and value text.
- Units always shown: `kg`, `$/kg`, total `$`, days.
- The batch preview is a definition list, not a colour-coded table; estimates are prefixed `Estimate`.
- Reduced motion removes the aging animation and the sale count-up ends on the exact value.

## Player mental model and learnability

- **Prerequisites:** the student has milk or can buy it, knows a lot is a unit of stock, and can read a cost line.
- **Likely misconception:** processing multiplies milk into cheese; the Shop card states 11 kg cheese per 100 kg milk before the $90,000 decision.
- **First success:** pick a raw milk lot, preview the batch, run it, and sell 132 kg of cheese with the ledger reconciled.
- **Teaching order:** build cost and payback estimate, batching, the yield preview, the shelf-life clock, then selling.
- **Safe practice:** a duplicate batch is refused without a double mint, and a blocked sale explains the gate while keeping the lot.

## Usability risks

- **Building without understanding payback** - prevention: the Shop card shows an estimate and the confirm repeats capital and throughput; recovery: the line card shows daily capacity and stock so the sunk cost is legible.
- **Letting cheese age past 60 days** - prevention: amber at 15, red at 5, with kg at risk; recovery: a salvage sale is offered for a stale lot.
- **Batching more than capacity** - prevention: the slider caps at remaining kg; recovery: the preview says `120 kg today, 380 kg left for tomorrow`.
- **Typing or trusting a wrong price** - prevention: $85/kg is read-only everywhere and the sale panel shows net proceeds; recovery: the market quote and settlement must agree or the discrepancy is explained before the sale.

## Emotional experience and pacing

- **Before:** ambition - a real value-added business.
- **During:** operational focus - source milk, run batches, watch the aging clock.
- **After:** pride in a scarce product and a clean margin.
- **Peak and ending:** the first sale at $85/kg is the peak; the aging-clock hold-or-sell decision is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears in Holdings with the capital posted once; reduced motion: instant card; sound: construction thud, opt-in.
- **Batch complete** (level 2): the processed lot id appears and the raw lot draws down; reduced motion: static lot card; sound: none.
- **Aging warning** (level 1): the clock shifts amber then red with days and kg at risk; reduced motion: static warning; sound: none.
- **Sale** (level 3): net proceeds count to the exact value and the ledger settles; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is $90,000 reachable in a first season, and if not, what should the card say about saving?
- Do students treat the 60-day clock as a decision or as a timer to ignore?
- Should cheese versus raw milk be compared side by side in the tutorial?

## Acceptance criteria

- [ ] A student can build the line, run a batch and sell cheese without JSON.
- [ ] The $90,000 cost and the 11% yield are shown before commitment.
- [ ] The batch preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only, consistent between the quote and the settlement, and enforced at every outlet.
- [ ] Shelf life and spoilage are visible before loss and reported after.
- [ ] Raw-lot quality carries into the finished lot.
- [ ] The line and stock contribute to NAV exactly once.
- [ ] Every failure is specific, non-destructive and recoverable.

## Core dependencies (out of scope)

- Exact line capital, throughput, yield, shelf-life and price tables.
- Spoilage share past shelf life, batch-minting rules and id formats.
- Sale-gate enforcement across outlets, lien checks and NAV computation.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - line cards + aging ladder
  - batch wizard
- **Still open** (this report's own Gaps):
  - The $90,000, 120 kg/day, 11% yield, 60 days and $85/kg figures are engine constants (`value-added-processing.ts:56-69`) that never appear together before the build; the generic form shows no capital, throughput or payback. - still open
  - The wizard cannot choose a line: it takes the first available process action (`processing-batch-wizard.tsx:33-35`) and prefills `lot_id` and quantity only (`61-72`), leaving `line_id` for the raw form. - still open
  - The preview has no yield math: `Expected output` is `unknown until processed` unless the raw lot record already carries a yield field (`processing-plan.ts:142-147`), so `1,200 kg milk -> 132 kg cheese` is never shown before commitment. - still open
  - `Shelf life` in the preview reads the raw lot's `shelf|expiry|days` fields (`processing-plan.ts:116-119`), not the batch's 60-day clock, so it can be absent or misleading. - still open
  - Quantity is capped by the lot, not by the line's remaining daily capacity (`processing-batch-wizard.tsx:41-47`); the engine silently processes only up to `capacityKgPerDay` and leaves the rest (`value-added-processing.ts:786-810`), so a 500 kg choice may quietly become a 120 kg batch. - still open
  - No aging clock or thresholds: the only warning is a 7-day Inbox alert (`observe-alerts.ts:2111-2174`), not the amber-15/red-5 design, and it does not say the kg at risk. - _likely addressed - verify_ (wave: "line cards + aging ladder")
  - No lot inspector: source lot, batch id, made-on day, age, shelf remaining and expected revenue live inside `get_value_added_status` (`tools/registry/value-added-processing.ts:180-260`), a tool the player never sees in the desk. - still open
  - The sale price shown can disagree with the settlement price: `saleableLots` derives the quote from the market register (`observe-views.ts:874-883`) while `sell_direct` and `sell_product` use the finished-good register (`market-channels.ts:514`; `markets.ts:171`). - still open
  - Spoilage is only prose in the Inbox; the spoiled lot is not visually marked in the Processing list and the salvage value is not shown before the sale. - still open
  - The build has no confirmation story: `this cannot be undone quickly`, what is included, and where the line appears are all missing from the generic dialog. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
