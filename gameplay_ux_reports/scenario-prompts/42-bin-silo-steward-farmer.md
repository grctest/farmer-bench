# Bin and silo stewardship - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/42-bin-silo-steward-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk lists structures with capacity and named risk states, opens lot passports with moisture, heating and wet-holding flags, shows storage guidance and offers prep/repair quick actions, the sale wizard gates moisture with an itemized estimate, and the Settlement desk reconciles tickets; but there is no bin strip with risk badges, no Aerate panel separating estimate from settled, no Safety card, no Prep drawer, and no delivery wizard comparing outlets line by line.

## What the prompt asks for

- Know every lot: moisture, temperature risk, days held, grade and value in one place.
- Prep before fill: clean and bait a bin, and see the prep multiplier and cost before it posts.
- Move grain safely: store, transfer, and never mix wet with dry without a warning.
- Aerate to equilibrium: run fans toward a target moisture and watch the value change honestly.
- Watch wet-holding clocks: a wet lot has a countdown; act before it runs out.
- Fix what fails: inspect and repair a failed bin or silo without paying twice.
- Sell at the right time: read grade and dockage on the ticket and compare outlets.
- Read the result: the passport updates, a journal line with moisture before -> after and the value or cost, and the ledger line.
- Warn before harm: a wet clock crossing a band, heating risk rising, a failed bin, mixed moisture, capacity nearly full.
- Keep estimate versus settled explicit: aeration targets are estimates; Night shrink and grade are settled and shown after the tick.
- Never hide the reason a lot lost grade or why a sale was refused.
- Keep it accessible: keyboard path, no color-only risk (word plus icon), units everywhere, a table view of the bin strip, reduced motion with settled numbers, and 8th-grade explanations of aerate, equilibrium moisture, dockage and mycotoxin.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin strip with lot, moisture, days held, risk badge, grade | partial | partial | no | Structure list with capacity and status (`storage-desk.tsx:550-700`); `structureStatus` (`:96`) names wet holding and expired prep; the lots table shows moisture, risk words and wet hours (`:817-877`) |
| Lot passport: quantity, moisture, grade, days held, value, history | partial | partial | no | `LotPassportPanel` (`storage-desk.tsx:168`) renders `storageLotPassport` (`lot-quality.ts:375`) rows and flags |
| Prep drawer with empty-bin check, bait toggle, cost, multiplier | partial | partial | no | `prepBin` (`storage.ts:814`) enforces an empty-ish bin and idempotence; the desk shows prep freshness (`storage-desk.tsx:437-443`) and a quick action (`:624`) but no multiplier preview |
| Aerate panel with fan hours, cost, expected value change | partial | partial | no | `aerateStorage` (`storage.ts:1698`) with `AERATION_FAN_COST_CENTS_PER_HOUR` (`:271`); the action is a generic form (`action-fields.ts:715`) with target moisture only, no fan hours, no panel |
| Safety card: heating, mycotoxin, failed asset, enabling action | partial | partial | no | `StorageHints` flags heating risk and wet holding (`storage-desk.tsx:296-320`); no dedicated card, no mycotoxin line in the card |
| Wet-holding clock with bands | partial | partial | no | "Hold: {hours}h of {limit}h limit" (`storage-desk.tsx:309-313`); no band names or countdown bar |
| Mixing warning: wet with dry | yes | yes | no | `mixingWarning` (`lot-quality.ts:261`) used in the haul-settle wizard (`haul-settle-wizard.tsx:55`) and market depth (`market-depth.tsx:112`) |
| Inspect and repair a failed bin once | partial | partial | no | `inspect_infrastructure_asset` (`infrastructure.ts:234`), `repair_infrastructure_asset` (`:274`); quick action `storage-desk.tsx:624` |
| Delivery wizard with outlet comparison, estimate/settled lines | partial | partial | no | `GrainSaleWizard` (`grain-sale-wizard.tsx`) shows `estimateSale` rows, a price ladder and `SaleGateBanner` (`:158`); `DestinationBoard` lists receiving slots (`destination-board.tsx:47`); `schedule_delivery` (`logistics.ts:966`) |
| Settlement ticket reconciliation | partial | partial | no | `settlement` receipt and `reconcileTicket` (`settlement-desk.tsx:276-278`), `ticket-reconcile.ts:40` |
| Suggestion card for a wet or heating lot | partial | partial | no | `bin-heating` suggestion (`suggestions.ts:218`) names the lot and reason; no wet-holding-days card |
| Empty state for no grain | partial | partial | no | Empty lot passport text (`storage-desk.tsx:177`); no desk-level first-run state |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No bin strip: the Storage desk's structure list is a capacity list, not a row of tiles with lot moisture, days held, a risk badge and a grade tag per bin.
- No Aerate panel. `manage_storage action=aerate` exists, but the desk offers it as one of up to 14 generic quick actions (`storage-desk.tsx:613-621`); the fan-hours estimate, energy cost and expected value change are never laid out as estimate versus settled, and the form does not even collect fan hours (`action-fields.ts:715-728`).
- No Prep drawer. The prep action and a freshness chip exist (`storage-desk.tsx:437-443`, `:624`), but the bait toggle, owner hours, cost and the prep quality that will apply are not previewed together.
- No Safety card: heating risk is a hint line inside a detail panel (`storage-desk.tsx:296-320`), not a card with cause and enabling action; mycotoxin suspicion has no row in the card.
- The wet-holding clock is a text fraction, with no band names or countdown bar, and it lives in the hints panel rather than on the tile where the prompt wants it.
- The repair flow does not prove idempotence: the quick action opens a generic repair form, and no receipt block links the asset state to one posted repair.
- `GrainSaleWizard` is a sale estimate, not a delivery wizard: it has no outlet comparison table with base price, discounts, freight and net per outlet, and it labels the whole ticket "Estimate only" (`grain-sale-wizard.tsx:152-154`).
- The suggestion engine raises `bin-heating` only (`suggestions.ts:218`); a wet lot inside its limit, an expired prep or a bin near capacity produces nothing.
- No storage-first empty state: the desk-level empty is a line inside the passport panel (`storage-desk.tsx:177`).

## Proposed UX

- **Bin strip (top of the Storage desk):** one tile per bin - name, fill bar, lot moisture, days held, a named risk badge (ok, watch, heating, failed) with an icon, and a mini grade tag; selecting a tile opens the passport beside it, never a stack of open panels.
- **Lot passport:** quantity, moisture, grade, days held, holding value, handling history and a one-sentence risk explanation; the value is labelled "holding value" and the sale ticket is the settlement.
- **Aerate panel:** current and target moisture, fan hours needed (estimate), energy cost, expected value change and "this is an estimate until the night settles"; after the Night tick the settled moisture and value appear beside the estimate.
- **Prep drawer:** empty-bin check with a one-tap Move if it is not empty, bait toggle, owner hours, cost and the prep quality that will apply.
- **Safety card:** heating, mycotoxin suspicion and failed asset, each with the cause and the enabling action; never a bare red badge.
- **Delivery wizard:** outlet comparison with base price, estimated discounts, freight and net; every line marked estimate or settled; a refused sale names the moisture limit or inspection defect and points at the aerate panel.
- **Primary flow:** read the strip -> open a lot -> aerate once and watch the value settle -> prep the next bin -> move a lot -> watch a wet clock -> repair a failed bin -> compare outlets and sell.
- **Empty state:** "No grain in storage yet. Store a harvested lot to start the bin strip."

## Data and server needs

- Project a bin-level view (binId, lotId, moisture, daysHeld, risk state, grade, capacity used) instead of making the client scan records; `StorageDeskView` already publishes structures and lots (`protocol.ts:1523`).
- Return the aeration estimate as structured fields (fanHours, costCents, expectedMoistureDrop, expectedValueDeltaCents) and the settled result after the Night tick, with a source marker for each.
- Expose prep cost, owner hours, bait cost and the prep multiplier through the prep action preview (`storage.ts:814`).
- Add a single repair quote keyed to the asset state so a repair is idempotent and the receipt can link to it (`infrastructure.ts:274`).
- Add the mycotoxin suspicion state and its source to the safety slice if the engine holds it; otherwise show "not published".
- Extend the delivery projection with per-outlet base, discount, freight and net lines and their estimate/settled marker (`logistics.ts:966`).
- Emit wet-holding band transitions as alerts so the suggestion engine and the tile badge share one source.

## Accessibility

- Full keyboard path: map -> Storage desk -> bin tile -> passport -> action -> dialog -> confirm; focus is trapped and restored.
- No color-only risk: each badge has a word and an icon (thermometer, drop, wrench).
- Units everywhere: %, bu, $/bu, days, kWh; tabular figures.
- The bin strip can switch to a table with the same fields for screen readers.
- Reduced motion stops the fill-bar animation; settled numbers appear at once.
- At 360 px the bin strip goes one tile per row, the passport and aerate panel stack, and no horizontal overflow appears; bin tiles and dialog buttons are 44 px targets; axe is clean (no serious/critical) on the passport and aerate dialog.
- Each risk badge's accessible name matches its visible word, the moisture dial has a text value, and copy is 8th-grade with aerate, equilibrium moisture, dockage and mycotoxin explained on first use.

## Player mental model and learnability

- **Prerequisites:** grain can spoil; moisture and heat drive spoilage; air movement dries and cools; selling depends on quality.
- **Likely misconception:** grain in a bin is finished. The passport must show that storage is active work - moisture changes, clocks advance, grade can fall.
- **First success:** aerating one lot and seeing the moisture and value settle in the right direction.
- **Teaching order:** read the passport, aerate, prep, move, watch a clock, repair, sell.
- **Safe practice:** practice mode with a single safe bin; aeration is reversible, and a delivery can be previewed and cancelled before confirming.

## Usability risks

- **The aeration estimate is read as a promise** - prevention: the target is labelled an estimate and the Night result is shown separately; recovery: the passport history lists estimate versus settled.
- **A wet lot's clock is ignored until grade falls** - prevention: the days-held counter and band names are on the tile, not hidden in the passport; recovery: the safety card names the lot and the enabling action.
- **A failed bin is repaired twice** - prevention: the repair action is idempotent and the quote is shown against the asset state; recovery: the journal links the single repair receipt.
- **Trust risk: the bin value is trusted while the sale ticket disagrees** - prevention: the passport value is labelled "holding value" and the ticket is the settlement; recovery: the delivery wizard reconciles the two lines.
- **A wet-holding clock that is not published reads as safe** - prevention: an unavailable clock says "not published" and the risk badge stays at watch, never ok; recovery: the safety card names the lot and the aerate action.
- **A failed bin's repair is disabled with no reason** - prevention: the repair button states why it cannot run ("needs $X; you have $Y") instead of greying silently; recovery: the quote stays visible and the journal links the single receipt.
- **Aeration cost is read as final before the night** - prevention: the energy cost is marked estimate and the settled line appears after the tick; recovery: the passport history shows estimate versus settled side by side.

## Emotional experience and pacing

- **Before:** responsibility - the crop is in your hands now.
- **During:** watchful, patient work - checking, airing, waiting for the clock.
- **After:** relief when the bin is stable and the ticket matches expectations; a sting when a lot loses grade.
- **Peak and ending:** the peak is a bin that stays sound through a hot week; the ending is the last lot sold with the storage season recap. Remove the feeling of helplessness: every risk has a visible cause and an action.

## Juice and feedback moments

- **Aeration settles** (level 2): the moisture dial moves to the settled value and the value line updates; reduced motion: final numbers with a brief highlight; sound: a low fan hum that fades, opt-in.
- **Bin prepped** (level 2): the prep chip turns to "ready" and the multiplier note appears; reduced motion: static chip; sound: none.
- **Risk clears** (level 2): the safety card steps from watch to ok with the reason; reduced motion: static card; sound: one soft tone, opt-in.
- **Delivery ticket settles** (level 3): base, discounts and net count down line by line; reduced motion: final ticket; sound: none.

## Open questions

- Should the wet-holding clock be a hard countdown or a risk gradient - and does a countdown make storage feel like a timer game?
- Is the bin strip the right place for grade, or should grade live only on the passport?
- How much of the drying-versus-aerating choice belongs to this persona before it becomes the dryer's job?
- When a bin has two lots at different moisture, does the tile show the worst lot or a range?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every bin shows moisture, days held and a named risk state, not just a colour.
- [ ] Aeration shows cost and expected change as an estimate before running, and the settled result after the night.
- [ ] Prep requires an empty bin and shows its cost and effect before posting.
- [ ] A failed bin shows the spoilage consequence and one repair quote.
- [ ] The delivery ticket itemizes grade, moisture, dockage and fees with estimate/settled markers.
- [ ] No raw tool name, engine id or JSON appears on the bin strip, passport or ticket; bins, lots and outlets are named as the player knows them.
- [ ] Fan hours, sale quantity and bait are bounded, unit-labelled and defaulted; an over-capacity or over-limit value explains itself at the field.
- [ ] Moisture, days held, risk state and outlet limits sit beside the choice, and holding value is visually distinct from the settled ticket.
- [ ] An action ends in an in-dialog receipt, and a test names it: aerating a lot moves the estimate, and the night posts a separate settled moisture and value line.

## Core dependencies (out of scope)

- Grain shrink, heating and spoilage math is engine authority (`drying.ts`); the UI displays it.
- Prep multipliers, aeration equilibrium, wet-holding clocks and failed-asset factors are engine models (`storage-logistics.ts`).
- Elevator grading, dockage and settlement are engine truth; the UI never recomputes them.
- Bin capacity and infrastructure condition are engine state.
