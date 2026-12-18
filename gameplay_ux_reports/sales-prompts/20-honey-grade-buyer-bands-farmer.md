# Honey grade and buyer bands - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/20-honey-grade-buyer-bands-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Apiary desk shows honey kg, a stored grade with loss, storage temperature and humidity, taint grade, buyer standing and a withdrawal count, and the engine grades honey A/B/C/processing with named issues, prices buyer bands from one table and settles that band premium on the honey sale. But the grade reason is never rendered, no honey lot card or buyer board exists, the channel capacity is never projected, and the only place the band premium appears is a camelCase Credentials readout; there is no split sale.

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
| Honey lot with grade and quantity | partial | partial | partial | Hive facts show honey kg, stored grade with loss, storage °C/RH, taint grade and buyer standing (`apiary-desk.tsx:98-198`); saleable lots show the extracted lot generically (`market-depth.tsx:244-374`). |
| Grade reason (moisture, purity, defects) | no | no | no | `honeyGrade` returns `issues` such as "moisture above grade A" plus a multiplier (`apiary-quality.ts:169-221`); no frontend parser reads them. |
| Buyer bands and premium | partial | partial | no | A bare `Buyer standing` string on the hive (`apiary-desk.tsx:171`); `honeyBuyerPremiumPct` reaches a generic Credentials readout (`observe-views.ts:1741-1743`; `market-desk.tsx:1328`). |
| Remaining buyer capacity | no | no | no | The sale enforces band capacity of 2000/500/100 lb and a gate (`registry-livestock-sales.ts:1114-1128`; `apiary-quality.ts:20-21`, `:1011-1040`), but nothing projects it to the player. |
| Sell honey quote with premium, fees, net | partial | partial | partial | Honey sells through `sell_product`; the guided sale ladder shows base, grade, standing, moisture and dockage only (`sale-estimate.ts:36-144`). |
| Split a lot across buyers | no | no | no | One sale action takes one lot (`grain-sale-wizard.tsx:87-101`); no split control exists. |
| Standing progress to next band | no | no | no | The band is a string on the hive; the band table (`apiary-quality.ts:502-546`) has no progress view. |
| Receipt with standing change and capacity used | partial | partial | partial | The dialog has a receipt stage (`action-dialog.tsx:1043-1109`); the sale details carry `buyerStandingPremiumPct` but not standing change or capacity (`registry-livestock-sales.ts:1544-1552`). |
| Compare buyers by net price | partial | partial | no | The buyer board ranks counterparties by net for a lot (`market-depth.tsx:523-660`), not by honey kg or capacity. |
| No typed price | yes | yes | n/a | The guided sale has no price field and says a typed price is ignored (`grain-sale-wizard.tsx:249-252`). |
| Withdrawal / treatment block | partial | partial | no | The hive need says "Treatment withdrawal · N days left" (`apiary-plan.ts:367-380`), the summary counts withdrawals (`:409-431`), and `honeySaleBlocked` is a boolean in credentials (`observe-views.ts:1729-1732`). |
| Empty state | no | no | no | The desk shows zeros and hive cards; there is no honey-market empty state (`apiary-desk.tsx:862-888`). |

## Gaps

- **There is no honey lot card.** Extracted honey is an inventory lot priced per lb (`livestock.json:20-35`) but the Apiary desk only shows honey still in hives (`apiary-desk.tsx:98-198`).
- **The grade shown is the lead hive's stored grade, not the lot's settled grade.** `credentials.honeyGrade` is built from `state.apiary[0]` only (`observe-views.ts:1712-1740`), so a lot from another hive or an older extraction can read a different grade from the price it settles at.
- **The grade issues are never rendered.** The reasons exist (`apiary-quality.ts:188-204`) but no component consumes them.
- **The buyer premium is buried in an untyped blob.** `honeyBuyerPremiumPct` and `honeySaleBlocked` sit in `credentials: unknown` (`protocol.ts:1519`; `observe-views.ts:1725-1744`) and print through a generic readout with dotted camelCase keys (`market-depth.tsx:1419-1506`; `market-desk.tsx:1328`), not a chip, band or quote.
- **Capacity is enforced but not projected.** The honey sale gates on band capacity of 2000/500/100 lb (`registry-livestock-sales.ts:1114-1128`; `apiary-quality.ts:1011-1040`) and rejects an oversized sale with a reason, but the buyer board shows no remaining capacity, so the limit is discovered only on rejection.
- **The premium is not in the pre-sale quote.** `SaleableLotView` has no honey field (`protocol.ts:1164-1196`), so the ladder cannot show it (`sale-estimate.ts:36-144`).
- **The receipt shows a premium but drops the multipliers.** `buyerStandingPremiumPct` renders as a percent; `honeyGradeMultiplier` and `honeyBuyerPriceMultiplier` are filtered out by the settlement-key regex (`settlement-preview.ts:63-71`), so the net cannot be reconciled from the lines.
- **No split tab, no capacity meter, no full-buyer state.** The prompt's central "match drum to buyer" puzzle is absent.
- **The honey price authority note never reaches the player.** `apiaryMarket` computes "Catalog base price only; no exchange honey quote" (`apiary-plan.ts:591-620`) but nothing mounts it.
- **A unit mismatch is waiting to happen.** Hives and summaries read kg (`apiary-desk.tsx:111`, `:868`), the lot and channel capacity are lb (`livestock.json:20-35`; `registry-livestock-sales.ts:1114-1119`), and the prompt speaks kg. Any future capacity meter must convert and label, not mix them.
- **The band that prices the sale is the worst across every hive.** A single suspended or watch hive sets the band (and can block the sale) for all honey (`registry-livestock-sales.ts:1089-1113`), while the hive cards show each hive's own standing; the player can be gated by a hive they are not looking at.
- **No moisture/purity bars and no "best buyer today" hint**, although taint and standing are parsed (`apiary-plan.ts:232-327`).
- **The lot table calls the product a "Crop".** Honey lots appear under a Crop column with the raw product id (`market-depth.tsx:290-309`).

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

- Project a honey lot view with grade, issues, moisture and purity onto the saleable lots; the engine already returns them (`apiary-quality.ts:169-221`).
- Project per-buyer honey capacity and band premium from the engine's band table and channel caps (`apiary-quality.ts:502-546`; `registry-livestock-sales.ts:1114-1128`) and show them beside each buyer, converted to the lot's unit.
- Add `honeyPremiumPct` and `capacityRemainingKg` to `SaleableLotView` (`protocol.ts:1164-1196`) so preview and receipt print the same line.
- Replace the untyped `credentials` blob with a typed honey projection (`protocol.ts:1519`; `observe-views.ts:1706-1745`), and read the grade from the lot, not the lead hive.
- Expose the withdrawal window and days remaining instead of `honeySaleBlocked: boolean` (`observe-views.ts:1729-1732`).
- Add a split-sale engine path that emits one receipt per buyer and consumes capacity per receipt.
- Persist honey receipts and standing changes; the receipt board is elevator-only (`protocol.ts:1457-1474`).
- Publish buyer standards and honey price bands from the catalog rather than a single $5.00/lb anchor (`livestock.json:20-35`).

## Accessibility

- Grade and band use icon + text + shape, never colour alone.
- Capacity meters carry a numeric label, and the meter's accessible name is that label.
- kg, $/kg and percentages use tabular figures with units; the current readout prints raw keys and unitless multipliers (`market-depth.tsx:1419-1470`).
- The buyer table offers a text summary and a data-table view.
- Keyboard path: lot → Sell → buyer → quantity → Confirm. Escape opens the discard prompt and the first field is focused on the Details step, but the dialog implements no focus trap or focus return (`action-dialog.tsx:262-285`, `:307-316`), so the prompt's requirement is unmet.
- Reduced motion disables drip and pour animations; the numbers stay. The existing motion vocabulary is `fb-rise`, `fb-stamp` and `fb-fanfare` (`global.css:150-181`), with a reduced-motion block (`:216-224`).
- At 360 px the buyer board and split tab stack to one column with 44 px rows and no horizontal overflow - but the shared buttons are 24-36 px tall today (`button.tsx:23-30`).

## Player mental model and learnability

- **Prerequisites:** the student has harvested honey and holds a lot with a quantity.
- **Likely misconception:** the player can name the price, or one buyer can take the whole tank. The dialog must have no price field and the board must show remaining capacity.
- **First success:** grade one lot, sell part of it to a buyer whose band pays a premium, and read the receipt line by line.
- **Teaching order:** harvest and grade → buyer bands and capacity → one buyer → split → standing.
- **Safe practice:** the quote is live and read-only until Confirm, and a rejected sale leaves the lot intact.

## Usability risks

- **Overfilling a buyer's capacity** - prevention: the capacity meter is labelled and the stepper is bounded; recovery: split the lot from the same dialog. Today capacity is not shown at all.
- **Trusting a premium chip that is not paid** - prevention: a premium appears on a buyer row only if the quote includes it; recovery: the receipt itemizes the premium or its absence. Today the receipt can show the premium while dropping the grade multiplier (`settlement-preview.ts:63-71`).
- **Assuming a typed price is accepted** - prevention: no price field, with the note "the buyer's quote is the price"; recovery: the player changes buyer or quantity instead.
- **A buyer at zero capacity staying enabled** - prevention: the row is disabled with "full today" written out and a split shortcut; recovery: split or pick another buyer.
- **An ungraded lot read as grade A** - prevention: the lot shows "not graded" and no premium until the lab result exists; recovery: grade it or sell at the base band with the reason shown.
- **Reading kg and lb as the same number** - prevention: one unit per surface, with the conversion stated; recovery: the receipt repeats the settled unit.

## Emotional experience and pacing

- **Before:** the harvest glow - golden frames and a full extractor.
- **During:** the matching puzzle - which drum to which buyer.
- **After:** satisfaction when a split beats one big sale; honesty when grade caps the price.
- **Peak and ending:** the multi-buyer split receipt is the peak; the standing card after the season is the ending. Remove the feeling that the buyer's band is a hidden dice roll.

## Juice and feedback moments

- **Grade badge** (level 1): the letter and reason appear on the lot; reduced motion: same; sound: none.
- **Sell receipt** (level 2): premium and fees reveal line by line to the net; reduced motion: full receipt; sound: none.
- **Split across buyers** (level 3): receipts stack and add up to the quantity sold; reduced motion: final stack; sound: none.
- **Band change** (level 2): the standing card moves and names the next premium; reduced motion: number and label; sound: none. The current four synthesized cues (`sfx.ts:4`, `:43-49`) have no coin or paper sound, so any sound here is new and opt-in.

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
- [ ] Splitting one lot across buyers produces separate receipts that add up to the quantity sold.
- [ ] Standing changes only from real sale outcomes and is visible on the buyer card.
- [ ] The player cannot type a price anywhere in the honey sale flow.
- [ ] Every quantity is bounded by the lot and the buyer's remaining capacity, unit-labelled, and defaults to the smaller.
- [ ] The deal block (unit price, premium, fees, net) is visible before Confirm, and the receipt stage stays in the dialog with the standing change and capacity used.
- [ ] A buyer at zero capacity is disabled with "full today" in text, and the split tab is reachable from the same row.
- [ ] At 360 px the buyer board and split tab do not overflow, targets are 44 px, and axe is clean with the sell dialog open.
- [ ] A test names that the quoted net equals the posted cash for a split sale.

## Core dependencies (out of scope)

- Grade thresholds for moisture, purity and defects, band cutoffs, premium percentages and buyer capacity bands are engine and catalog calibration (`apiary-quality.ts`).
- Whether standing is global or per buyer, and how it decays, is engine state.
- Hive health and treatment withdrawal timing come from the apiary systems; the sale UI only reflects them.
- A split-sale engine path and per-buyer capacity consumption are core plumbing.
