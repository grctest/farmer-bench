# Honey grade and buyer bands - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/20-honey-grade-buyer-bands-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Apiary desk shows honey kg, a stored grade with loss, storage temperature and humidity, buyer standing and taint grade, and the Credentials slice publishes the honey grade and buyer-band premium; the engine grades honey A/B/C/processing with reasons, applies storage quality, and defines per-band premiums and a buyer channel capacity. But there is no honey lot card, no grade reason or bars, no buyer board with capacity, no split, and no honey sale dialog or receipt that ties the premium to a paid quote.

## What the prompt asks for

- Honey grade made legible: moisture, purity and defects become a letter grade with a reason and a price band.
- Buyer standing as a relationship with better bands and bigger orders.
- An honest premium: anything promised on a buyer card must appear in the quote and receipt.
- Lot splitting taught: one tank often sells better across several buyers.
- The buyer sets the price; the player never types one.
- Guided Farm: harvest card, honey lot card with grade badge, a Honey buyers card and a Sell honey dialog.
- Manual: honey sale form, standing panel, lot rows with grade, quantity and unit.
- AI cockpit: harvest, split and sell calls annotated with grade, band, remaining capacity and realized price.
- Failure states: buyer full, lot larger than capacity, withdrawal, no price field, a failed grade with its reason.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, trays and desks), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honey lot with grade and quantity | partial | partial | partial | Only hive facts show `Honey {kg}`, `Stored grade` with loss, storage °C/RH and taint grade (`apiary-desk.tsx:96-200`); no lot card groups extracted honey. |
| Grade reason (moisture, purity, defects) | partial | partial | no | `honeyGrade` returns issues such as "moisture above grade A" and a multiplier (`apiary-quality.ts:127-180`); the desk prints the grade, not the reason. |
| Buyer bands and premium | partial | partial | no | The hive prints a bare `Buyer standing` string (`apiary-desk.tsx:168`); the Credentials readout publishes `honeyBuyerPremiumPct` (`observe-views.ts:1690-1730`; `market-desk.tsx:1038`). |
| Remaining buyer capacity | no | no | no | `DEFAULT_BUYER_CHANNEL_LB = 500` exists (`apiary-quality.ts:24-25`); no projection or meter shows capacity. |
| Sell honey quote with premium, fees, net | partial | partial | partial | Honey is a saleable lot sold through `sell_product`; the generic ladder shows grade and standing (`sale-estimate.ts:24-120`) but no honey premium line. |
| Split a lot across buyers | no | no | no | No split control exists in the sale dialog; one action sells one lot. |
| Standing progress to next band | no | no | no | The band is a string on the hive; there is no progress or "what it unlocks" view (`apiary-quality.ts:461-520`). |
| Receipt with standing change and capacity used | partial | partial | partial | Result details print as a flat list (`outcome-banner.tsx:596-607`); standing and capacity are not in the receipt. |
| Compare buyers by net price | partial | partial | no | A generic buyer board ranks counterparties by band and multiplier (`market-desk.tsx:990-1030`), not by honey net per kg. |
| No typed price | yes | yes | n/a | The sale goes through the action form's own fields; no price input is offered. |
| Withdrawal / treatment block | partial | partial | no | `apiarySaleBlocked` feeds the credentials slice (`observe-views.ts:1718-1726`); the block is a boolean, not a named window. |
| Empty state | no | no | no | No honey-market empty state exists; the apiary desk simply shows zero kg (`apiary-desk.tsx:860-890`). |

## Gaps

- There is no honey lot card. Extracted honey exists as an inventory lot (`honey_extracted`, priced at $5.00/lb in `livestock.json:22-35`) but the apiary desk only shows honey still in hives.
- The grade shown is the hive's stored grade, not the lot's settled grade; the reasons `honeyGrade` returns (`apiary-quality.ts:127-180`) are never rendered.
- `honeyGrade` and `honeyBuyerPremiumPct` are bundled into an untyped `credentials` blob (`protocol.ts:1410`) and printed by a generic readout, so they are easy to miss and cannot drive a chip, a band or a quote.
- Buyer-band premium is not applied to a visible per-buyer quote. The band table (`apiary-quality.ts:461-520`) and capacity constant (`:24-25`) have no projection.
- No capacity meter, no full-buyer state and no split tab; the prompt's central "match drum to buyer" puzzle is absent.
- The market authority note admits honey has catalog price only and no exchange quote (`apiary-plan.ts:626-629`), which is honest but leaves the player with no price band to read.
- The sale receipt does not report the standing change or capacity consumed, so the relationship loop never closes.
- No moisture/purity bars and no "best buyer today" hint on the honey lot (`apiary-plan.ts:230-270` parses taint and standing only).

## Proposed UX

- **Honey lot card** in Holdings: grade badge A/B/C/processing, kg, moisture and floral-purity bars with their thresholds, a one-line reason ("18.2% moisture - grade B"), storage age, and "best buyer today: Northgate, $5.30/kg".
- **Honey buyers strip** on the Apiary desk and Market: one row per buyer with band badge, capacity meter labelled "200 of 800 kg left today", premium chip and a net $/kg range; sort by net, capacity or standing.
- **Sell honey dialog**: lot picker, buyer picker, quantity stepper bounded by `min(lot, capacity)` and defaulted to the smaller, a read-only quote panel (unit price, premium, fees, net) beside the next-best buyer's net, and a `Split across buyers` tab.
- **Receipt stage in the dialog**: gross, premium, fees and net lines, standing change, capacity used, and `Sell another drum`.
- **Standing card**: current band, progress to the next band, the premium at each band and what unlocks it.
- **Grade drawer**: the letter, the reason list and a tip for the next harvest.
- **Empty state:** "No honey buyers are open yet. Harvest honey or raise your standing to attract them."
- Primary flow: Apiary desk → honey lot → buyer → quantity → Confirm → receipt → split the remainder.

## Data and server needs

- Project a honey lot view with grade, issues, moisture and purity onto the saleable lots; the engine already returns them (`apiary-quality.ts:127-180`, `:338-400`).
- Project per-buyer honey capacity and band premium from the engine table (`apiary-quality.ts:24-25`, `:461-520`) and show them beside each buyer.
- Add `honeyPremiumPct` and `capacityRemainingKg` to `SaleableLotView` (`protocol.ts:1060`) so the preview and receipt print the same line.
- Replace the untyped `credentials` blob with a typed honey-credentials projection (`protocol.ts:1410`; `observe-views.ts:1690-1730`).
- Expose the withdrawal window and its days remaining instead of `honeySaleBlocked: boolean` (`observe-views.ts:1718-1726`; `food-safety.ts:1012`).
- Add a split-sale engine path that emits one receipt per buyer and consumes capacity per receipt.
- Persist honey receipts and standing changes; the receipt board is elevator-only today (`protocol.ts:1360-1410`).
- Publish buyer standards and honey price bands from the catalog rather than a single $5.00/lb anchor (`livestock.json:22-35`).

## Accessibility

- Grade and band use icon + text + shape, never colour alone.
- Capacity meters carry a numeric label, and the meter's accessible name is that label.
- kg, $/kg and percentages use tabular figures with units.
- The buyer table offers a text summary and a data-table view.
- Keyboard path: lot → Sell → buyer → quantity → Confirm; the dialog traps focus and returns it to the lot card.
- Reduced motion disables drip and pour animations; the numbers stay.
- At 360 px the buyer board and split tab stack to one column with 44 px rows and no horizontal overflow.

## Player mental model and learnability

- **Prerequisites:** the student has harvested honey and holds a lot with a quantity in kg.
- **Likely misconception:** the player can name the price, or one buyer can take the whole tank. The dialog must have no price field and the board must show remaining capacity.
- **First success:** grade one lot, sell part of it to a buyer whose band pays a premium, and read the receipt line by line.
- **Teaching order:** harvest and grade → buyer bands and capacity → one buyer → split → standing.
- **Safe practice:** the quote is live and read-only until Confirm, and a rejected sale leaves the lot intact.

## Usability risks

- **Overfilling a buyer's capacity** - prevention: the capacity meter is labelled and the stepper is bounded; recovery: split the lot from the same dialog.
- **Trusting a premium chip that is not paid** - prevention: a premium appears on a buyer row only if the quote includes it; recovery: the receipt itemizes the premium or its absence.
- **Assuming a typed price is accepted** - prevention: no price field, with the note "the buyer's quote is the price"; recovery: the player changes buyer or quantity instead.
- **A buyer at zero capacity staying enabled** - prevention: the row is disabled with "full today" written out and a split shortcut; recovery: split or pick another buyer.
- **An ungraded lot read as grade A** - prevention: the lot shows "not graded" and no premium until the lab result exists; recovery: grade it or sell at the base band with the reason shown.

## Emotional experience and pacing

- **Before:** the harvest glow - golden frames and a full extractor.
- **During:** the matching puzzle - which drum to which buyer.
- **After:** satisfaction when a split beats one big sale; honesty when grade caps the price.
- **Peak and ending:** the multi-buyer split receipt is the peak; the standing card after the season is the ending.

## Juice and feedback moments

- **Grade badge** (level 1): the letter and reason appear on the lot; reduced motion: same; sound: none.
- **Sell receipt** (level 2): premium and fees reveal line by line to the net; reduced motion: full receipt; sound: none.
- **Split across buyers** (level 3): receipts stack and add up to the quantity sold; reduced motion: final stack; sound: none.
- **Band change** (level 2): the standing card moves and names the next premium; reduced motion: number and label; sound: none.

## Open questions

- Do students split lots naturally, or only after capacity blocks them?
- Does standing feel earned if prices move only a few percent per band?
- Is a grade C drum better held for a better grade or sold at the base band?

## Acceptance criteria

- [ ] A honey lot shows its grade, the reason and the price band it falls into.
- [ ] The buyer board shows standing band, remaining capacity and any premium before the player commits.
- [ ] The quoted net price equals the cash posted in the receipt.
- [ ] A premium shown on a buyer card appears as a receipt line item, or is not shown at all.
- [ ] A sale larger than a buyer's capacity is blocked with a split suggestion.
- [ ] Splitting one lot produces separate receipts that add up to the quantity sold.
- [ ] Standing changes only from real sale outcomes and is visible on the buyer card.
- [ ] The player cannot type a price anywhere in the honey sale flow.
- [ ] Every quantity is bounded by the lot and the buyer's remaining capacity, unit-labelled in kg, and defaults to the smaller.
- [ ] The deal block (unit price, premium, fees, net) is visible before Confirm, and the receipt stage stays in the dialog with the standing change and capacity used.
- [ ] A buyer at zero capacity is disabled with "full today" in text, and the split tab is reachable from the same row.
- [ ] At 360 px the buyer board and split tab do not overflow, targets are 44 px, and axe is clean with the sell dialog open.
- [ ] A test names that the quoted net equals the posted cash for a split sale.

## Core dependencies (out of scope)

- Grade thresholds for moisture, purity and defects, band cutoffs, premium percentages and buyer capacity bands are engine and catalog calibration (`apiary-quality.ts`).
- Whether standing is global or per buyer, and how it decays, is engine state.
- Hive health and treatment withdrawal timing come from the apiary systems; the sale UI only reflects them.
- A split-sale engine path and per-buyer capacity consumption are core plumbing.
