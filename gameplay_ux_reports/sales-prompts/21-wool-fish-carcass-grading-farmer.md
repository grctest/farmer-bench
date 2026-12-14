# Wool, fish and carcass grading - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/21-wool-fish-carcass-grading-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - shearing, pond harvest and livestock processing all exist as real graded engines and tools, but the dashboard has no animal-products shelf, no processor ticket, no dressing-yield readout and no fish buyer card; products surface only as generic rows in the grain-shaped sale table.

## What the prompt asks for

- An animal-products shelf grouped by wool, fish and carcass, with total quantity, average grade and estimated value.
- Lot cards with product, quantity and unit, grade badge, dressing-yield gauge, origin animal or pond, and freshness.
- A processor ticket: gross weight, grade, yield, dockage, net, and an accepted/rejected stamp.
- A sale dialog with per-unit bids, a net estimate and a "what affects this price" expander.
- Before-commit warnings: processor rejects live weight, low yield, no buyer for this product.
- Only products that can actually be sold are shown; locked grade hints for grades not yet produced.
- Honest rejection: the lot is kept, the reason is attached, and a retry or improvement path is offered.
- Grade and yield visible on the lot, in the quote and on the receipt.
- Wool, fish and processor work as worker chores with a queue, and AI-mode rationale for processor choice.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Animal-products shelf grouped with totals and average grade | no | no | no | Every inventory lot is one flat row in `SaleableLots` (`components/game/market-depth.tsx:52-160`); no grouping, average or estimated value. |
| Lot card with grade, yield gauge, origin, freshness | partial | partial | partial | Table shows lot id, product, qty/unit, grade, net/unit, haircut (`market-depth.tsx:112-160`); no dressing yield, origin or freshness, and inspection gauges cover only wet holding, moisture, test weight, mycotoxin, dockage (`game/lot-quality.ts:259-313`). |
| Processor ticket with stamp | no | no | no | Processing desk is a record browser with field hints (`components/game/processing-desk.tsx:14-30,100-145`); no ticket or accepted/rejected stamp. |
| Sale dialog with per-unit bids and net estimate | partial | partial | partial | Generic sale wizard builds a base/haircut/net ticket (`components/game/grain-sale-wizard.tsx:66-83`; `game/sale-estimate.ts:14-44`); no per-product buyer bids or "what affects this price". |
| Wool shear → graded lot | yes | yes | yes | `Shear a flock` (`game/action-catalog.ts:374-382`) and `shear_wool` tool (`tools/registry/crop-animal-expansion.ts:447-470`); clip grade from fleece/health (`engine/livestock-husbandry.ts:1943-1985`), lot at `:2037-2100`, engine entry `engine/animal-enterprises.ts:267-297`. |
| Fish pond status and harvest → graded lot | yes | yes | yes | `build/stock/harvest/manage_fish_pond`, `get_fish_pond_status`, `sell_fish` (`crop-animal-expansion.ts:473-835`); harvest grades immature lots (`engine/animal-enterprises.ts:1300-1360`). |
| Fish pond card in the dashboard | no | no | no | A `ponds` desk slice is projected (`_elysia/app/src/protocol.ts:951`; `sessions/observation.ts:632`; payload `engine/observe-views.ts:4720-4742`) but no component reads `context.desks.ponds`. |
| Carcass processing → graded meat lot | yes | yes | yes | `Send animals to processing` (`action-catalog.ts:790-795`); `process_livestock` (`tools/registry/animal-care.ts:1136-1400`) with state-derived beef/swine/sheep/chicken grades (`engine/livestock-processing.ts:280-430,882-930`). |
| Processor acceptance preview | no | no | no | Acceptance, welfare floor and capacity are engine-only (`livestock-processing.ts:481,931-1015`); no processor card in the frontend. |
| Rejection visible, explained, lot kept | partial | partial | no | Tool returns the acceptance reasons as data; the outcome banner only shows code and message (`components/game/outcome-banner.tsx:194-240`). |
| Unit consistency across the flow | partial | partial | partial | Table prints `qty unit` (`market-depth.tsx:115-117`), but the shared quote is grain-oriented (`engine/observe-views.ts:873-933`) and the fish price shown there can disagree with `sell_fish` (`animal-enterprises.ts:1601-1618`). |
| Empty state naming the producing animals | partial | n/a | n/a | "No saleable lots in storage." (`market-depth.tsx:75-77`); no "shear, harvest or process first" guidance. |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview, slice or transcript covers part of it; no = nothing in that mode.

## Gaps

- There is no animal-products shelf. Wool, fish and meat are single rows among every other lot, so the player cannot compare the three enterprises at a glance.
- Dressing yield never reaches the player. The carcass grade is derived (`livestock-processing.ts:280-430`) and acceptance consumes weight and grade (`:931-1015`), but the lot view has no yield field and the processing wizard only shows a yield if a record happens to report one (`game/processing-plan.ts:111-140`).
- Processor acceptance is invisible before delivery: the player learns about underweight, welfare floor, quarantine, withdrawal or capacity only from the result (`livestock-processing.ts:954-1015`). There is no processor card and no "would be rejected today" list.
- Rejection reasons are not given a human surface. `processorDeliveryAcceptance` returns `reasons`, but the banner ignores detail (`outcome-banner.tsx:194-240`), and no ticket keeps the lot with its reason.
- The fish path is a trust trap in the shared table: with no market quote for fish, `netQuoteCentsPerUnit` floors at 1 cent (`observe-views.ts:873-883`) while `sell_fish` settles at the provisional price and its grade multiplier (`animal-enterprises.ts:1601-1618`; `crop-animal-expansion.ts:659-700`). A player reading the table sees a near-worthless lot.
- The `ponds` desk slice - fingerlings, days growing, days remaining, harvest readiness, health - is already on the wire but unrendered (`protocol.ts:951`; `sessions/observation.ts:632`).
- No grade inspection exists for animal products: the badge is a letter with no expander and no "what moved it" (`market-depth.tsx:118-131`).
- The processor queue, delivery slots and late-sale discount are engine concepts (`livestock-processing.ts:439-460,772-880`) with no UI.
- Wool clip history and fish pond history live only in generic records; there is no enterprise trend.
- Locked grade hints ("breed or feed for a finer fleece") are absent; the player sees nothing rather than a locked path.

## Proposed UX

- **Animal products shelf** on the Animals desk: three collapsible groups (Wool, Fish, Carcass) with quantity, average grade chip, estimated value and the top lot; each group opens its lots.
- **Lot card**: product and icon, quantity with unit, grade badge that expands to grade / yield / what moved it, origin animal or pond with a link, and a freshness line. Dressing yield is a labelled percentage gauge, visually separate from the per-unit price.
- **Fish pond card** fed by the existing slice: pond id, field, acres, fingerlings, days growing/remaining, readiness, health, and `Harvest` when ready.
- **Processor card**: daily capacity used, acceptance rules in plain lines (minimum weight, welfare floor, no live-weight lots), a "would be rejected today" list, and a delivery slot picker.
- **Processor ticket** after delivery: gross weight, grade, yield, dockage, net, and a large `Accepted` / `Docked` / `Rejected` stamp; a rejection keeps the lot with the reason and two buttons, `Retry at another processor` and `Improve the lot`.
- **Sale dialog**: buyer picker with per-unit bids, a net estimate per buyer and a "What affects this price" expander listing grade, yield, freshness and current discounts, each with its source.
- **Empty state**: "No animal products ready. Shear, harvest or process an animal first." with the three verbs.

Primary flow: shelf → lot → inspect grade and yield → sell or send to processor → preview acceptance and net → confirm → ticket → shelf value updates → adjust care.

## Data and server needs

- Extend `SaleableLotView` or add an animal-product view with `grade`, `dressingYieldPct`, `originAnimalId`/`sourcePondId`, freshness and the per-product quote (`_elysia/app/src/protocol.ts:646-673`).
- Give fish a quote path in the sales projection that uses `fishProvisionalPrice()` and `FISH_GRADE_MULTIPLIER` instead of the missing market price (`observe-views.ts:873-883`).
- Render the existing `ponds` slice, or promote it to a typed `fishPonds` view (`protocol.ts:951`).
- Project processor capacity, next slot, acceptance rules and the current rejection reasons into a `processor` desk slice (`livestock-processing.ts:62-176,931-1015`).
- Return a structured processor result (accepted, reasons, yield, dockage, net) that the ticket can render instead of an opaque code.
- Surface wool clip and fleece condition (grade, days since shear, moisture taint) on the herd view.
- Keep grade tables, multipliers and acceptance policy server-side.

## Accessibility

- The shelf groups are real landmarks with headings; each lot row is keyboard reachable and the grade badge opens with Enter.
- Grade badges use a letter plus a word ("A - prime"), and yield gauges carry a numeric percentage.
- Units are explicit on every number (`lb`, `kg`, `head`, `dozen`) and never switch silently between the table and the ticket.
- The ticket is a table with headers; the stamp also states its result in words.
- Reduced motion disables shearing/filleting flourishes; the numbers appear at their final values.
- The processor's rejection reason is announced in a live region and remains in the record.

## Player mental model and learnability

- **Prerequisites:** the student has animals or a pond and can read a lot with a quantity and unit.
- **Likely misconception:** every animal product is sellable everywhere, and yield is a price. The shelf must show only real products, and the lot card must separate yield percentage from $/unit.
- **First success:** shear one wool lot, sell it by grade, and read a receipt with grade and price per lb.
- **Teaching order:** shelf → lot grade and yield → processor ticket → buyer comparison → breeding/feeding for a better grade. The processor appears only after the first animal is ready to process.
- **Safe practice:** the sale dialog previews acceptance risk and net, and a rejected load returns to the holding pen with its reason.

## Usability risks

- **Sending a lot a processor will reject** - prevention: the processor card lists acceptance rules and today's rejections before delivery; recovery: the ticket keeps the lot and offers another processor or an improvement.
- **Reading the yield gauge as a price** - prevention: yield is a percent labelled "dressing yield", visually separate from $/unit; recovery: the ticket shows gross weight, grade, yield, dockage and net in that order.
- **Trusting a fish lot's 1-cent table quote** - prevention: the table must use the same provisional price as the sale; recovery: if it cannot, label the row "quote unavailable - sale settles at provisional price".
- **Trust risk - grade badge with no detail** - prevention: the badge expands to grade, yield and causes; recovery: the inspection card links to the animals or pond.

## Emotional experience and pacing

- **Before:** pride in the animals and the coming products.
- **During:** sorting and grading should feel tangible and fair - a fleece, a pond, a carcass, each with a number that means something.
- **After:** learning which grade actually pays, without shame for a low one.
- **Peak and ending:** the accepted processor ticket is the peak; the shelf value after the sale is the ending. Remove the mystery rejection.

## Juice and feedback moments

- **Product lot appears** (level 2): the lot card enters the shelf with its grade and yield; reduced motion: static card; sound: none.
- **Processor ticket** (level 3): the stamp lands after the line items, with a quieter treatment for a rejection; reduced motion: stamp and lines at once; sound: none for a rejection.
- **Buyer comparison** (level 1): net prices reorder with the per-unit bid; reduced motion: same; sound: none.

## Open questions

- Do students understand dressing yield before the first carcass, or does the gauge need a worked example?
- Is a rejection instructive enough with just a reason, or does it need the next-best processor listed?
- Should breeding/feeding grade improvements be visible in the same season they are made?

## Acceptance criteria

- [ ] Every product shown on the shelf can actually be sold somewhere.
- [ ] Grade and dressing yield appear on the lot, the quote and the receipt.
- [ ] The receipt net equals the processor ticket total.
- [ ] A processor rejection is visible, explained and keeps the lot.
- [ ] Dockage or yield loss reduces the posted amount, not just the label.
- [ ] Unit of measure is shown consistently through the whole flow.
- [ ] The player can compare the same product across buyers before committing.
- [ ] The result appears in the journal and inbox and links back to the lot.
- [ ] The fish pond card is driven by the same slice the tools read.

## Core dependencies (out of scope)

- Which animal products exist, their units, grade tables and price constants are catalog and engine truth.
- Dressing yields, fish grade thresholds and processor acceptance rules are engine calibration.
- Animal feeding, breeding and health effects on grade come from the livestock systems.
- Processor capacity and delivery-slot scheduling are machinery/processing rules; the UI only presents them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no animal-products shelf. Wool, fish and meat are single rows among every other lot, so the player cannot compare the three enterprises at a glance.
  - Dressing yield never reaches the player. The carcass grade is derived (`livestock-processing.ts:280-430`) and acceptance consumes weight and grade (`:931-1015`), but the lot view has no yield field and the processing wizard only shows a yield if a record happens to report one (`game/processing-plan.ts:111-140`).
  - Processor acceptance is invisible before delivery: the player learns about underweight, welfare floor, quarantine, withdrawal or capacity only from the result (`livestock-processing.ts:954-1015`). There is no processor card and no "would be rejected today" list.
  - Rejection reasons are not given a human surface. `processorDeliveryAcceptance` returns `reasons`, but the banner ignores detail (`outcome-banner.tsx:194-240`), and no ticket keeps the lot with its reason.
  - The fish path is a trust trap in the shared table: with no market quote for fish, `netQuoteCentsPerUnit` floors at 1 cent (`observe-views.ts:873-883`) while `sell_fish` settles at the provisional price and its grade multiplier (`animal-enterprises.ts:1601-1618`; `crop-animal-expansion.ts:659-700`). A player reading the table sees a near-worthless lot.
  - The `ponds` desk slice - fingerlings, days growing, days remaining, harvest readiness, health - is already on the wire but unrendered (`protocol.ts:951`; `sessions/observation.ts:632`).
  - No grade inspection exists for animal products: the badge is a letter with no expander and no "what moved it" (`market-depth.tsx:118-131`).
  - The processor queue, delivery slots and late-sale discount are engine concepts (`livestock-processing.ts:439-460,772-880`) with no UI.
  - Wool clip history and fish pond history live only in generic records; there is no enterprise trend.
  - Locked grade hints ("breed or feed for a finer fleece") are absent; the player sees nothing rather than a locked path.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
