# Butter processing line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-02-butter-line.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the butter line is fully specified in the engine ($45,000, 180 kg/day, 4.5% yield, 45 days, $95/kg) and the shared guided batch wizard can open the process form, but the dramatic yield ratio, the short shelf clock and the boutique value are never shown, and the wizard cannot pick the butter line over the cheese line.

## What the prompt asks for

- Make the low yield understandable up front: lots of raw input, little output, high per-kg value.
- Make the $45,000 build and the 45-day shelf life honest parts of the decision.
- Let the player run, inspect and sell real batches.
- Show that raw quality carries into the finished butter.
- Enforce the market price at every outlet; no player-typed price.
- Make spoilage and sale blocks visible and recoverable.
- Provide a Shop card, build confirm, line card, batch dialog with the ratio stated plainly, lot inspector, sale panel, aging at 10 and 3 days, and NAV counted once.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build with $45,000 and yield up front | partial | partial | no | `build_processing_line` is only a quick action in the Processing desk (`processing-desk.tsx:158-167`) through the generic form (`action-dialog.tsx:133-211`); the Shop has no processing tab (`shop-dialog.tsx:8-16`) |
| 4.5% yield understood before commit | no | no | no | Yield is the engine constant 0.045 (`value-added-processing.ts:70-82`); the preview shows output only when the raw lot already reports it (`processing-plan.ts:142-147`) and the wizard says the engine settles it (`processing-batch-wizard.tsx:82`) |
| Line card (capacity, batches, stock age, days to spoilage, next action) | no | no | no | No line card exists; line records are plain list rows (`processing-desk.tsx:197-240`) and Holdings excludes processing lines (`holdings-card.tsx:248-268`) |
| Batch dialog with raw-lot picker and kg slider | partial | partial | no | Lot picker filters by kind (`processing-plan.ts:42-109`; `processing-batch-wizard.tsx:117-156`) and quantity is capped by the lot, not the line (`41-47`) |
| Selects the butter line | no | no | no | The wizard takes the first available process action (`33-35`) and prefills only lot and quantity (`61-72`); with cheese and butter both owned, the line is ambiguous |
| Inspect finished butter (kg, grade, age, shelf left, value) | partial | partial | no | Generic record fields plus hints (`processing-desk.tsx:95-132, 242-275`); no shelf countdown or source-lot link |
| Sale at read-only $95/kg | partial | partial | no | Finished goods settle at the register (`value-added-processing.ts:207-215`; `markets.ts:171`), but the Market desk quote reads `market.pricesCents` (`observe-views.ts:874-883`), where `processed_butter` has no row |
| 45-day clock, amber 10, red 3 | no | no | no | Only a 7-day Inbox expiry alert exists (`observe-alerts.ts:2111-2174`); no clock or thresholds in the UI |
| Spoilage reported | partial | partial | no | Spoiled batches alert (`observe-alerts.ts:2136-2155`) and salvage keeps 40% of value (`value-added-processing.ts:295, 1063`); the UI shows Inbox prose only |
| Raw quality carries to finished lot | partial | partial | no | The engine books consumed value plus cost into the output lot (`value-added-processing.ts:930-950`); no UI shows the carry-through or the grade |
| NAV once | partial | partial | no | NAV is Finance-only (`finance-desk.tsx:225-283`); no line or stock link |
| Compare butter versus cheese on the same milk | no | no | no | No processing comparison surface exists; the only compare card is market futures `store or sell` (`market-desk.tsx:337-433`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The 4.5% ratio is never stated in the game: `1,000 kg milk -> 45 kg butter` exists only in the prompt and the engine constant (`value-added-processing.ts:70-82`), and the batch preview cannot compute it (`processing-plan.ts:142-147`).
- The $45,000 capital and $95/kg price never appear together before the build; the generic form offers no throughput, yield or expected value line.
- The butter line is not selectable: the wizard's first available process action may belong to any owned line (`processing-batch-wizard.tsx:33-35`), and `line_id` is not prefilled (`61-72`).
- The 45-day clock is invisible. The engine alert fires at 7 days for every line (`observe-alerts.ts:2111-2133`), so cheese, butter and canning share one threshold instead of butter's amber-10/red-3.
- The preview's `Shelf life` comes from the raw lot's fields (`processing-plan.ts:116-119`), not the batch's 45 days, so the most timing-sensitive line shows the least reliable clock.
- Capacity is not enforced in the wizard: quantity is capped by the lot (`processing-batch-wizard.tsx:41-47`) while the engine processes at most 180 kg that day (`value-added-processing.ts:786-810`).
- The sale quote can be one cent against a $95/kg settlement: the Market desk uses `market.pricesCents` (`observe-views.ts:874-883`) while the finished-good register is read at `market-channels.ts:514` and `markets.ts:171`.
- The finished butter's expected revenue ($95 x kg) is only in `get_value_added_status` (`tools/registry/value-added-processing.ts:228-245`), which has no desk surface.
- No butter-versus-cheese comparison on the same milk: the player cannot see that 1,000 kg milk makes 45 kg butter at $95 or 110 kg cheese at $85.
- The shared six-line cap (`value-added-processing.ts:288-289`) is invisible in the build form, so a seventh build fails as a generic rejection.
- Spoiled butter is not marked in the list and the salvage value is not previewed before the sale.

## Proposed UX

- **Shop -> Processing card**: `Butter line - $45,000. 180 kg/day. About 4.5 kg butter per 100 kg milk. Sells near $95/kg. Best for small, high-value batches.` with a `payback estimate` chip and a caution that it is an estimate.
- **Build confirm**: capital, included assets, placement in Holdings, cash before -> after, the shared `5 of 6 processing lines` indicator, and `This is a big commitment`.
- **Line card**: capacity gauge `0 / 180 kg today`, batches, `oldest stock 12 d`, `33 d to spoilage`, and `Next best action: sell 45 kg at $95/kg`.
- **Batch dialog**: line selector showing `Cultured butter · 180 kg/day · 4.5% yield`, raw-lot picker with grade and value, kg field plus slider capped by remaining capacity, and a preview `1,000 kg milk -> 45 kg butter · shelf 45 d · est. gross $4,275` with `This is a small, precious output` beside it.
- **Lot inspector**: source lot, made-on day, age, `shelf 45 d - 12 left`, kg, grade and `$95/kg` register value, with the expected revenue.
- **Aging clock**: text plus bar, amber at 10 days, red at 3, always with kg at risk; the same component supports cheese and canning thresholds.
- **Sale panel**: read-only `$95.00/kg`, buyers, net proceeds, gate status, and `Release the lien` when blocked.
- **Primary flow:** Shop card -> build confirm -> line card -> pick a cream lot -> preview 45 kg -> run -> inspect -> watch the clock -> sell before day 45 -> reconcile the margin -> decide whether to run another.
- **Empty state:** `No cream lots - your dairy or a purchase is needed first.`

## Data and server needs

- The typed `valueAdded` slice (lines with capacity and used kg, batches with shelf remaining, finished lots with price and expected revenue) is declared as `unknown` (`protocol.ts:949`) and has no frontend consumer.
- Publish the butter profile constants for the Shop card and preview (`value-added-processing.ts:70-82`).
- Prefill or require `line_id` in the guided batch, and expose per-line remaining capacity (`value-added-processing.ts:786-810`).
- Make the saleable-lot quote for `processed_butter` use the finished-good register (`observe-views.ts:874-883`).
- Project the batch shelf deadline as a structured fact for the clock instead of only an alert message (`observe-alerts.ts:2146-2173`).
- Give processing tools a decision-trace domain; today they land in `other` (`decision-trace.ts:20-94`).
- Expose the line count and cap (`value-added-processing.ts:288-289`) for the build confirm.

## Accessibility

- Keyboard path: Shop -> confirm -> batch -> sell; the kg slider is mirrored by a numeric input.
- The shelf clock is `12 days left` in text plus a colour-blind-safe bar; thresholds also change the wording, not only the colour.
- Units are always shown: `kg`, `$/kg`, `$`, days; the ratio is read as "about four and a half kilograms of butter from one hundred kilograms of milk".
- The preview is a definition list with `Estimate` prefixes; reduced motion disables the aging animation.
- Gauge and clock have accessible names and value text.

## Player mental model and learnability

- **Prerequisites:** the student has milk, can read a cost line, and has seen one processed lot.
- **Likely misconception:** a smaller output means a worse business; the preview states `1,000 kg milk -> 45 kg butter` beside `$95/kg` so the ratio and the price are read together.
- **First success:** run one butter batch and sell it before day 45.
- **Teaching order:** build cost and yield, batching, the 45-day clock, selling, then comparing butter with cheese.
- **Safe practice:** a duplicate batch is refused without a double mint, and a lien-blocked sale is explained while the lot stays intact.

## Usability risks

- **Underestimating input for the small output** - prevention: the ratio is stated plainly before confirm; recovery: the lot picker shows what each lot can produce.
- **Missing the short 45-day shelf** - prevention: amber at 10, red at 3, with kg at risk; recovery: a salvage sale for a stale lot.
- **Over-capacity batches** - prevention: the slider caps at remaining capacity; recovery: `180 kg today, the rest tomorrow`.
- **Expecting a negotiable price** - prevention: $95/kg is read-only everywhere and the sale panel shows net proceeds; recovery: a quote/settlement mismatch is explained before the lot is sold.

## Emotional experience and pacing

- **Before:** charm - a boutique product from a big input.
- **During:** tight-timing focus - churn, inspect, move it.
- **After:** satisfaction at a small, valuable lot sold in time.
- **Peak and ending:** the first butter sale is the peak; the hold-or-sell aging decision is the ending.

## Juice and feedback moments

- **Build line** (level 2): the line card appears and capital posts once; reduced motion: instant; sound: construction thud, opt-in.
- **Batch complete** (level 2): the butter lot mints with its id and the raw lot draws down; reduced motion: static; sound: none.
- **Aging warning** (level 1): the clock shifts amber then red with kg at risk; reduced motion: static; sound: none.
- **Sale** (level 3): proceeds count to the exact value and the margin line settles; reduced motion: final figures with a highlight; sound: register, opt-in.

## Open questions

- Is the dramatic yield ratio motivating or discouraging at the Shop card?
- Should butter unlock before or after cheese for a first dairy lesson?
- Does the 45-day clock need a calendar view, or is the line card enough?

## Acceptance criteria

- [ ] A student can build, batch and sell butter without JSON.
- [ ] The 4.5% yield and 45-day shelf are shown before commitment.
- [ ] The preview shows input, output, shelf life and estimated value.
- [ ] The sale price is read-only and consistent at all outlets.
- [ ] Spoilage is warned before and reported after.
- [ ] Quality carries from raw lot to finished lot.
- [ ] NAV counts the line and stock once.
- [ ] Failures are specific and recoverable.

## Core dependencies (out of scope)

- Line capital, throughput, yield, shelf-life and price tables.
- Spoilage behaviour, lot minting and id format.
- Sale gates, lien checks and NAV.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - line cards + aging ladder
  - batch wizard
- **Still open** (this report's own Gaps):
  - The 4.5% ratio is never stated in the game: `1,000 kg milk -> 45 kg butter` exists only in the prompt and the engine constant (`value-added-processing.ts:70-82`), and the batch preview cannot compute it (`processing-plan.ts:142-147`). - still open
  - The $45,000 capital and $95/kg price never appear together before the build; the generic form offers no throughput, yield or expected value line. - still open
  - The butter line is not selectable: the wizard's first available process action may belong to any owned line (`processing-batch-wizard.tsx:33-35`), and `line_id` is not prefilled (`61-72`). - still open
  - The 45-day clock is invisible. The engine alert fires at 7 days for every line (`observe-alerts.ts:2111-2133`), so cheese, butter and canning share one threshold instead of butter's amber-10/red-3. - still open
  - The preview's `Shelf life` comes from the raw lot's fields (`processing-plan.ts:116-119`), not the batch's 45 days, so the most timing-sensitive line shows the least reliable clock. - still open
  - Capacity is not enforced in the wizard: quantity is capped by the lot (`processing-batch-wizard.tsx:41-47`) while the engine processes at most 180 kg that day (`value-added-processing.ts:786-810`). - still open
  - The sale quote can be one cent against a $95/kg settlement: the Market desk uses `market.pricesCents` (`observe-views.ts:874-883`) while the finished-good register is read at `market-channels.ts:514` and `markets.ts:171`. - still open
  - The finished butter's expected revenue ($95 x kg) is only in `get_value_added_status` (`tools/registry/value-added-processing.ts:228-245`), which has no desk surface. - still open
  - No butter-versus-cheese comparison on the same milk: the player cannot see that 1,000 kg milk makes 45 kg butter at $95 or 110 kg cheese at $85. - still open
  - The shared six-line cap (`value-added-processing.ts:288-289`) is invisible in the build form, so a seventh build fails as a generic rejection. - still open
  - Spoiled butter is not marked in the list and the salvage value is not previewed before the sale. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
