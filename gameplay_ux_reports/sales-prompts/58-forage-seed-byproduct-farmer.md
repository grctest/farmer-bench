# Forage, seed and byproduct sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/58-forage-seed-byproduct-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - curing windrows, baled forage lots, bale/sell actions, storage passports and a seed shop exist, but there is no hay-test entry in the guided catalog, no hay lot detail with test history, no byproduct buyer panel, no "input only" seed note, and the forage sale form is unbounded and unfiltered.

## What the prompt asks for

- A "Forage & Seed" card: hay tonnes, lots held, average days in storage, seed on hand and one teaching tip.
- A Hay Lot detail: crop, cut date, tonnes, moisture, storage condition, quality badge (Untested or a score with a band) and test history.
- An RFV test action with the fee, the likely band and the quote before and after, then a result screen with the score, band word, one sentence and the price effect.
- A forage buyer dialog: buyer name and standing, per-ton quote, a bounded quantity with a max shortcut, and a gross/fees/net settlement preview.
- A seed shop card that is visibly an input: "Input only - seed is not sold back", with any sale attempt explaining and offering `Plant seed`.
- Byproduct rows: buyer available or no buyer today, with the per-unit quote - never a silent zero.
- Storage decay made legible: days held and a warning before value is lost.
- Warnings for a committed lot, no byproduct buyer and long-held hay.
- An in-dialog receipt for test and sale that reconciles cash and inventory, with "Sell another lot".
- Tutorial objectives "Bale your first hay" -> "Test a lot" -> "Sell your first hay load".
- Manual More Tools > Markets for hay and byproduct, Shop for seed, Holdings for lots.
- Keyboard-complete, axe-clean, 360 px no-overflow, bands never colour-only, tabular units ("142 RFV", "8.4 tons", "$118 per ton").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Forage & Seed card with tonnes, lots, days held, seed | partial | partial | no | Forage sections live in the Equipment desk (`equipment-desk.tsx:2540-2600`, `2676-2740`); storage lots and seed products are elsewhere (`storage-desk.tsx:550-700`, `shop-dialog.tsx:78-80`) |
| Hay Lot detail with quality badge and test history | partial | partial | no | The forage-lot row shows kg, moisture, quality and value (`equipment-desk.tsx:2680-2740`); no test history and no RFV field on the view (`protocol.ts:3166-3179`) |
| RFV test action with fee and band preview | no | partial | no | `manage_forage` action `test` exists (`registry-work-order-forage.ts:226-230`) but has no catalog entry; no fee or band preview |
| Forage buyer dialog with bounded quantity and net | no | partial | no | `sell-forage` requires product and quantity, optional lot and crop (`action-fields.ts:421-424`, `901-906`); product options are all products (`entity-options.ts:168`, `193`); quantity has `min 1` and no max or unit |
| Untested versus tested price legible | no | no | no | The engine applies the RFV factor (`markets.ts:791-810`) but the UI shows no base/tested quote pair |
| Seed is an input only | partial | partial | no | The shop lists seed products with an Order button and no input-only note (`shop-dialog.tsx:538-580`); the engine refuses seed sales with a reason and `order_input` (`diversified-enterprises.ts:304-313`, `market-system.ts:1568-1575`) |
| Byproduct rows with buyer availability | no | no | no | No byproduct panel; `sell_forage` says "byproduct" but the engine accepts only hay or silage (`markets.ts:700-706`) |
| Storage decay warning | partial | partial | no | Storage passport shows storability, loss and flags (`lot-quality.ts:380-540`, `882-917`); the forage lot row has no days-held warning |
| Empty state | partial | no | no | "No baled forage on hand" (`equipment-desk.tsx:2681-2683`); no teaching empty state for seed or byproducts |
| Settlement receipt | partial | partial | no | Generic receipt with up to four cents lines (`action-dialog.tsx:929-959`) |
| Tutorial objectives bale/test/sell | no | no | no | Objectives are plant, tend, harvest, sell, chore, bees, scout, release, pond, day 7 (`tutorial.ts:97-167`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The RFV test is unreachable from any guided surface: `manage_forage` is not in `action-catalog.ts`, so the test exists only as a specialist tool with schema-derived inputs, and its delayed result has no pending card.
- The tested score is not published: `ForageLotView` carries moisture, quality, quantity and value (`protocol.ts:3166-3179`) but not `testedRfv`, even though the engine stores it and revalues the lot (`forage.ts:914-943`).
- There is no untested-versus-tested quote pair, so the player pays for a test without seeing what it might buy.
- The sale form's product picker offers every product as a "Forage product" (`entity-options.ts:168`, `193`) while the engine rejects anything but hay or silage (`markets.ts:700-706`); the lot field lists all inventory lots; the quantity has no maximum and no unit chip.
- The catalog promises "Sell hay, silage or byproduct" (`action-catalog.ts:1315-1319`) but the engine has no byproduct leg in `sell_forage`: that is a copy-versus-engine trust defect.
- No byproduct buyer rows, no "buyer available today" state and no quote, so a byproduct lot has no home and no explanation.
- Seed is not marked as an input anywhere in the shop; the refusal reason only appears if the player tries to sell a seed lot through a path that runs `byproductSaleGate`.
- The hay lot row does not show days held or a decay warning; the storage passport only appears after selecting the lot in the Storage desk.
- No hay price chart, no test history, and no plan-queue chip to sell after a price bump.
- The tutorial objectives never teach baling, testing or forage sale.

## Proposed UX

- **Forage & Seed card** in the Home tray beside the weather card: hay tonnes, lots held, average days held with an amber word past 40 days, untested lots badge, seed on hand and a one-line tip ("Tested hay sells for what it is worth"). The card expands to a short list of hay lots.
- **Hay lot row**: crop, cut date, tonnes with unit, moisture with its safe band, quality badge - "Untested" or "RFV 142 · Prime" - and a muted "storage 40 d" chip that turns amber with "losing quality".
- **Test flow**: `Test quality` opens a Review with the lab fee, the likely band range, and the quote before and after (both labeled), then the result card shows the score as a big number, the band word, one sentence and the price effect versus the base quote. A delayed result appears as "Lab result due day 218" on the lot, not a spinner.
- **Forage buyer dialog**: buyer name and standing, per-ton quote, quantity bounded by the lot with a `max` shortcut and a `t` unit chip, and a settlement preview (gross, fees, net). Confirm ends in the receipt: seal, tonnes, quote, net, cash and inventory deltas, `Sell another lot`.
- **Seed rows**: a persistent "Input only - seed is not sold back" note under the seed list; if the player reaches a sale path with seed, the block card says "Seed is an input. There is no buyer for it - plant it instead" with `Plant seed`.
- **Byproduct rows** in the Holdings/storage list: product, quantity, "Buyer available" or "No buyer today", per-unit quote, and `Check other buyers`.
- **Storage decay warning** at 40 days with a link that opens the sale dialog carrying the current quote.
- **Empty states**: "No hay stored yet. Cut and bale forage first - the forage buyer pays more for tested hay."
- Primary flow: card -> lot -> test -> quote refresh -> sell -> receipt -> next lot.

## Data and server needs

- Add `testedRfv`, `testedDay` and the storage-loss share to `ForageLotView` (`protocol.ts:3166-3179`) from the inventory lot the engine already revalues (`forage.ts:923-943`).
- Publish pending forage tests and their due day (the status readout already reports `pendingTests`, `registry-work-order-forage.ts:319-321`).
- Add catalog definitions with curated fields for `manage_forage` (test action, lot picker from named lots, fee shown) and tighten `sell_forage`: product options limited to hay and silage, lot picker, quantity bounded by the lot, unit chip.
- Publish a byproduct buyer availability and quote slice, or state the absence explicitly, so a byproduct row never shows a silent zero.
- Project the base quote, the RFV-adjusted quote and the spoilage share from the sale path (`markets.ts:791-810`) for the pre-sale preview.
- Add bale/test/sell objectives to `tutorial.ts`.

## Accessibility

- Quality bands are always a word plus an icon ("Prime" with a leaf), never colour alone.
- Numbers carry units and tabular figures: "142 RFV", "8.4 t", "$118/t".
- Any price chart has a text summary and a data-table alternative.
- Reduced motion disables the settlement-ticket animation; the final numbers stay.
- At 360 px the buyer dialog's quantity row, preview and history stack in one column; the stepper and `max` keep 44 px targets.
- Escape closes the test or sale dialog with a discard guard when a quantity was typed, and focus returns to the lot row.

## Player mental model and learnability

- **Prerequisites:** the student knows hay is cut and baled from a field and that a market quote is per ton.
- **Likely misconception:** seed can be sold like a crop. Every seed row must say "Input only" and any attempt must explain and offer `Plant seed`.
- **First success:** bale the first hay, pay for a test and watch the buyer quote rise from base to tested.
- **Teaching order:** bale, test, sell, then read byproduct rows and the storage-decay warning.
- **Safe practice:** the first cut is small and sold within the safe storage window, so no value decays while the student learns the loop.

## Usability risks

- **Selling untested hay without realizing it** - prevention: the Untested badge sits on the lot and the quote is labelled "base quote - untested"; recovery: the test preview shows the band and price effect before the fee.
- **Looking for a seed buyer** - prevention: seed rows are styled as inputs, never as sale lots; recovery: the block explains and offers `Plant seed`.
- **Holding hay until it loses value** - prevention: the days-held chip warns at 40 days; recovery: the warning opens the sale dialog with the current quote.
- **A missing buyer quote read as $0.00 (trust risk)** - prevention: no-buyer rows say "no quote today"; recovery: `Check other buyers` or hold with a storage warning.
- **A disabled lot with no visible reason** - prevention: a committed lot says "already committed to a sale" under its row; recovery: the row links to the pending sale or offers `Choose another lot`.

## Emotional experience and pacing

- **Before:** routine curiosity as the hay comes in.
- **During:** focused decision-making - bale, test, sell or store - while the quote moves as quality is revealed.
- **After:** vindication when a tested lot earns more; mild regret when storage decay eats the price.
- **Peak and ending:** the RFV score appearing with its band and higher quote is the peak; the settlement ticket and the emptied lot are the ending. Remove confusion about what is sellable.

## Juice and feedback moments

- **RFV test result** (level 3): the score counts up and the band stamps beside the new quote; reduced motion: final score and band; sound: lab stamp, opt-in.
- **Quote refresh** (level 1): the per-ton number ticks from base to tested in the buyer dialog; reduced motion: final number; sound: none.
- **Settlement ticket** (level 2): tonnes and net count out as the lot debits; reduced motion: final net; sound: none.
- **Storage decay warning** (level 1): the days-held chip turns amber with "losing quality"; reduced motion: static warning; sound: none.

## Open questions

- Is RFV the right quality language for students, or does a plain Prime/Good/Fair band suffice?
- How quickly should storage decay bite so the lesson lands without feeling punitive?
- Do byproduct buyers rotate often enough to be worth checking daily?

## Acceptance criteria

- [ ] A student can bale, test and sell hay without reading JSON or a tool name.
- [ ] The tested-versus-untested price difference is shown before the fee is paid.
- [ ] Seed appears only as a purchase, and any sale attempt explains why and offers planting.
- [ ] Each byproduct row states whether a buyer exists and at what price.
- [ ] Hay and byproduct sales show a preview and a confirmation and settle exactly once.
- [ ] Results are visible in the journal/inbox and inspectable from the lot screen.
- [ ] Stored hay shows age and a decay warning before value is lost.
- [ ] A failed test, sale or seed order leaves the farm unchanged and names the next valid action.
- [ ] No lot id or product id appears on the card or dialog; lots and products come from named lists.
- [ ] The sale quantity is bounded by the lot and unit-labelled, and the quote and net are shown before Confirm.
- [ ] An untested lot is labelled "base quote" and a row with no buyer says so instead of zero.
- [ ] Test and sale end in in-dialog receipts that reconcile cash and inventory, with a way to do another.
- [ ] The flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The quality-score-to-price curve, test cost and spoilage rates are engine calibration (`forage.ts:914-943`, `markets.ts:791-810`); the UI only needs a stable score, band and quote.
- Seed being purchase-only is a core input-market rule; the UX reflects it but does not change it (`diversified-enterprises.ts:304-313`).
- Which byproducts have buyers and their prices are catalog and engine truth; the UI renders whatever is published.
- Forage storage capacity and the storage-condition model come from the storage systems; the UI shows the effect.
