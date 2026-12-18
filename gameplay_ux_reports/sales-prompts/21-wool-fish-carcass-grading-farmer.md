# Wool, fish and carcass grading - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/21-wool-fish-carcass-grading-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Wool tab publishes clip grade, fleece age and whether the clip is taken, the pond card publishes a persisted grade with survival, oxygen, season window and a harvest verb, and the packhouse shows graded lots with a grade ladder. The engine derives real beef, pork, sheep and chicken carcass grades, prices wool per lb by grade, and has processor acceptance rules with a price multiplier. But there is no animal-products shelf, carcass grade is never projected, dressing yield does not exist, and no screen shows acceptance rules or a processor ticket before or after delivery.

## What the prompt asks for

- Every animal product shown as a real, sellable lot only when it exists in the catalog.
- Grade and dressing yield visible on the lot, the quote and the receipt.
- The same animal producing different value: a better fleece, a heavier fish, a cleaner carcass.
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
| Animal-products shelf grouped by product | no | partial | no | Products sit in the generic saleable-lot table (`market-depth.tsx:244-374`); no wool/fish/carcass grouping exists. |
| Lot card with grade, unit, origin, freshness | partial | partial | no | Wool tab lists clip grade, fleece age and clip status (`animals-desk.tsx:1257-1338`); pond card lists grade "(persisted)", season window and days past maturity (`:1488-1630`). |
| Wool price per lb by grade | partial | partial | partial | `WOOL_CENTS_PER_LB = 113` and the grade multiplier price the clip (`animal-enterprises.ts:34`, `:282-287`); the panel shows only the letter grade (`animals-desk.tsx:1262-1285`). |
| Fish harvest with grade and weight | partial | partial | partial | Pond card has grow-out progress and Harvest/Stock/Manage buttons (`animals-desk.tsx:1596-1630`); the lot grade and weight are not previewed there. Fish lots carry a grade in lb (`animal-enterprises.ts:1547-1619`). |
| Carcass grade on the lot | partial | partial | no | Beef, pork, sheep, chicken and calf ladders are derived from persisted state (`livestock-processing.ts:279-430`, `:892-1043`); no herd page or lot card prints the result. |
| Processor acceptance rules before delivery | no | no | partial | `processorDeliveryAcceptance` returns reasons and a price multiplier (`livestock-processing.ts:966-1024`); nothing projects them before the call. |
| Processor ticket after delivery | no | no | no | No accepted/docked/rejected ticket surface exists; results land in the flat outcome details (`outcome-banner.tsx:596-615`). |
| Dressing yield shown and labelled | no | no | no | No dressing-yield value exists in the engine. |
| Compare the same product across buyers | partial | partial | no | The buyer board compares counterparties by net for one lot (`market-depth.tsx:523-660`), not a lot's net across outlets or standards. |
| Rejected lot stays and recovers | no | no | no | A rejection is a tool error banner; the lot is not presented with its reason and a retry path. |
| Units consistent through the flow | partial | partial | partial | The lot unit is shown in the market table (`market-depth.tsx:212-227`); the wool panel shows no lb and the pond shows no fish kg/lb (`animals-desk.tsx:1257-1338`, `:1488-1630`). |
| Empty state | no | no | no | The packhouse has "No graded lots in the cooler" (`processing-desk.tsx:547-551`); no animal-products empty state exists. |

## Gaps

- **There is no animal-products shelf.** Wool, fish and carcass live in three places: Animals tabs (`animals-desk.tsx:1257-1630`), the Processing desk (`processing-desk.tsx:500-610`) and Market lots (`market-depth.tsx:244-374`).
- **Carcass grade is computed but never projected.** The ladders are real (`livestock-processing.ts:279-430`, `:892-1043`), but `carcassGrade` appears only as an input to the delivery gate (`:944-945`), so the player cannot see why one pen grades better.
- **Processor acceptance reasons and the welfare/weight multiplier exist only inside the engine** (`livestock-processing.ts:966-1024`). There is no processor picker with rules, slot date or capacity read.
- **A rejection's reasons are lost on the way to the player.** `reasons` is an array, and the web layer keeps only top-level scalars (`manager.ts:337-351`; `preview-details.ts:20-63`), so the banner says "The delivery was rejected. Read the reason" (`language.ts:541-542`) with no reason shown. Nested `deliveryAcceptance` is dropped the same way (`markets.ts:2001-2006`).
- **No processor ticket.** An accepted or rejected load has no line-item receipt with grade, yield, dockage and net; the generic receipt stage is all there is (`action-dialog.tsx:1043-1109`).
- **Dressing yield is not modelled anywhere**, so the prompt's gauge would have to show a fake number; this is core work, not frontend.
- **The packhouse shows only the graded stage.** Harvest, cooling and sale lots are explicitly not published (`processing-desk.tsx:512-519`).
- **Wool grade has no dollar value beside it**, though the engine prices the clip per lb (`animal-enterprises.ts:282-287`).
- **Fish grade is a persisted letter with no reason, no weight and no net.** The pond card prints `Grade ... (persisted)` (`animals-desk.tsx:1548-1555`), and late-harvest mortality is an estimate with no dollar effect (`:1586-1594`).
- **No rejection recovery.** The prompt's "retry at another processor or improve the lot" path is absent.
- **No product-level empty state that names which animal produces a missing product.**
- **The lot table calls animal products "Crop" and prints the raw product id** (`market-depth.tsx:290-309`).
- **The sale wizard promises an elevator ticket for wool, fish and carcasses** (`grain-sale-wizard.tsx:160-163`), where no elevator ticket exists.

## Proposed UX

- **Animal products shelf** in the Office (and a compact strip in Holdings): three groups - Wool, Fish, Carcass - each with total quantity and unit, average grade, estimated value and a count of lots.
- **Lot card**: product name and icon, quantity with unit, grade badge with its letter and word ("A - prime"), a dressing-yield gauge marked "(estimate)" with its basis only when the engine computes it, the origin herd or pond, age and freshness.
- **Processor delivery dialog**: lot picker, processor picker whose rows state acceptance rules inline ("rejects live-weight lots", "welfare floor 50", "slot 2 days"), a bounded slot date defaulting to the next open one, and a deal block (gross weight, grade, yield, dockage, net) per processor before Confirm.
- **Processor ticket** as the receipt stage inside the dialog: accepted/docked/rejected stamp, gross, grade, yield, dockage and net lines, with `Deliver another lot`; a rejected lot stays on the stage with its reason and the next-best processor.
- **Wool panel upgrade**: clip grade beside price per lb and the lot value, fleece age, and a link to the minted lot.
- **Pond harvest preview**: expected fish grade, weight, survival and net before the work order is booked.
- Primary flow: shelf → lot → Deliver/Sell → processor or buyer → deal block → ticket.

## Data and server needs

- Project carcass grade per herd and finished lot from the existing helpers (`livestock-processing.ts:279-430`).
- Project processor acceptance into the delivery action: reasons, price multiplier, `nextSlotDay`, booked head and daily capacity (`livestock-processing.ts:966-1024`).
- Add a dressing-yield field to the lot and ticket only when the engine computes it; until then the UI must say "not modelled", not invent a gauge.
- Keep array and nested-object detail on the player path, or project `reasons` into a sentence, instead of dropping them (`manager.ts:337-351`).
- Group `saleableLots` by product class and add origin, grade word and net per outlet (`protocol.ts:1164-1196`).
- Publish wool price per lb and grade multiplier beside the clip grade (`animal-enterprises.ts:34`, `:282-287`).
- Project fish lot weight, grade reason and realized value from the pond harvest (`animal-enterprises.ts:1547-1619`).
- Persist processor tickets and rejection reasons; today the receipt board is elevator-only (`protocol.ts:1457-1474`).

## Accessibility

- Grade badges use letters plus a text label ("A - prime"); yield gauges carry a percentage and the word "yield".
- Units (lb, kg, head, bu) are explicit on every number and never switch silently; the hive kg vs lot lb split shows how easy that is to break.
- The processor ticket table stacks into labelled lines at 360 px; delivery controls are 44 px. The shared buttons are 24-36 px today (`button.tsx:23-30`), so this fails as built.
- The accepted/rejected stamp's accessible name is its outcome text (`receipt-celebration.tsx:54-122` renders the seal with an `aria-label`).
- Keyboard path: shelf → product group → lot → Sell/Deliver → Confirm, with focus returned to the lot.
- Reduced motion disables shearing and filleting animations; the reduced-motion block already exists (`global.css:216-224`).
- Tables offer a plain-language summary above a sortable grid.

## Player mental model and learnability

- **Prerequisites:** the student has animals or a pond and can read a lot with a quantity and unit.
- **Likely misconception:** every animal product is sellable everywhere. The shelf shows only products that exist, and each lot says which animal or pond produced it.
- **First success:** shear one wool lot, sell it by grade, and read the receipt with the grade and price per lb.
- **Teaching order:** shelf → lot grade and yield → processor ticket → buyer comparison → breeding or feeding for a better grade.
- **Safe practice:** the delivery dialog previews acceptance risk and net, and a rejected load returns to the holding pen with its reason.

## Usability risks

- **Sending a lot a processor rejects** - prevention: each processor row lists its acceptance rules before delivery; recovery: the ticket keeps the lot and offers another processor or improvement. Today the reasons are not even shown after rejection.
- **Reading the yield gauge as a price** - prevention: yield is a percent labelled "dressing yield (estimate)", separate from the per-unit price; recovery: the ticket shows gross weight, grade, yield, dockage and net.
- **Trusting a grade badge with no detail** - prevention: the badge expands to grade, yield and what moved them; recovery: the inspection card links to the animals or pond.
- **A processor shown as available when it cannot take the lot** - prevention: the option is disabled with the blocking rule in text; recovery: another processor or the holding pen is offered from the same row.
- **An estimated yield dressed as final** - prevention: a projected yield is marked "(estimate)" with its basis; recovery: the ticket shows the actual yield and any dockage against it.
- **A unit read wrong** - prevention: every quantity carries its unit and the lot unit is repeated in the dialog; recovery: the receipt repeats the settled unit and quantity.

## Emotional experience and pacing

- **Before:** pride in the animals and the products they will become.
- **During:** sorting and grading should feel tangible and fair.
- **After:** learning which grade actually pays.
- **Peak and ending:** the accepted processor ticket is the peak; the shelf value after the sale is the ending. Remove the mystery rejection.

## Juice and feedback moments

- **Product lot appears** (level 2): the lot card enters the shelf with grade and yield; reduced motion: static card; sound: none.
- **Processor ticket** (level 3): the accepted or rejected stamp lands after the line items; reduced motion: stamp and lines at once; sound: none for a rejection. `fb-stamp` already exists (`global.css:175-177`).
- **Buyer comparison** (level 1): net prices sort with the per-unit bid; reduced motion: same; sound: none.
- **Wool clip minted** (level 2): the fleece card fills with grade and value; reduced motion: final numbers; sound: none (the four current cues have no shear sound, `sfx.ts:4`).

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
- Which animal products exist, their units, grade tables and price constants are catalog and engine truth (`livestock.json`).
- Processor acceptance rules and carcass grade calibration are engine values (`livestock-processing.ts:279-430`, `:966-1024`).
- Animal feeding, breeding and health effects on grade come from the livestock systems.
- Persisting processor tickets outside the elevator receipt board (`protocol.ts:1457-1474`).
