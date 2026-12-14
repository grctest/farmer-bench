# Oilseed sunflower vs ornamental bunches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine already separates the two sunflower products by unit (pounds for oilseed, bunches for ornamentals), quotes each in its own unit, validates flower crops to bunch units and rejects mass paths for bunch lots; but the dashboard shows raw product ids with a unit only in one table, titles every sale "Sell grain", has no outlet comparison, no unit-mismatch card and no unit helper, so a student can still mistake one business for the other.

## What the prompt asks for

- Units taught by doing: pounds for oilseed, bunches for ornamentals, and the sale screen always names the unit.
- Separate outlets: the oil crusher buys pounds, the florist buys bunches, and neither accepts the other's lot.
- A visible price basis: a per-pound quote and a per-bunch quote are never shown as the same number.
- No accidental double payment: one lot settles through one matching outlet only.
- A clean comparison: the same sunflower field grown for seed or for flowers, with different economics.
- Guided Farm: two product cards and a unit-helper chip wherever a sunflower lot appears.
- Manual: Holdings > Sunflower lot with a unit badge, and Markets with the two channels.
- AI cockpit: the lot unit, the outlet chosen and any unit-mismatch rejection.
- Lot rows with product, unit, quantity, grade and best-outlet hint; a sale dialog naming the unit in its header; a mismatch card with a redirect; a price-basis note; an empty state.
- Journal lines with the per-unit quote and net, plus warnings for a wrong outlet and for storage weight changes.
- Keyboard path, spelled-out units, icon-plus-text mismatch, tabular figures and a plain-language glossary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lot unit visible | partial | partial | no | Unit column in inventory `market-desk.tsx:641-664`; lot row `market-depth.tsx:115-117`; `SaleableLotView.unit` `protocol.ts:651` |
| Unit named in the sale screen header | no | no | no | Wizard title is `Sell grain` `grain-sale-wizard.tsx:57`; unit appears only inside the lot row `grain-sale-wizard.tsx:109-120` |
| Per-unit quote basis | partial | partial | no | `Base price` and `Net quote` per unit `lot-quality.ts:49-77`; price board has no unit `market-desk.tsx:604-638` |
| Separate outlets by product and unit | partial | partial | no | Channel unit resolution `direct-channels.ts:42-48`; channel list is a flat button row `grain-sale-wizard.tsx:132-150` |
| Unit-mismatch refusal with redirect | partial | partial | no | `FLOWER_BUNCH_ONLY` `flower-enterprise.ts:47-84`; enabling tool `sell_direct`; refusal shown only as a generic outcome `outcome-banner.tsx` |
| No double sale of one lot | partial | partial | no | Sold lots leave inventory after settlement; no UI marker for `already sold` |
| Two product cards (Seed / Flowers) | no | no | no | No card; only raw ids in tables `market-desk.tsx:604-664` |
| Best-outlet hint per lot | no | no | no | No field or copy for it in `market-depth.tsx:79-98` |
| Price-basis explainer | no | no | no | No tooltip or note about lb versus bunch |
| Compare outlets for a lot | no | no | no | `buyerComparison` unreachable `market-desk.tsx:700-703`; `market-depth.tsx:252-264` |
| Product names instead of ids | no | no | no | Inventory and price board print `productId` `market-desk.tsx:655,615`; names exist in `context.products` `market-desk.tsx:163-170` but are only used for input prices |
| Empty state | yes | yes | no | `No saleable lots in storage.` `market-depth.tsx:75-76`; `No saleable lots` `grain-sale-wizard.tsx:95-98` |
| Unit glossary (oilseed, bunch, test weight) | no | no | no | Glossary has Test weight `glossary.ts:93-99`, Grade `121-127`, Cull `179-185`; no oilseed or bunch |
| Model's unit, outlet and refusal | no | no | no | `sell_` maps to market `decision-trace.ts:77`; transcript shows tool names only |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- Units are real but quiet. Oilseed quotes are per pound and ornamental quotes per bunch (`markets.ts:305-315`), yet the price board and inventory print raw ids with a unit only in one column (`market-desk.tsx:604-664`).
- The sale flow is grain-branded. `GrainSaleWizard` is used for flower and oilseed lots alike, with `Sell grain` as the title (`grain-sale-wizard.tsx:57`) and no unit in the dialog header.
- The two products have no identity. `sunflower` and `sunflower_flowers` are distinct crop ids (`schemas.ts:68`) with different seed populations (`seed-populations.ts:84,173`), but the UI never presents them as two businesses.
- Outlet mismatch is only a code. The engine refuses a bunch lot on a mass path with `FLOWER_BUNCH_ONLY` and an enabling tool (`flower-enterprise.ts:47-84`), but the refusal is a generic banner with no side-by-side `lot is pounds / buyer takes bunches` card.
- No comparison exists. The buyer net table is never rendered (`market-desk.tsx:700-703`), so a per-pound and a per-bunch quote cannot be put side by side even by accident.
- No best-outlet hint, no unit chip in the lot table beyond the plain column, and no icon language for the two products.
- Storage labels flowers as `cut flowers` (`storage-desk.tsx:147`) but says nothing about sunflower flowers being ornamental bunches.
- The glossary has no `bunch`, `oilseed` or `test weight in plain words` entry specific to the split.

## Proposed UX

- **Two product cards** on the farmstead map: `Sunflower Seed` with `sold by the pound to the oil crusher` and `Sunflower Flowers` with `sold by the bunch to the florist`, each showing inventory, unit and today's quote. The cards share a sunflower icon but differ in a seed or blossom glyph.
- **Unit chip** everywhere a sunflower lot appears: `lb` or `bunches`, always with the word, never the symbol alone. The chip is part of the lot row, the sale header and the journal line.
- **Sale dialog header**: `You are selling 1,200 lb of oilseed sunflower` or `You are selling 80 bunches of sunflower flowers`, with the quote basis under it (`$0.25/lb`).
- **Outlet compare** for the selected lot: only outlets that accept the product and unit, each with unit, quote, net and a `best` marker; non-matching outlets are shown greyed with the reason (`takes bunches, not pounds`) rather than hidden, so the rule is learnable.
- **Unit mismatch card**: `This is an oilseed lot measured in pounds. The florist buys bunches.` with `Sell to the oil crusher` as the primary and `Why the units differ` as a secondary.
- **Price-basis note** beside every quote: `A per-pound price and a per-bunch price cannot be compared - the units differ.` with a link to the glossary.
- **Primary flow**: product card > lot > unit chip > compare matching outlets > sale header with unit > settlement > journal line.
- **Empty state**: `No sunflower lots yet. Plant sunflower and choose a seed or flower cut plan.`

## Data and server needs

- Project display names and product kind for crops into the market view (`context.products` already carries names, `market-desk.tsx:163-170`); stop rendering raw `productId` in inventory and price tables.
- Add a `bestOutlet` or channel-match list to the saleable lot view, derived from the channel's accepted unit and grade (`direct-channels.ts:42-48,63-90`).
- Type the market channels (`get_market_channels`, `quotes.ts:280`) so the compare view has capacity, unit and accepted grades rather than a text tool result.
- Surface `FLOWER_BUNCH_ONLY` with its `enablingTool` and lot unit in the outcome banner; keep the lot unchanged (`flower-enterprise.ts:47-84`).
- Carry the unit into the settlement receipt and the journal line so `1,200 lb at $0.25/lb - $300.00` is the settled record.
- Add glossary entries for oilseed, bunch and test weight, and a hint for the sunflower sale tools (`glossary.ts`, `hints.ts`).

## Accessibility

- Units are always spelled out in text (`pounds`, `bunches`) and announced with the number; symbols are supplementary.
- Keyboard path: product card > lot > compare > sale dialog > confirm, with focus returning to the lot.
- The mismatch uses an icon plus text plus a border pattern, never color alone.
- All quantities and money use tabular figures and thousands separators; the unit column is right-aligned with its number.
- Reduced motion removes the outlet highlight transition; the matching outlet is still marked with text.

## Player mental model and learnability

- **Prerequisites:** the student can read a lot row with a product name and quantity, and knows a buyer takes a specific product.
- **Likely misconception:** a sunflower is a sunflower. Oilseed is sold in pounds to the crusher and ornamentals in bunches to the florist, so the lot row leads with the product and unit chip, not the crop name.
- **First success:** sell one oilseed lot by the pound to the crusher, then one ornamental bunch lot to the florist, and see both settlements.
- **Teaching order:** read the two product cards, check the unit chip, compare matching outlets, sell, then plan next season's split.
- **Safe practice:** the seed path opens first, so the student masters one unit before the ornamental channel unlocks.

## Usability risks

- **Sending a pound lot to the florist** - prevention: the compare view marks non-matching outlets with the reason; recovery: the mismatch card offers `Sell to the oil crusher`.
- **Comparing a per-pound price with a per-bunch price** - prevention: the price-basis note sits beside every quote and each header names its unit; recovery: the receipt repeats the unit.
- **Double-paying a lot through two outlets** - prevention: a sold lot is marked and removed from both channels; recovery: a refused attempt shows the existing settlement.
- **Forgetting which product the field grew** - prevention: the lot row's product name and unit chip; recovery: the field card shows the intended cut plan.

## Emotional experience and pacing

- **Before:** curiosity about how one crop becomes two businesses.
- **During:** careful unit-checking, with a satisfying "aha" at the two outlets.
- **After:** confidence in units; mild annoyance if a wrong outlet is tried.
- **Peak and ending:** the first correct outlet match is the peak; the two product cards updating with inventory and quotes are the ending. Remove the confusion of two prices on one crop.

## Juice and feedback moments

- **Unit chip** (level 1): the lb or bunches chip is always visible on the lot row and sale header; reduced motion: same; sound: none.
- **Outlet match** (level 2): the matching buyer lights up when a lot is selected; reduced motion: instant highlight; sound: none.
- **Unit mismatch** (level 1): the card shows the lot's unit and the buyer's unit side by side; reduced motion: same; sound: none.
- **Settlement** (level 2): the per-unit quote and net count out, ending exactly on the settled value; reduced motion: final net; sound: none.

## Open questions

- Do students learn units better from a mistake or from an always-visible chip?
- Should the game ever allow a negotiated bundle price across both products?
- Is a per-pound quote meaningful without a test-weight refresher at the moment of sale?
- Which product should a new player meet first if the ornamental channel is the more delightful one?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can tell an oilseed lot from an ornamental lot by the unit and product name alone.
- [ ] The sale dialog always names the unit and the price basis.
- [ ] An outlet that cannot accept the lot's unit refuses it with a redirect, and no cash moves.
- [ ] A lot cannot be paid twice through two outlets.
- [ ] Each product card shows inventory, quote and the matching buyer.
- [ ] The settlement appears in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot unchanged.

## Core dependencies (out of scope)

- The oilseed bushel test weight, pound-per-bushel conversion and the per-pound base price are catalog/engine truth.
- Whether an oil-crusher channel and an ornamental sunflower product exist is catalog wiring; the UI shows only real outlets.
- Grade tables per product are engine/catalog truth.
- Lot unit persistence and sale-precision rules are engine rules.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Units are real but quiet. Oilseed quotes are per pound and ornamental quotes per bunch (`markets.ts:305-315`), yet the price board and inventory print raw ids with a unit only in one column (`market-desk.tsx:604-664`).
  - The sale flow is grain-branded. `GrainSaleWizard` is used for flower and oilseed lots alike, with `Sell grain` as the title (`grain-sale-wizard.tsx:57`) and no unit in the dialog header.
  - The two products have no identity. `sunflower` and `sunflower_flowers` are distinct crop ids (`schemas.ts:68`) with different seed populations (`seed-populations.ts:84,173`), but the UI never presents them as two businesses.
  - Outlet mismatch is only a code. The engine refuses a bunch lot on a mass path with `FLOWER_BUNCH_ONLY` and an enabling tool (`flower-enterprise.ts:47-84`), but the refusal is a generic banner with no side-by-side `lot is pounds / buyer takes bunches` card.
  - No comparison exists. The buyer net table is never rendered (`market-desk.tsx:700-703`), so a per-pound and a per-bunch quote cannot be put side by side even by accident.
  - No best-outlet hint, no unit chip in the lot table beyond the plain column, and no icon language for the two products.
  - Storage labels flowers as `cut flowers` (`storage-desk.tsx:147`) but says nothing about sunflower flowers being ornamental bunches.
  - The glossary has no `bunch`, `oilseed` or `test weight in plain words` entry specific to the split.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
