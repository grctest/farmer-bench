# Wool, fish and carcass grading - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/21-wool-fish-carcass-grading-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Wool tab publishes clip grade, fleece age and whether the clip is taken, the pond card publishes a persisted grade with survival, oxygen, season window and a harvest verb, and the Processing desk shows graded packhouse lots with a grade ladder; the engine derives real beef, pork and sheep carcass grades and has processor acceptance reasons with a price multiplier. But there is no animal-products shelf, no dressing yield exists in the engine at all, and no screen shows a processor's acceptance rules or a processor ticket before or after delivery.

## What the prompt asks for

- Every animal product shown as a real, sellable lot only when it exists in the catalog.
- Grade and dressing yield visible on the lot, the quote and the receipt.
- The same animal can produce different value: a better fleece, a heavier fish, a cleaner carcass.
- Processor acceptance understandable: rejection and dockage are visible losses the player can respond to.
- Never display a product or grade path the player cannot sell.
- Guided Farm: Holdings → Animal products, a "This week at the processor" card, wool/fish/carcass lot cards, the sale dialog and receipt.
- Manual: the livestock-product sale form, processor delivery panel, lot rows with grade and yield.
- AI cockpit: shear, harvest, grade and sell calls with resulting grades and realized cash.
- Failure states: processor rejection, undersized fish, no buyer, an unowned product that says which animal produces it.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, trays and desks), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Animal-products shelf grouped by product | no | partial | no | Products appear in the generic Market lot table (`market-desk.tsx:930-949`); no wool/fish/carcass grouping exists. |
| Lot card with grade, unit, origin, freshness | partial | partial | no | The Wool tab lists clip grade, fleece age and annual clip (`animals-desk.tsx:1144-1235`); the pond card lists grade "(persisted)", season window and days past maturity (`:1401-1570`). |
| Wool price per lb by grade | partial | partial | partial | `WOOL_CENTS_PER_LB = 113` and a grade multiplier mint the clip (`animal-enterprises.ts:29-31`, `:267-300`; `livestock-husbandry.ts:2005-2070`); the panel shows only the letter grade. |
| Fish harvest with grade and weight | partial | partial | partial | The pond card has grow-out progress and Harvest/Stock/Manage buttons (`animals-desk.tsx:1536-1569`); the lot grade and weight are not previewed there. |
| Carcass grade on the lot | partial | partial | no | Beef, pork and sheep ladders are derived from persisted state (`livestock-processing.ts:279-430`); no herd page or lot card prints the resulting grade. |
| Processor acceptance rules before delivery | no | no | partial | `processorDeliveryAcceptance` returns reasons (sickness, quarantine, withdrawal, welfare floor, weight, slot, capacity) and a price multiplier (`livestock-processing.ts:980-1030`); nothing projects them. |
| Processor ticket after delivery | no | no | no | No accepted/docked/rejected ticket surface exists; results land in the flat outcome details (`outcome-banner.tsx:596-607`). |
| Dressing yield shown and labelled | no | no | no | No dressing-yield value exists in the engine to show. |
| Compare the same product across buyers | partial | partial | no | The generic buyer board compares counterparties (`market-desk.tsx:990-1030`), not a lot's net across outlets. |
| Rejected lot stays and recovers | no | no | no | A rejection is a tool error; the lot is not presented with its reason and a retry path. |
| Units consistent through the flow | partial | partial | partial | The lot unit is shown in the market table (`market-desk.tsx:932-934`); the wool panel shows no lb and the pond shows no kg of fish. |
| Empty state | no | no | no | No animal-products empty state; the packhouse has its own ("No graded lots in the cooler", `processing-desk.tsx:546-550`). |

## Gaps

- There is no animal-products shelf; wool, fish and carcass live in three different places (Animals tabs, Processing desk, Market lots).
- Carcass grade is computed (`livestock-processing.ts:279-430`) but never projected onto a herd, lot or sale quote, so the player cannot see why one pen grades better.
- Processor acceptance reasons and the welfare/weight multiplier (`livestock-processing.ts:980-1030`) exist only inside the engine; there is no processor picker with rules, no slot date and no capacity read.
- No processor ticket: an accepted or rejected load has no line-item receipt with grade, yield, dockage and net.
- Dressing yield is not modelled anywhere, so the prompt's gauge would have to show a fake number; this is core work, not frontend.
- The packhouse surface (`processing-desk.tsx:505-610`) shows graded lots and a ladder but explicitly says harvest, cooling and sale lots are not published in this slice (`:515-518`).
- Wool grade has no dollar value beside it, though the engine prices the clip per lb (`animal-enterprises.ts:29-31`).
- Fish grade is a persisted letter with no reason, no weight and no net; late-harvest mortality is an estimate with no dollar effect.
- No rejection recovery: the prompt's "retry at another processor or improve the lot" path is absent.
- No product-level empty state that names which animal produces a missing product.

## Proposed UX

- **Animal products shelf** in the Office (and a compact strip in Holdings): three groups - Wool, Fish, Carcass - each with total quantity and unit, average grade, estimated value and a count of lots.
- **Lot card**: product name and icon, quantity with unit, grade badge with its letter and word ("A - prime"), a dressing-yield gauge marked "(estimate)" with its basis when projected, the origin herd or pond, age and freshness.
- **Processor delivery dialog**: lot picker, processor picker whose rows state acceptance rules inline ("rejects live-weight lots", "welfare floor 50", "slot 2 days"), a bounded slot date defaulting to the next open one, and a deal block (gross weight, grade, yield, dockage, net) per processor before Confirm.
- **Processor ticket** as the receipt stage inside the dialog: accepted/docked/rejected stamp, gross, grade, yield, dockage and net lines, with `Deliver another lot`; a rejected lot stays on the stage with its reason and the next-best processor.
- **Wool panel upgrade**: clip grade beside price per lb and the lot value, fleece age, and a link to the minted lot.
- **Pond harvest preview**: expected fish grade, weight, survival and net before the work order is booked.
- Primary flow: shelf → lot → Deliver/Sell → processor or buyer → deal block → ticket.

## Data and server needs

- Project carcass grade per herd and finished lot from the existing helpers (`livestock-processing.ts:279-430`).
- Project processor acceptance into the delivery action: reasons, price multiplier, `nextSlotDay`, booked head and daily capacity (`livestock-processing.ts:980-1030`).
- Add a dressing-yield field to the lot and ticket only when the engine computes it; until then the UI must say "not modelled", not invent a gauge.
- Group `saleableLots` by product class and add origin, grade word and net per outlet (`protocol.ts:1060`).
- Publish wool price per lb and grade multiplier beside the clip grade (`animal-enterprises.ts:29-31`; `market-sale-paths.ts:745-753`).
- Project fish lot weight, grade reason and realized value from the pond harvest.
- Persist processor tickets and rejection reasons; today the receipt board is elevator-only (`protocol.ts:1360-1410`).

## Accessibility

- Grade badges use letters plus a text label ("A - prime"); yield gauges carry a percentage and the word "yield".
- Units (lb, kg, head, bu) are explicit on every number and never switch silently.
- The processor ticket table stacks into labelled lines at 360 px; delivery controls are 44 px.
- The accepted/rejected stamp's accessible name is its outcome text.
- Keyboard path: shelf → product group → lot → Sell/Deliver → Confirm, with focus returned to the lot.
- Reduced motion disables shearing and filleting animations.
- Tables offer a plain-language summary above a sortable grid.

## Player mental model and learnability

- **Prerequisites:** the student has animals or a pond and can read a lot with a quantity and unit.
- **Likely misconception:** every animal product is sellable everywhere. The shelf shows only products that exist, and each lot says which animal or pond produced it.
- **First success:** shear one wool lot, sell it by grade, and read the receipt with the grade and price per lb.
- **Teaching order:** shelf → lot grade and yield → processor ticket → buyer comparison → breeding or feeding for a better grade.
- **Safe practice:** the delivery dialog previews acceptance risk and net, and a rejected load returns to the holding pen with its reason.

## Usability risks

- **Sending a lot a processor rejects** - prevention: each processor row lists its acceptance rules before delivery; recovery: the ticket keeps the lot and offers another processor or improvement.
- **Reading the yield gauge as a price** - prevention: yield is a percent labelled "dressing yield (estimate)", separate from the per-unit price; recovery: the ticket shows gross weight, grade, yield, dockage and net.
- **Trusting a grade badge with no detail** - prevention: the badge expands to grade, yield and what moved them; recovery: the inspection card links to the animals or pond.
- **A processor shown as available when it cannot take the lot** - prevention: the option is disabled with the blocking rule in text; recovery: another processor or the holding pen is offered from the same row.
- **An estimated yield dressed as final** - prevention: a projected yield is marked "(estimate)" with its basis; recovery: the ticket shows the actual yield and any dockage against it.

## Emotional experience and pacing

- **Before:** pride in the animals and the products they will become.
- **During:** sorting and grading should feel tangible and fair.
- **After:** learning which grade actually pays.
- **Peak and ending:** the accepted processor ticket is the peak; the shelf value after the sale is the ending. Remove the mystery rejection.

## Juice and feedback moments

- **Product lot appears** (level 2): the lot card enters the shelf with grade and yield; reduced motion: static card; sound: none.
- **Processor ticket** (level 3): the accepted or rejected stamp lands after the line items; reduced motion: stamp and lines at once; sound: none for a rejection.
- **Buyer comparison** (level 1): net prices sort with the per-unit bid; reduced motion: same; sound: none.

## Open questions

- Do students understand dressing yield before the first carcass, or does it need a worked example?
- Is a rejection instructive enough with just a reason, or does it need the next-best processor listed?
- Should grade improvements from breeding or feeding show in the same season they are made?

## Acceptance criteria

- [ ] Every product shown on the shelf can actually be sold somewhere.
- [ ] Grade appears on the lot, the quote and the receipt; yield appears only when the engine computes it, labelled.
- [ ] The receipt net equals the processor ticket total.
- [ ] A processor rejection is visible, explained and keeps the lot.
- [ ] Dockage or yield loss reduces the posted amount, not just the label.
- [ ] The unit of measure is consistent through the whole flow.
- [ ] The player can compare the same product across buyers before committing.
- [ ] The result appears in the journal and inbox and links back to the lot.
- [ ] No placeholder product or grade path is shown.
- [ ] The delivery dialog states each processor's acceptance rule and the deal before Confirm, and ends in the ticket receipt.
- [ ] A lot with no grade reads "not graded".
- [ ] At 360 px the processor ticket has no horizontal overflow, targets are 44 px, and axe is clean with the dialog open.
- [ ] A test names that the receipt net equals the processor ticket total.

## Core dependencies (out of scope)

- Dressing yields do not exist in the engine today; a gauge needs core work first.
- Which animal products exist, their units, grade tables and price constants are catalog and engine truth.
- Processor acceptance rules and carcass grade calibration are engine values (`livestock-processing.ts:279-430`, `:980-1030`).
- Animal feeding, breeding and health effects on grade come from the livestock systems.
- Persisting processor tickets outside the elevator receipt board.
