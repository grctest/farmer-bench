# Forage, seed and byproduct sales - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/58-forage-seed-byproduct-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk now has a forage planner with cut-window advice, early-cut/rain price multipliers, curing windrows and baled forage lots with moisture, quality, heating and combustion risk, and the hay sale and seed order have guided forms. But the lab RFV test is only reachable as a raw tool, the test result never reaches the dashboard, forage lots show no days held or test history, the sale form is unbounded and offers every product as a "Forage product", the catalog still promises a byproduct leg the engine refuses, seed is never marked "input only", and there is no byproduct buyer panel anywhere.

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
| Forage & Seed card with tonnes, lots, days held, seed | no | no | no | The farmstead board renders only field, herd, building and apiary cards (`farm-board.tsx:536-566`); forage lives in Office > Equipment (`office-dialog.tsx:121-124`, `274`) |
| Hay/windrow detail with quality badge | partial | partial | no | Forage planner with cut window, curing days, quality/moisture gauges (`equipment-desk.tsx:2705-2843`); lots show kg, moisture, Q and value (`equipment-desk.tsx:2853-2878`) |
| Test history and RFV on the lot | no | no | no | `ForageLotView` has no `testedRfv` or days held (`protocol.ts:3642-3654`); the projection whitelists only moisture, quality, kg, value and risk (`observation.ts:4301-4322`) |
| RFV test action with fee and band preview | no | partial | no | `manage_forage` action `test` exists (`registry-work-order-forage.ts:226-235`) but has no catalog entry; lab cost 4,500c (`forage.ts:197`); no fee or band preview anywhere |
| Forage buyer dialog with bounded quantity and net | partial | partial | no | `sell_forage` is a catalog action (`action-catalog.ts:1319-1324`); form is product, quantity, crop, lot (`action-fields.ts:937-942`) with `quantity: { min: 1 }` and no max or unit chip |
| Untested versus tested price legible | no | no | no | The engine applies the RFV factor at settlement (`markets.ts:802-821`, `forage.ts:915-937`) but no surface shows a base/tested quote pair |
| Seed is an input only | partial | partial | no | Seed tab lists products with an Order button and no note (`shop-dialog.tsx:257-275`, `80-108`); the engine refuses seed sales (`diversified-enterprises.ts:302-326`, `market-system.ts:1550-1557`) |
| Byproduct rows with buyer availability | no | no | no | No byproduct panel; the only byproduct gate covers seed and digestate (`diversified-enterprises.ts:302-326`); `sell_bulk_lot` exists (`manure.ts:927`) but no catalog entry |
| Storage decay warning | partial | partial | no | Storage passport publishes storability, loss and flags per lot (`lot-quality.ts:378-551`, `storage-desk.tsx:167-213`); the forage lot row has no days-held warning |
| Empty state | partial | no | no | "No baled forage on hand." (`equipment-desk.tsx:2849-2850`); no teaching empty state for seed or byproducts |
| Settlement receipt | partial | partial | no | Shared receipt with base/adjustment/premium/memo/fee/net sections and cash before -> after (`game-ui.tsx:489-579`); generic "Do another" (`action-dialog.tsx:1127-1131`) |
| Tutorial objectives bale/test/sell | no | no | no | Objectives are plant, tend, harvest, sell, chore, bees, scout, release, pond, day 7 (`tutorial.ts:106-169`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The RFV test is unreachable from any guided surface: `manage_forage` is not in `action-catalog.ts`, so the test exists only through the tool index as a schema-derived form. The lab fee is never shown before the call.
- The tested score is computed and published by the tool but dropped on the way to the dashboard: status returns `testedRfv` per lot (`registry-work-order-forage.ts:292-301`), Night revalues the lot and its inventory value (`forage.ts:915-937`), yet `ForageLotView` (`protocol.ts:3642-3654`) and `FORAGE_LOT_KEYS` (`observation.ts:4301-4322`) omit it.
- There is no untested-versus-tested quote pair, so the player pays 4,500c for a test without seeing what it might buy. `pendingTests` is computed (`registry-work-order-forage.ts:319-321`) but no card shows a pending lab result or its due day.
- No test-result inbox line: forage notices exist for baling blocks and combustion (`forage.ts:1245-1267`, `875-887`) but the resolved RFV is written silently (`forage.ts:907-914`), so the player has to revisit the lot to discover it.
- The sale form's product picker offers every product as a "Forage product" (`entity-options.ts:193-195`) while the engine rejects anything but hay or silage (`markets.ts:709-715`); the lot picker is the full inventory list with ids in the label (`entity-options.ts:352-372`); the quantity has no maximum and no unit chip (`action-fields.ts:937-942`).
- The catalog promises "Sell hay, silage or byproduct" (`action-catalog.ts:1319-1324`) while the engine's own description says hay or silage and refuses the rest (`markets.ts:700-715`): a copy-versus-engine trust defect.
- No byproduct buyer rows, no "buyer available today" state and no quote, so a byproduct lot has no home and no explanation. Seed and digestate are the only gated coproducts (`diversified-enterprises.ts:302-326`).
- Seed is not marked as an input anywhere in the shop: `grep` for "Input only" in `src/_astro/src` finds nothing. The refusal reason appears only if the player reaches a sale path that runs `byproductSaleGate` (`market-channels.ts:476-489`).
- The hay lot row does not show days held or a decay warning; the storage passport that does (`storage-desk.tsx:167-213`) is a different desk (`storage-desk.tsx:230` maps `forage` to "forage / hay"), so the player must carry the lot id across.
- No hay price chart, no test history and no plan-queue chip for "sell after the price bump"; the generic `Add to plan` exists (`action-dialog.tsx:840-861`) but nothing pre-fills a forage sale.
- Disposal-cost history is capped: only the newest 12 ledger postings reach the client (`observation.ts:1748`, `1763`), so an older test or disposal posting disappears from any forage view that reads postings.
- The tutorial never teaches baling, testing or forage sale (`tutorial.ts:106-169`), and suggestions have no forage branch (`buildSuggestions`, `suggestions.ts:103`).

## Proposed UX

- **Forage & Seed card** in the Home tray beside the weather card: hay tonnes, lots held, average days held with an amber word past 40 days, untested-lots badge, seed on hand and a one-line tip ("Tested hay sells for what it is worth"). The card expands to the hay lot list.
- **Hay lot row**: crop, cut date, tonnes with unit, moisture with its safe band, quality badge - "Untested" or "RFV 142 · Prime" - and a muted "storage 40 d" chip that turns amber with "losing quality". Link the row to the storage passport instead of duplicating it.
- **Test flow**: `Test quality` opens a Review with the lab fee, the likely band range and the quote before and after (both labelled), then a result card with the score as a big number, the band word, one sentence and the price effect versus the base quote. A delayed result appears as "Lab result due day 218" on the lot, not a spinner, and lands in the Inbox when it resolves.
- **Forage buyer dialog**: buyer name and standing, per-ton quote, quantity bounded by the lot with a `max` shortcut and a `t` unit chip, and a settlement preview (gross, fees, net). Confirm ends in the receipt: seal, tonnes, quote, net, cash and inventory deltas, `Sell another lot`.
- **Seed rows**: a persistent "Input only - seed is not sold back" note under the seed list; if the player reaches a sale path with seed, the block card says "Seed is an input. There is no buyer for it - plant it instead" with `Plant seed`.
- **Byproduct rows** in the Holdings/storage list: product, quantity, "Buyer available" or "No buyer today", per-unit quote, and `Check other buyers`.
- **Storage decay warning** at 40 days with a link that opens the sale dialog carrying the current quote.
- **Empty states**: "No hay stored yet. Cut and bale forage first - the forage buyer pays more for tested hay."
- Primary flow: card -> lot -> test -> quote refresh -> sell -> receipt -> next lot.

## Data and server needs

- Add `testedRfv`, `testedDay`, `storageId` and the storage-loss share to `ForageLotView` (`protocol.ts:3642-3654`) and to `FORAGE_LOT_KEYS` (`observation.ts:4301-4322`) from the record the tool already reads (`registry-work-order-forage.ts:292-301`) and Night already revalues (`forage.ts:915-937`).
- Publish pending forage tests with their due day and lot (`pendingTests` is only a count, `registry-work-order-forage.ts:319-321`) and write an Inbox notice when a test resolves (`forage.ts:907-914` currently writes none).
- Add catalog definitions with curated fields for `manage_forage` (test action, lot picker from named lots, fee shown) and tighten `sell_forage`: product options limited to hay and silage, lot picker, quantity bounded by the lot, unit chip (`action-catalog.ts:1319-1324`, `action-fields.ts:937-942`).
- Reconcile the byproduct promise: either publish a byproduct buyer slice or drop "byproduct" from the catalog copy (`action-catalog.ts:1322`, `markets.ts:700-715`).
- Project the base quote, the RFV-adjusted quote and the spoilage share from the sale path (`markets.ts:802-821`) for the pre-sale preview.
- Expose `sell_bulk_lot` (`manure.ts:927`) if manure or other byproducts are meant to be sellable, and state buyer availability per product.
- Add bale/test/sell objectives to `tutorial.ts` and a forage branch to `suggestions.ts`.

## Accessibility

- Quality bands are always a word plus an icon ("Prime" with a leaf), never colour alone; the bench already pairs the moisture gauge with its target (`equipment-desk.tsx:2783-2792`).
- Numbers carry units and tabular figures: "142 RFV", "8.4 t", "$118/t"; the lot row already uses `tabular-nums` (`equipment-desk.tsx:2860-2864`).
- Any price chart has a text summary and a data-table alternative.
- Reduced motion disables the settlement-ticket animation; the final numbers stay.
- At 360 px the buyer dialog's quantity row, preview and history stack in one column; the stepper and `max` keep 44 px targets.
- Escape closes the test or sale dialog with a discard guard when a quantity was typed and focus returns to the lot row (`action-dialog.tsx:262-271`, `446-463`).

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
- **Paying for a test you cannot see the result of** - prevention: the pending card says "Lab result due day N"; recovery: the lot badge flips to the RFV band and an Inbox line arrives.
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
- [ ] Results are visible in the journal/inbox and inspectable from the lot screen, including the RFV result when it resolves.
- [ ] Stored hay shows age and a decay warning before value is lost.
- [ ] A failed test, sale or seed order leaves the farm unchanged and names the next valid action.
- [ ] No lot id or product id appears on the card or dialog; lots and products come from named lists.
- [ ] The sale quantity is bounded by the lot and unit-labelled, and the quote and net are shown before Confirm.
- [ ] An untested lot is labelled "base quote" and a row with no buyer says so instead of zero.
- [ ] Test and sale end in in-dialog receipts that reconcile cash and inventory, with a way to do another.
- [ ] The flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- The quality-score-to-price curve, test cost and spoilage rates are engine calibration (`forage.ts:197`, `915-937`, `markets.ts:802-821`); the UI only needs a stable score, band and quote.
- Seed being purchase-only is a core input-market rule; the UX reflects it but does not change it (`diversified-enterprises.ts:302-326`).
- Which byproducts have buyers and their prices are catalog and engine truth; the UI renders whatever is published.
- Forage storage capacity and the storage-condition model come from the storage systems; the UI shows the effect.
