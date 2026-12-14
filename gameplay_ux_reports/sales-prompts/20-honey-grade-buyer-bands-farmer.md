# Honey grade and buyer bands - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/20-honey-grade-buyer-bands-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine grades every honey harvest, derives buyer standing and enforces a band-based channel cap, but the dashboard offers only a raw credentials slice and the generic grain-shaped lot table: no honey lot card, no buyer board with capacity, no split, no receipt.

## What the prompt asks for

- A honey lot card: letter grade, quantity, moisture and purity, a plain reason, and a "best buyer today" hint.
- A honey market board with one card per buyer: standing band, remaining capacity, premium chip and net-price range.
- A sell dialog with quantity stepper ("you have 640 kg"), buyer picker, live quote and a split tab.
- A receipt drawer with gross, premium, fees and net, plus the standing change and capacity used.
- Grade taught as moisture, purity and defects → letter → price band.
- Standing taught as a relationship that improves bands and order size, with progress to the next band.
- Lot splitting taught as the normal response when a lot exceeds one buyer's capacity.
- The buyer's quote is the price; the player can never type a number.
- Honest warnings: buyer full, grade C earns no premium, suspended bands, late-delivery penalties.
- Empty state: "No honey buyers are open yet..."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Honey lot card with grade and reason | partial | partial | partial | Grade is one cell in the generic lot table (`components/game/market-depth.tsx:79-149`); a raw `credentials` slice prints `honeyGrade.grade`, `moisturePct` and `priceMultiplier` as dotted keys (`market-desk.tsx:723`; renderer `market-depth.tsx:594-637`; projection `engine/observe-views.ts:1268-1290`). No reason sentence. |
| Buyer board with band, capacity, premium, net range | partial | partial | partial | Generic `BuyerBoard` lists counterparties, band, score, multiplier and an estimated net per buyer (`market-depth.tsx:248-340`); no honey capacity, no premium chip, and its note that "standing is the only modelled difference" is wrong for honey. |
| Standing progress to next band | no | no | no | Band is a list row only; no score history or next-band threshold in the UI. |
| Sell dialog with quantity stepper and live quote | partial | partial | partial | Generic `ActionDialog` schema form (`components/game/action-dialog.tsx`); the lot table shows quantity and net/unit but there is no honey-specific quote panel. |
| Split a lot across buyers | no | no | no | `sell_product` settles one product quantity per call (`tools/registry/markets.ts:900-1120`); no split tab or multi-receipt flow. |
| Receipt with gross, premium, fees, net | no | no | no | Result data carries `buyerStandingPremiumPct`, `honeyBuyerPriceMultiplier` and `revenueCents` (`registry-livestock-sales.ts:1579-1600`), but no net/proceeds key, so `settlementPreview` renders no ticket (`game/settlement-preview.ts:148-200`); the outcome banner shows only the code and message (`components/game/outcome-banner.tsx:194-240`). |
| Capacity gate and plain "buyer full" message | partial | partial | partial | Engine caps by band - 2000/500/100 lb - and returns `BUYER_CHANNEL_CAP` with `saleableLb` (`registry-livestock-sales.ts:1100-1165`); the banner classifies it as a failure, not a held guard, because only `CAPACITY` prefixes count (`outcome-banner.tsx:20-31`). |
| Suspended band blocks the sale | partial | partial | partial | `buyerChannelGate` refuses with `BUYER_SUSPENDED` (`engine/apiary-quality.ts:963-995`); no buyer card explains the suspension or the residue cause. |
| Withdrawal / residue hold | yes | yes | yes | Held code `WITHDRAWAL_ACTIVE` (`outcome-banner.tsx:20-27`; `game/language.ts:36`); apiary hold checks (`registry-apiary-harvest.ts:33-58`) and sale block (`tools/registry/markets.ts:977-1000`). |
| Price is never player-typed | partial | partial | partial | Price aliases are stripped from generated schemas (`tools/input-schema-fallbacks.ts:769-780,1424-1428`); nothing in the honey flow explains why there is no price field. |
| Harvest produces a graded lot | yes | yes | yes | `manage_bees action=harvest` (`tools/livestock/apiary.ts:46-52`); grade and multiplier stamped on the lot and returned (`registry-apiary-harvest.ts:254-330,402-415`). |
| Standing updates from real outcomes | yes | yes | yes | `buyerStanding` from delivered/missed contracts and residue violations (`engine/apiary-quality.ts:497-550`), persisted per hive at harvest (`registry-apiary-harvest.ts:331-345`); no UI change readout. |
| Empty state | no | n/a | n/a | The Apiary channel panel appears only when the apiary desk has data (`components/game/neighbours-desk.tsx:630-680`). |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview, slice or transcript covers part of it; no = nothing in that mode.

## Gaps

- The honey market board does not exist. The nearest surface is the Apiary channel panel in the Neighbours desk, which filters a few scalars by key and lists pollination contracts as a preview (`neighbours-desk.tsx:285-290,630-680`) - it is not a buyer board and has no capacity meter.
- Grade is shown, but only through the generic credentials slice: camelCase keys with no units, no issue list and no "why this grade" sentence. `honeyGrade` already returns `issues` (`apiary-quality.ts:128-181`), and they are dropped on the floor.
- Capacity is engine-only. The band caps (2000/500/100 lb) live in `registry-livestock-sales.ts:1100-1140`; neither the lot table nor the buyer board shows remaining capacity, so the block arrives after the player has filled the form.
- The `BUYER_CHANNEL_CAP` outcome reads as a hard failure in the banner (`outcome-banner.tsx:20-31`), when it is an ordinary guard with a clear next step (split or reduce quantity).
- No split exists, although the channel cap makes it the canonical response; one sale call handles one quantity.
- No receipt. The result has a premium percentage and a multiplier but no settled net key, so the ticket component has nothing to render; the player cannot verify the quoted premium against cash.
- The buyer-standing panel is the global reputation list, not the apiary standing that actually drives the honey band; the two can disagree and nothing says which one priced the lot.
- The lot table's `Moisture` column is `null` for honey (it reads `lot.moisturePct`, `market-depth.tsx:149`), while the honey moisture that set the grade is available in `honeyGrade.moisturePct`.
- The price-field absence is silent. The schema strips price aliases, but no hint says "the buyer's quote is the price".
- Storage economics (carryover cost and oversupply discount) are computed (`registry-apiary-upkeep.ts:285-310`) and never shown, so "hold for a better grade" has no visible cost.
- Units drift: the prompt speaks in kg, the catalog and sale gate in lb (`catalog/data/products/livestock.json:20-34`; `buyerChannelGate` lb input). The UI must pick one and label it.

## Proposed UX

- **Honey lot card** in the Animals or Market desk: grade badge `B - table honey`, quantity with unit, two labelled bars for moisture (with the 18.6% A line) and floral purity (with the 80/90 bands), a one-sentence reason ("moisture 18.2% and purity 92% - grade B, 0.9x"), and a `Sell` verb.
- **Honey buyers board** on the Market desk: one compact card per buyer with name, band badge, capacity meter ("200 of 500 lb left this sale"), premium chip (`+2% reliable`) and a net range; sort by net, capacity or standing, with text summaries.
- **Sell dialog**: lot picker with "you have 640 lb", quantity stepper, buyer picker, and a live quote block - base $/lb, grade multiplier, standing premium, fees, net - each labelled `estimate` until settlement. No price input, plus a hint explaining that.
- **Split tab**: allocate the lot across up to three buyers, each row with its own remaining capacity and quote; the footer shows the combined quantity and net versus a single-buyer sale.
- **Receipt drawer** after settlement: gross, grade, premium, fees, net, capacity used and standing before → after, with a link back to the lot.
- **Standing panel**: band, score, progress bar to the next threshold, what the next band unlocks (premium and cap), and the events that moved it.
- **Guard copy**: "This buyer can take 200 lb today" with `Split` and `Reduce` buttons; a suspended buyer shows the residue violation and the path to recover.
- **Empty state** as the prompt words it, with a `Harvest honey` verb when hives have honey ready.
- Primary flow: honey lot → grade reason → buyers board → quantity and buyer (or split) → live quote → confirm → receipt → standing update → journal.

## Data and server needs

- Project the apiary grade, `issues`, honey moisture/purity and per-buyer band, capacity and premium into a typed `honey` desk slice; the engine data exists (`apiary-quality.ts:128-181,451-550,948-995`; `observe-views.ts:1268-1290`).
- Reuse `buyerChannelGate` for a read-only quote so the board, the dialog and the sale cannot disagree.
- Add a settled-net key (`netRevenueCents` or `netCents`) to the sale result so `settlementPreview` can build the receipt (`game/settlement-preview.ts:148-200`).
- Classify `BUYER_CHANNEL_CAP` as a held guard with a next action (`outcome-banner.tsx:20-31`).
- Expose per-lot hold (`lotHoldUntilTick`) and residue state on the lot view (`registry-apiary-harvest.ts:292,404`).
- Publish apiary standing (band, score, delivered/missed, residue count) separately from global counterparty reputation.
- Carry honey storage cost and oversupply discount into the hold decision.

## Accessibility

- Keyboard path: lot row → `Sell` → buyer → quantity → confirm; the dialog traps focus and returns it to the lot row.
- Grade and band are icon + text + shape, never color alone; the band badge spells the word.
- Capacity meters carry a numeric label ("200 of 500 lb"), not fill only.
- Prices and quantities use tabular figures with explicit `$` and `lb`; the split summary has a text total.
- The buyer board has a data-table alternative and a plain-language summary above it.
- Reduced motion disables any pour/drip animation; the receipt reveals in full.

## Player mental model and learnability

- **Prerequisites:** the student has harvested honey and holds a lot with a quantity and unit.
- **Likely misconception:** the player can name the price, or one buyer can take the whole tank. The sell dialog must have no price field, and the buyer board must show remaining capacity.
- **First success:** grade one lot, sell part of it to a band that pays a premium, and read the receipt line by line.
- **Teaching order:** harvest and grade → read band and capacity → sell to one buyer → split → build standing. Capacity is taught the first time a lot exceeds a buyer, not before.
- **Safe practice:** the quote is live and read-only until confirm, and a refused sale leaves the lot intact (`buyerChannelGate` returns before settlement).

## Usability risks

- **Overfilling a buyer's capacity** - prevention: the meter is labelled and the confirm disables above the cap; recovery: split across buyers from the dialog.
- **Trusting a premium chip that is not paid** - prevention: a chip appears only when the quote includes it and the receipt repeats it; recovery: the receipt itemizes the premium or its absence.
- **Assuming a typed price is accepted** - prevention: no price field, with a one-line reason; recovery: choose a buyer or quantity instead.
- **Trust risk - standing shown is not the standing used** - prevention: label the source ("buyer standing used for this quote") and show one number; recovery: the receipt shows the multiplier actually applied.

## Emotional experience and pacing

- **Before:** the harvest glow - golden frames and a full extractor.
- **During:** a matching puzzle - which drum to which buyer, with capacity as the constraint.
- **After:** satisfaction when a split beats one big sale; honesty when grade caps the price.
- **Peak and ending:** the multi-buyer split receipt is the peak; the buyer standing card after the season is the ending. Remove the feeling of a hidden quota.

## Juice and feedback moments

- **Grade badge** (level 1): the letter and reason appear on the lot; reduced motion: same; sound: none.
- **Sell receipt** (level 2): premium and fee lines reveal in order to the net; reduced motion: full receipt; sound: none.
- **Split across buyers** (level 3, only when the split wins): receipts stack and total to the quantity sold; reduced motion: final stack; sound: none.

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
- [ ] The player cannot type a price anywhere in the honey sale flow, and the form says why.
- [ ] The result appears in the journal and inbox and can be opened from the receipt back to the lot.

## Core dependencies (out of scope)

- Grade thresholds for moisture, purity and defects, band cutoffs, premium percentages and buyer capacity bands are engine and catalog calibration.
- Whether standing is global or per buyer, and how it decays, is engine state.
- Hive health and treatment-withdrawal timing come from the apiary systems; the sale UI only reflects them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The honey market board does not exist. The nearest surface is the Apiary channel panel in the Neighbours desk, which filters a few scalars by key and lists pollination contracts as a preview (`neighbours-desk.tsx:285-290,630-680`) - it is not a buyer board and has no capacity meter.
  - Grade is shown, but only through the generic credentials slice: camelCase keys with no units, no issue list and no "why this grade" sentence. `honeyGrade` already returns `issues` (`apiary-quality.ts:128-181`), and they are dropped on the floor.
  - Capacity is engine-only. The band caps (2000/500/100 lb) live in `registry-livestock-sales.ts:1100-1140`; neither the lot table nor the buyer board shows remaining capacity, so the block arrives after the player has filled the form.
  - The `BUYER_CHANNEL_CAP` outcome reads as a hard failure in the banner (`outcome-banner.tsx:20-31`), when it is an ordinary guard with a clear next step (split or reduce quantity).
  - No split exists, although the channel cap makes it the canonical response; one sale call handles one quantity.
  - No receipt. The result has a premium percentage and a multiplier but no settled net key, so the ticket component has nothing to render; the player cannot verify the quoted premium against cash.
  - The buyer-standing panel is the global reputation list, not the apiary standing that actually drives the honey band; the two can disagree and nothing says which one priced the lot.
  - The lot table's `Moisture` column is `null` for honey (it reads `lot.moisturePct`, `market-depth.tsx:149`), while the honey moisture that set the grade is available in `honeyGrade.moisturePct`.
  - The price-field absence is silent. The schema strips price aliases, but no hint says "the buyer's quote is the price".
  - Storage economics (carryover cost and oversupply discount) are computed (`registry-apiary-upkeep.ts:285-310`) and never shown, so "hold for a better grade" has no visible cost.
  - Units drift: the prompt speaks in kg, the catalog and sale gate in lb (`catalog/data/products/livestock.json:20-34`; `buyerChannelGate` lb input). The UI must pick one and label it.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
