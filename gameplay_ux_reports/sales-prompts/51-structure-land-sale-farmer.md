# Structure and land sale - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/51-structure-land-sale-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine has an honest land-sale quote (value, basis, gain, closing costs, mortgage payoff, net) with a real growing-crop block, and the Land desk lists parcels with tenure, rent, owner and expiry; but there is no holdings surface for land and structures together, no guided structure-sale entry even though `sell_structure` exists in the core, the block reason never reaches the player, and the generic settlement preview misreads basis and capital gain as cash credits.

## What the prompt asks for

- Land as a real asset: buy and sell with gain, closing costs and cash.
- A land sale under a growing crop is blocked explicitly, with the reason and at least one way out (harvest, abandon, wait).
- Structures are treated honestly: a real sale path where one exists, otherwise a clear held-asset state that contributes to net worth - never a dead button.
- The net-worth effect of a land sale: the parcel leaves the land bucket and cash arrives.
- Teaching the difference between a depreciating machine and appreciating or stable land.
- A Holdings card with land and structures, a parcel card with a sale action, a blocked-sale card, and a net-worth card in Guided Farm.
- A sale sheet with estimated value, capital gain, closing costs, net, and a comparison with keeping the parcel's expected annual income.
- A settlement ticket (parcel id, gross, costs, net, buyer) that reconciles to the preview.
- An empty state when the farm owns no land beyond the home farm.
- Manual: Holdings > Land, parcel detail, and Finance > Net worth. AI cockpit: a holdings view of the model's sale attempt, block reason and proceeds.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel list with acres, tenure, rent, owner, expiry | yes | partial | no | Parcels table `land-desk.tsx:366-442`; rows `land-plan.ts:140-164` |
| Parcel detail with crop, structures and value | partial | partial | no | Record fields and hints only `land-desk.tsx:309-363`; no field/crop join into the parcel card |
| Sale sheet: value, gain, closing costs, net | partial | partial | no | Generic preview `action-dialog.tsx:264-357`; grouped preview `preview-ticket.tsx:140-201`; quote fields `leases.ts:1296-1325` |
| Growing-crop block with reason and way out | partial | partial | no | Engine `leases.ts:1108-1141`; banner shows code + enabling tool only `outcome-banner.tsx:179-231` |
| Confirm the sale and print a settlement ticket | partial | partial | no | Journal details expander `journal-panel.tsx:199-227`; no persisted ticket surface |
| Structure sale path | partial | yes | no | `sell_structure` `structures.ts:176-260`; only a generic specialist action `action-catalog.ts:1262-1277`, not a guided definition |
| Structure held/unsellable state | no | partial | no | Storage structures show capacity/condition only `storage-desk.tsx:320-360` |
| Net-worth effect of a sale | partial | partial | no | NAV buckets `finance-desk.tsx:773-800`; Manual shows only the current NAV badge `PlayScreen.tsx:461-465` |
| Asset-sale quotes (parcel, structure, machine) | partial | partial | no | Slice `observe-views.ts:1412-1455`; rendered as collapsed facts `market-depth.tsx:594-611`; `market-desk.tsx:729` |
| Warning that a parcel holds a needed structure | no | no | no | No grain-bin-on-parcel check in `leases.ts:1062-1330` or the parcel card |
| Machine-versus-land teaching | no | no | no | Glossary has Fee simple and NAV `glossary.ts:223-231,353-359`; no capital-gain or appreciation term |
| Model's sale attempt, block and proceeds | no | no | no | Transcript lists tool names only `protocol.ts:270-277`; `sell_` maps to market in `decision-trace.ts:20-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- There is no Holdings surface for land. The Manual holdings card only covers machines, workers, housing and products (`holdings-card.tsx:39`); parcels live in the office Land desk and structures in Equipment/Storage, so the prompt's "Holdings > Land" journey has no single home.
- The structure sale exists in the core but has no designed entry: `sell_structure` (`structures.ts:176-260`) is not one of the frontend action definitions (`action-catalog.ts:48-947`); it appears only as a generic specialist action (`action-catalog.ts:1262-1277`), so the player meets `Sell Structure` in the tool index with a raw schema form, no resale quote, no condition context and no held-asset state.
- The block reason is computed but not shown. `sell_land` returns `reason: 'a growing crop stand occupies the parcel'`, `standStage`, and both `terminate_crop` and `harvest_field` options (`leases.ts:1119-1140`); the banner renders only `explainCode(PRECONDITION_FAILED)` and one enabling tool (`outcome-banner.tsx:179-231`), and `PRECONDITION_FAILED` has no plain sentence in `language.ts:3-30`.
- The generic ticket check will cry wolf on an honest sale. `sell_land` reports `costBasisCents`, `capitalGainCents`, `mortgagePayoffCents` and `cashProceedsCents` beside `netCashCents` (`leases.ts:1296-1325`); `ticketCheck` signs every non-net cents key as a cash component (`settlement-preview.ts:221-310`), so basis, gain and payoff count as credits and the dialog warns "Ticket lines do not add up" (`action-dialog.tsx:304-339`).
- The parcel row does not show what is growing on it. The table carries tenure, rent, owner and expiry only (`land-plan.ts:140-164`), while `cropStand` lives on fields keyed by `parcelId` (`leases.ts:1108-1116`); the Land desk never joins them (`land-desk.tsx:366-442`).
- Sale proceeds are not shown against net worth. The NAV breakdown is a static bucket ledger (`finance-desk.tsx:773-800`), and the engine's asset-sale slice with parcel quote, basis and net cash (`observe-views.ts:1412-1439`) is flattened to "N rows" by the generic slice renderer (`market-depth.tsx:594-611`).
- Structures have no sale status: the storage desk shows capacity, free space and condition (`storage-desk.tsx:320-360`), while the observation points structures at `get_structure_status`, not a sale (`observe-views.ts:1428-1437`).
- The hint is wrong for land. The `sell` fallback hint ("Pick the product and quantity. The preview shows the haircut and net settlement.") matches `sell_land` by prefix (`hints.ts:25,34-49`).
- No glossary entries explain capital gain, closing costs, appreciation or a parcel; only Fee simple, Easement and NAV exist (`glossary.ts:223-231,353-371`).

## Proposed UX

- **Holdings card** in Guided Farm (and a Manual twin): a two-tab card, `Land (n)` and `Structures (n)`, each row carrying an icon, id, acres or condition, a value chip, and a state chip (`growing corn`, `leased`, `held asset`, `saleable`). It replaces the prompt's separate "Holdings" and "Net worth" cards as one place with a NAV strip at the bottom.
- **Parcel sheet** (right rail, opened from a row): header with parcel id, tenure badge and acres; a map tile with a list alternative; soil class; a crop strip joined from fields (`42 ac corn · harvest day 240`); structures on the parcel as chips; engine value, book basis and annual rent; and one primary verb, `Sell parcel`, disabled with a visible reason - not only a tooltip - when blocked.
- **Sale sheet** (Review step of the sell dialog): a receipt-style stack led by **Net to cash**, then gross value, basis, capital gain as a clearly memo line (`taxable at settlement`), closing costs, mortgage payoff and net cash; a quiet comparison line, `Keeping it: ~$X rent/year`, labeled as an estimate; and a `What you lose` line naming the parcel's income and any structures on it.
- **Growing-crop block card**: a full-width warning above the sale sheet - `This parcel has 42 ac of corn growing (harvest day 240). Land cannot be sold until it is harvested or the crop is terminated.` - with three verbs: `Harvest` (opens the harvest action prefilled), `Abandon the crop` (danger, requires a typed or held confirm, shows the yield loss), and `Wait` (closes and keeps the block card pinned on the parcel until it clears).
- **Structure card**: when sale is possible, show `Resale $X · condition Y% · commission 3% + transport` and a `Sell structure` verb; when a lien or occupancy blocks it, show the same reason pattern as land with the enabling tool as a button; when no path exists, `Held asset - contributes $X to net worth` with a `What is this worth?` expander, and no button at all.
- **Settlement ticket** after commit: parcel id, acres, buyer (if any), gross, costs, payoff, net, and a `posted to cash` stamp with the cash delta; a footer link `Open parcel record` that becomes a tombstone row in Holdings (`Sold · day 180 · net $N`) so the loss is legible.
- **NAV strip**: before → after with the land bucket falling and cash rising, both as settled numbers, plus the capital-gain line posted to other income; a one-sentence explanation, `You traded $X of land equity for $Y of cash`.
- **Primary flow**: Office > Land > parcel row > parcel sheet > Sell > Review sale sheet > resolve block if any > Confirm > settlement ticket > NAV strip > Holdings tombstone.
- **Teaching card** on the first sale: a three-row comparison, `Land: holds value, slow to sell, carries rent`, `Machine: wears out, quick to sell`, `Structure: tied to the farm, may not sell` - with the glossary chips inline.

## Data and server needs

- Type and render the existing `sales.assetSales` slice (`observe-views.ts:1412-1455`): parcels already carry `quoteCents`, `basisCents`, `netCashCents` and `enablingTool: 'sell_land'`; structures carry `resaleValueCents`, `condition` and `enablingTool: 'get_structure_status'`. `protocol.ts:813-815` types these as `unknown`, which is why the UI can only dump them.
- Project per-parcel crop occupancy (`fieldId`, crop, acres, stage, harvest day) into the parcel record or a new `land` desk view, so the parcel card and the disabled sale button can explain the block before a click.
- Give `sell_land` a structured `ticket` object with typed lines and mark `capitalGainCents` as memo, not cash; or teach `ticketCheck` to ignore basis/gain/payoff keys (`settlement-preview.ts:286-310`).
- Surface `standStage`, `harvestDay` and both `enablingTool` and `alternativeEnablingTool` in the block outcome, and add `PRECONDITION_FAILED` / `CROP_STAND_BLOCKS_SALE` sentences to `language.ts`.
- Add `sell_structure` (and `get_structure_status`) to the guided action definitions with a resale-quote preview, or intentionally mark structures as held-only and remove the core sale from player reach.
- Add `navCents` before/after (or reuse the carryover delta at `finance-desk.tsx:267-273`) to the turn result so the NAV strip is a real delta, not a re-read.
- Add a `capitalGainCents`, `closingCostsCents` and `parcel` glossary set and a `land` hint for the sale action (`hints.ts:3-32`).

## Accessibility

- Keyboard path: Office > Land tab > parcel row > Sell > Review > resolve block > Confirm; focus lands on the sale sheet's net line and returns to the parcel row on cancel.
- The block is prose with the harvest date - never a greyed button alone - and the same sentence appears in the outcome banner and the journal.
- Parcel and ticket tables use real table semantics with captions, right-aligned tabular figures, acreage and currency units on every number.
- The map tile is decorative; the crop, soil and structure facts are repeated in a list for screen readers.
- Capital gain is visually distinct (memo style, italic label) from cash lines so color is not the only signal.
- Reduced motion removes the parcel fly-out and the cash count-up ends on the settled value; a `Skip` reveals it immediately.
- Mode stays legible: `Guided Farm` on the card, `Manual · Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel is land with acreage, that a crop can be growing on it, that a structure is a building tied to the farm, and can read a NAV bucket.
- **Likely misconception:** land sells like a machine - click, confirm, cash. Land carries a growing-crop block, closing costs, mortgage payoff and capital gain, so the parcel sheet must state the block and the net before the button.
- **First success:** open a small unencumbered parcel, read a sale sheet whose lines sum to net, sell it, and watch the land bucket fall while cash rises.
- **Teaching order:** read holdings > read the parcel sheet > hit the block once and resolve it by harvesting > sell and read the ticket > compare NAV before and after > meet a held structure.
- **Safe practice:** the first parcel is small and crop-free, the sale sheet is a dry-run preview, and `Add to plan` lets the student stage the sale and inspect it before committing.

## Usability risks

- **Discovering the growing-crop block only after clicking Sell** - prevention: the parcel row and sheet show `42 ac corn · harvest day 240` and the disabled button carries the reason; recovery: the block card offers Harvest, Abandon and Wait.
- **Reading gross value as the cheque** - prevention: the sale sheet leads with net after costs and payoff, with gross below; recovery: the settlement ticket reconciles gross, costs, payoff and net against the preview.
- **Expecting structures to sell like land** - prevention: the structure card states `Held asset` with no button when no path exists, and a real `Sell structure` sheet when it does; recovery: a `What is this worth?` expander explains its net-worth role.
- **Missing that a parcel holds a needed structure** - prevention: a named warning (`This parcel contains grain bin B-3`) before confirmation; recovery: cancel keeps the parcel and the bin.

## Emotional experience and pacing

- **Before:** attachment to the land and a little greed at the estimated value.
- **During:** the tension of the block - harvest now, abandon, or wait - then the closing-cost arithmetic.
- **After:** the clean sense of a trade well made, tempered by losing the parcel's future income.
- **Peak and ending:** resolving the block is the peak; the settlement ticket and the changed NAV bucket are the ending. Remove the feeling of a hidden fee or a mystery block.

## Juice and feedback moments

- **Sale sheet preview** (level 1): the net line settles as the parcel is selected and closing costs itemize; reduced motion: same; sound: none.
- **Blocked sale card** (level 1): the acreage and harvest day appear once beside the three options; reduced motion: static text with the date; sound: none.
- **Settlement** (level 2): the parcel row greys to a tombstone while cash counts to the settled net; reduced motion: final cash and tombstone appear together; sound: paper tear, opt-in.
- **Structure held note** (level 0): the value sits quietly in the net-worth line with no animation; reduced motion: same; sound: none.

## Open questions

- Should the first sale be a whole parcel or a fraction, so the student feels the cost of losing income?
- Is "abandon the crop" clear enough, or does it need a yield-loss preview before it is offered?
- Do players understand capital gain at all, or is a one-line tax note the most the game should show?

## Acceptance criteria

- [ ] A student can open a parcel and see its value, gain, costs and net before selling.
- [ ] A parcel under a growing crop is blocked with the reason, the harvest date and at least one way forward.
- [ ] Selling posts cash, removes the parcel and updates net worth in one visible step.
- [ ] No button is offered for an action that cannot happen; unsellable structures say so.
- [ ] The settlement ticket reconciles to the preview, and capital gain is never counted as cash.
- [ ] The capital gain and closing costs are visible line items with units.
- [ ] A blocked sale leaves the farm unchanged and keeps the block card visible.
- [ ] The parcel card names any structure on the parcel before the sale is confirmed.
- [ ] The student can see land as an appreciating asset next to a depreciating machine.

## Core dependencies (out of scope)

- Land values, capital gain and closing-cost formulas are engine values (`leases.ts:1160-1185`); the UI displays them.
- Structure sale pricing, commission and transport are engine values (`structures.ts:176-260`); the UI can only quote them.
- Parcel ownership, leases and transfers come from the land/lease engine.
- NAV buckets for land and structures come from scoring and the ledger (`finance-plan.ts:397-471`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Holdings surface for land. The Manual holdings card only covers machines, workers, housing and products (`holdings-card.tsx:39`); parcels live in the office Land desk and structures in Equipment/Storage, so the prompt's "Holdings > Land" journey has no single home.
  - The structure sale exists in the core but has no designed entry: `sell_structure` (`structures.ts:176-260`) is not one of the frontend action definitions (`action-catalog.ts:48-947`); it appears only as a generic specialist action (`action-catalog.ts:1262-1277`), so the player meets `Sell Structure` in the tool index with a raw schema form, no resale quote, no condition context and no held-asset state.
  - The block reason is computed but not shown. `sell_land` returns `reason: 'a growing crop stand occupies the parcel'`, `standStage`, and both `terminate_crop` and `harvest_field` options (`leases.ts:1119-1140`); the banner renders only `explainCode(PRECONDITION_FAILED)` and one enabling tool (`outcome-banner.tsx:179-231`), and `PRECONDITION_FAILED` has no plain sentence in `language.ts:3-30`.
  - The generic ticket check will cry wolf on an honest sale. `sell_land` reports `costBasisCents`, `capitalGainCents`, `mortgagePayoffCents` and `cashProceedsCents` beside `netCashCents` (`leases.ts:1296-1325`); `ticketCheck` signs every non-net cents key as a cash component (`settlement-preview.ts:221-310`), so basis, gain and payoff count as credits and the dialog warns "Ticket lines do not add up" (`action-dialog.tsx:304-339`).
  - The parcel row does not show what is growing on it. The table carries tenure, rent, owner and expiry only (`land-plan.ts:140-164`), while `cropStand` lives on fields keyed by `parcelId` (`leases.ts:1108-1116`); the Land desk never joins them (`land-desk.tsx:366-442`).
  - Sale proceeds are not shown against net worth. The NAV breakdown is a static bucket ledger (`finance-desk.tsx:773-800`), and the engine's asset-sale slice with parcel quote, basis and net cash (`observe-views.ts:1412-1439`) is flattened to "N rows" by the generic slice renderer (`market-depth.tsx:594-611`).
  - Structures have no sale status: the storage desk shows capacity, free space and condition (`storage-desk.tsx:320-360`), while the observation points structures at `get_structure_status`, not a sale (`observe-views.ts:1428-1437`).
  - The hint is wrong for land. The `sell` fallback hint ("Pick the product and quantity. The preview shows the haircut and net settlement.") matches `sell_land` by prefix (`hints.ts:25,34-49`).
  - No glossary entries explain capital gain, closing costs, appreciation or a parcel; only Fee simple, Easement and NAV exist (`glossary.ts:223-231,353-371`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
