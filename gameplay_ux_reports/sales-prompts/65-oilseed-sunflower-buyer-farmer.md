# Oilseed sunflower vs ornamental bunches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/65-oilseed-sunflower-buyer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - one sunflower crop really does exist twice, as a pounds-denominated oilseed and as ornamental bunches, and the dashboard already prints each lot's unit beside its quantity, warns that quotes in different units cannot be compared, and separates flower storage guidance from grain guidance; but there are no two product cards, the unit is never spelled out, the sale wizard titles an oilseed lot "Sell flowers", the direct-channel field is free text with no unit-matched outlet list, and no mismatch card redirects a pound lot away from the florist.

## What the prompt asks for

- Units taught by doing: pounds for oilseed, bunches for ornamentals, and the sale screen always naming the unit.
- Outlets kept separate: the crusher takes pounds of seed, the florist takes bunches, and neither accepts the other's lot.
- The price basis visible: a per-pound and a per-bunch quote are never shown as if they were the same number.
- No accidental double payment: one lot settles through exactly one matching outlet.
- A clean comparison: the same field grown for seed or for flowers with different economics.
- Guided Farm: two cards, "Sunflower Seed" and "Sunflower Flowers", and a unit helper chip on every sunflower lot.
- Manual: Holdings > Sunflower lot with a unit badge, and Markets with the crusher and florist channels.
- AI cockpit: a sale job view with the lot's unit, the outlet chosen and any unit-mismatch rejection.
- A lot row with product name, unit chip, quantity, grade and a best-outlet hint.
- A sale dialog whose header names the unit ("You are selling 1,200 lb"), with the per-unit quote, quantity and net.
- A unit mismatch card that names both units and offers a redirect button.
- A price basis note explaining why per-pound and per-bunch prices cannot be compared directly.
- A compare view that lists only outlets accepting the lot's product and unit, with the others disabled and the reason shown.
- A quantity field in the lot's own unit, bounded by the lot and defaulted to it.
- Receipts that keep "1,200 lb at $0.25/lb = $300.00", the outlet and the remaining balance.
- Accessibility: unit always spelled out, keyboard path, icon-plus-text mismatch, tabular figures with thousands separators, a glossary for oilseed, bunch and test weight, 360 px layout and an axe-clean lot view and dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two sunflower products with distinct identity | yes | yes | no | `sunflower` and `sunflower_flowers` are separate catalog crop ids (`schemas.ts:50, 59-60`), with `FLOWER_CROP_IDS` limited to the ornamental pair (`:68`); the price board lists both products (`market-desk.tsx:820-905`). |
| Two product cards with inventory and today's quote | partial | partial | no | Market price board shows a quote per product with unit and stock (`market-desk.tsx:820-905`) and the Inventory table shows quantity, unit and value (`:920-950`); there is no per-product card with a matching buyer and no best-outlet hint. |
| Lot row with a unit badge | partial | partial | no | The saleable-lot table prints quantity and unit in the Qty cell (`market-depth.tsx:118-120`) and the storage passport has a Unit row (`lot-quality.ts:424-431`); no chip, and product ids print raw in the lot row (`market-depth.tsx:116-117`). |
| Sale dialog names the unit | partial | partial | no | The wizard subtitle carries the lot unit (`grain-sale-wizard.tsx:118-125`) and the quantity label names it (`:220-230`), but the dialog title comes from `saleFamily`, which tests the crop name for "flower" first, so an oilseed sunflower in pounds reads "Sell flowers" (`grain-sale-wizard.tsx:27-44`). |
| Per-unit quote basis on every price | partial | partial | no | The price board prints `$/unit` (`market-desk.tsx:838-843`) and the sale ladder carries `$ / lot.unit` (`sale-estimate.ts:117-135`); no line names the basis (`$/lb` versus `$/bunch`) beside each quote. |
| Outlet matching by product and unit | no | no | no | `sell_direct` takes a free-text `channel` field (`action-fields.ts:761-765`), while entity options only fill `channelId`/`channel_id` (`entity-options.ts:276-299`); the channel catalog with crop scope and units is engine-only (`quotes.ts:279-380`). |
| Mismatched outlet disabled with the reason | no | no | no | The buyer comparison lists every counterparty regardless of product or unit (`market-depth.tsx:318-386`); no row is disabled for a unit mismatch. |
| Unit mismatch card with a redirect | no | no | no | No mismatch surface exists; a refusal would arrive as a raw code from the sale tool. |
| Double payment prevented | partial | partial | no | A sold lot leaves the saleable list because the slice filters `quantity > 0` (`observe-views.ts:1256-1260`) and inventory is consumed (`storage-logistics.ts` consume path); the UI does not say a lot is already sold or show the existing settlement. |
| Storage-weight caveat | partial | partial | no | Storage loss and holding facts print in the passport (`lot-quality.ts:433-470`), and oilseed lb-bu conversions are engine-side (`crop-quality.ts:2592-2615`); no "weight may have changed in storage" note sits on the lot row. |
| Storage guidance per class | yes | yes | no | Sunflower grain reads as grain and sunflower flowers as flowers (`lot-quality.ts:705-760`), the desk names `grain` versus `cut flowers` (`storage-desk.tsx:231-239`), and flower guidance gives the 2-5 °C band (`lot-quality.ts:923-960`). |
| Compare outlets for a lot | partial | partial | no | Buyer comparison by standing exists (`market-depth.tsx:318-386`), but it is not filtered by the lot's product or unit and does not show channel capacity or premium. |
| Plant for seed or flowers | partial | partial | no | Both crop ids are plantable and the field card shows the stand; there is no "cut plan" intent or a per-product economics comparison at planting. |
| AI cockpit sale job view | no | no | partial | Decision trace groups `sell_` calls with rejections explained (`decision-trace-panel.tsx:120-278`); no unit, outlet or mismatch summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The unit is a symbol, not a word: lots print `lb` and `bunch` (`protocol.ts:1093-1097`; `flower-contract.ts:20-26`), while the prompt asks for "pounds" and "bunches" spelled out; only the product catalog unit string is available (`observation.ts:4646-4652`).
- The two sunflower businesses share one sale wizard title: `saleFamily` matches `/flower/` against the crop id before it looks at the unit (`grain-sale-wizard.tsx:27-44`), so `sunflower` in `lb` is titled "Sell flowers" and `sunflower_flowers` in `bunch` gets the same title.
- There is no outlet list at all: the direct channel is a text field (`action-fields.ts:761-765`) and `get_market_channels` (`quotes.ts:279-380`) is never called by the frontend, so the oil crusher and florist channels with their crop scope, capacity, premium and labour are invisible.
- A mismatched attempt has no recovery: the engine validates units at settlement (`direct-channels.ts:20-55`), but the UI shows no mismatch card and offers no redirect.
- Product names exist in `context.products` and are printed on the price board and inventory table (`market-desk.tsx:578-590, 820-905`), yet the lot row and the sale wizard list product ids in mono type (`market-depth.tsx:116-117`; `grain-sale-wizard.tsx:180-190`).
- The same panel shows a pound quantity and a `lb/bu` test weight (`lot-quality.ts:296-310`), which teaches two different meanings of "lb" in one glance with no sentence distinguishing them.
- The compare view is standing-only: it scales one net quote by buyer multiplier (`lot-quality.ts:342-364`) and does not account for a channel's premium, labour or capacity (`direct-channels.ts:92-145`).
- No glossary entries for `oilseed`, `bunch` is defined (`glossary.ts:867-873`) but no entry pairs it with test weight and pounds; `test weight` exists separately (`:117-123`).
- The AI cockpit cannot flag a cross-channel attempt: it shows a rejected `sell_direct` call without the lot's unit or the channel's expected unit.

## Proposed UX

- **Two product cards** on the Farmstead board, side by side: `Sunflower Seed - sold by the pound` with inventory and today's quote, and `Sunflower Flowers - sold by the bunch` with the same. Each card carries a one-line `best outlet` hint (`Oil crusher`, `Florist`) and a `Sell` button, and both stay small - two rows each, no new desk.
- **Unit chip** on every sunflower lot everywhere: `lb` or `bunches` as a chip with the word, plus the product display name; the chip is the first thing in the row, before the crop name.
- **Sale dialog header**: `You are selling 1,200 lb of sunflower seed` or `You are selling 80 bunches of ornamental sunflowers`, with the product and unit repeated in the money line.
- **Outlet list in the sale form**: a select of channels that accept the lot, each row `Oil crusher - takes pounds - $0.25/lb - capacity 2,400 lb left`; non-matching outlets are disabled with `takes bunches, this lot is in pounds`.
- **Unit mismatch card**: when a mismatch is attempted, the two units side by side with icons, `This is an oilseed lot in pounds. The florist buys bunches`, and one `Sell to the oil crusher` button.
- **Price basis note** beside the quotes: `A per-pound price and a per-bunch price cannot be compared - each names its basis`.
- **Receipt** stays in the dialog: `1,200 lb at $0.25/lb = $300.00`, the outlet, and the remaining lot balance.
- **Glossary links** on `oilseed`, `bunch` and `test weight` from the unit chip and the test-weight gauge.
- **AI cockpit strip**: `lot 1,200 lb - outlet oil crusher - settled $300.00`, with a cross-channel attempt shown as `florist refused: bunches expected`.

## Data and server needs

- Project the channel catalog rows (id, display name, crop scope, sale unit per crop, premium, daily capacity, sold today, labour, certification) into a typed view; `get_market_channels` already computes them (`quotes.ts:279-380`).
- Add a display name to `SaleableLotView` (or project the product catalog name into the lot row) so a lot reads `Sunflower seed` rather than `sunflower` (`protocol.ts:1093-1125`).
- Align the `sell_direct` form key `channel` with the entity options `channelId`/`channel_id` (`action-fields.ts:761-765`; `entity-options.ts:276-299`), or add options under the key the form renders.
- Publish the channel's expected unit beside each outlet row so the mismatch reason is data, not a guess.
- Expose the already-sold marker and the existing settlement from the sale record so a second attempt can show it.
- Keep lot unit persistence, lb-bu conversion and sale precision in the engine; the UI only displays them.

## Accessibility

- The unit is always a word ("pounds", "bunches") beside the symbol, never only `lb` or `b`.
- Keyboard path: Holdings -> sunflower lot -> compare outlets -> sale dialog -> receipt.
- Unit mismatch uses an icon plus text; the disabled outlet row carries the reason in its accessible name.
- Numbers use tabular figures and thousands separators (`1,200 lb`, `$300.00`).
- At 360 px the lot row keeps the unit chip on the first line and the sale dialog stacks quote and net; outlet rows and the quantity stepper keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student can read a lot row with a product name and quantity, and knows a buyer takes a specific product.
- **Likely misconception:** a sunflower is a sunflower. Oilseed is sold in pounds to the crusher and ornamentals in bunches to the florist, so the lot row must lead with the unit chip, not the crop name.
- **First success:** sell one oilseed lot by the pound to the crusher, then one ornamental bunch lot to the florist, and see both settlements.
- **Teaching order:** read the two product cards, check the unit chip, compare matching outlets, sell, then plan next season's split.
- **Safe practice:** the seed path opens first, so the student masters one unit before the ornamental channel unlocks.

## Usability risks

- **Sending a pound lot to the florist** - prevention: the outlet list shows only matching outlets and disables the rest with the reason; recovery: the mismatch card offers `Sell to the oil crusher`.
- **Comparing a per-pound price with a per-bunch price** - prevention: the basis note sits beside every quote and each sale header names its unit; recovery: the mismatch card shows both units side by side.
- **Double-paying a lot through two outlets** - prevention: a sold lot leaves both lists and row actions disable; recovery: a refused attempt shows the existing settlement.
- **Forgetting which product the field grew** - prevention: the lot row's product name and unit chip plus the field card's cut plan; recovery: the field card shows the intended product.
- **Trust risk: pounds read as bushels after storage** - prevention: the lot row keeps the unit chip and a `weight may have changed in storage` note when it applies; recovery: the sale preview re-reads the lot quantity before commitment.

## Emotional experience and pacing

- **Before:** curiosity about how one crop becomes two businesses.
- **During:** careful unit-checking with a satisfying "aha" at the two outlets.
- **After:** confidence in units; mild annoyance if a wrong outlet is tried.
- **Peak and ending:** the first correct outlet match is the peak; the two product cards updating with inventory and quotes are the ending. Remove the confusion of two prices on one crop.

## Juice and feedback moments

- **Unit chip** (level 1): the pound or bunch chip stays on the lot row and the sale header; reduced motion: same; sound: none.
- **Outlet match** (level 2): the matching buyer row lights up when a lot is selected; reduced motion: instant highlight; sound: none.
- **Unit mismatch** (level 1): the mismatch card shows both units side by side; reduced motion: same; sound: none.
- **Settlement** (level 2): the per-unit quote and net count out, ending on the settled value; reduced motion: final net; sound: none.

## Open questions

- Do students learn units better from a mistake or from an always-visible chip?
- Should the game ever allow a negotiated bundle price across both products?
- Is a per-pound quote meaningful without a test-weight refresher at the moment of sale?

## Acceptance criteria

- [ ] A student can tell an oilseed lot from an ornamental lot by the unit and product name alone.
- [ ] The sale dialog always names the unit and the price basis.
- [ ] An outlet that cannot accept the lot's unit refuses it with a redirect, and no cash moves.
- [ ] A lot cannot be paid twice through two outlets.
- [ ] Each product card shows inventory, quote and the matching buyer.
- [ ] The settlement appears in the journal/inbox and can be inspected from the lot.
- [ ] A failed sale leaves the lot unchanged.
- [ ] No raw tool name, JSON or product id appears on the lot row or sale dialog; the product and unit are words.
- [ ] Every quote is unit-labelled ($/lb or $/bunch) and the quantity is bounded by the lot in its own unit.
- [ ] The matching outlet is preselected from the lot's product and unit, and mismatched outlets are disabled with a visible reason.
- [ ] The sale ends in an in-dialog receipt naming the unit, the quote basis and the net, with the remaining lot balance.
- [ ] A 360 px render of the lot view and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The oilseed bushel test weight, pound-per-bushel conversion and the per-pound base price are catalog/engine truth.
- Whether an oil-crusher channel and an ornamental sunflower product exist is catalog wiring; the UI shows only real outlets.
- Grade tables per product are engine/catalog truth.
- Lot unit persistence and sale-precision rules are engine rules.
