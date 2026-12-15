# Equipment dealer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-22-equipment-dealer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dealer exists as a real catalog and toolchain - showroom rows with new/used/lease prices and lead times, financed purchases through the shared `dealer_financing` credit product, repair quotes, auction dependency checks and a delivery window - but there is no dealer advice card with a seller-conflict badge, no quote that shows the loan payment and total interest before commitment, no order tracker against the work window and no purchase receipt, so the "separate good advice from a good sales pitch" lesson is never staged.

## What the prompt asks for

- Teach the machine-buying decision end to end: advice, quote, new versus used, options, financing, delivery and repair.
- Make the seller conflict visible at the moment of choice, without making the dealer useless or evil.
- Teach lead time as a planning constraint: new machines take weeks, used machines are here now with condition and hours.
- Make the loan real: principal, rate, term, payment and total interest.
- Show auction, relist and repair costs before the player commits.
- Reward asking for a quote, comparing, and buying before the work window closes.
- Showroom, advice card, quote builder, new-vs-used comparison, financing calculator, order tracker, repair bay, auction tab and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Showroom with price, tier, lead time, used price, lease | partial | partial | partial | Shop machinery tab `shop-dialog.tsx:107-320`; dealer rows only for fuel/implement matching in `equipment-desk.tsx:443-448,569-571`; catalog in `get_machinery_status` `machinery.ts:648-700` |
| Advice with accuracy and seller-conflict badge | no | no | no | Source is published as selling its recommendation `info-network.ts:106-114`; only the Info source catalog says "sells what it recommends" `info-desk.tsx:1885`; no advice card on the equipment desk |
| Quote with itemized price, options, kit, delivery, fees | partial | partial | partial | Dealer quote fields exist server-side `quote.ts:56-119`; buy form summary shows price, cash after and lead only `action-summary.ts:272-320` |
| New vs used comparison (condition, hours, warranty, delivery) | partial | partial | no | Shop compare table has new/used/lease, delivery and cash after `shop-dialog.tsx:321-400`; no condition, hours, repair estimate or warranty |
| Financing calculator with payment and total interest | no | no | no | Terms priced in `dealerFinancingTerms` `machinery.ts:359-401`; the form has only a `financed` boolean `action-fields.ts:340-343` |
| Options and calibration kit with price delta | partial | partial | no | Options list `action-fields.ts:607-621`; engine stamps options and calibration `machinery.ts:916-1010,1265-1290`; no per-option price shown |
| Order tracking against the work window | partial | partial | partial | Delivery `DateWindow` `equipment-desk.tsx:1391-1421`; booking board `equipment-desk.tsx:1669-1715`; late-order refusal exists server-side `machinery.ts:935-950` |
| Purchase receipt with delivery date and loan cost | partial | partial | no | Generic dialog receipt stage `action-dialog.tsx:883-980`; purchase result carries machine, price, lead, financing `machinery.ts:1290-1320` |
| Repair bay with repair-vs-replace hint | partial | partial | no | Repair quote `equipment-desk.tsx:1565-1573`; shop compare `1717-1785`; service queue `2756-2815`; `repair_machine` `action-catalog.ts:764-768`; no replace hint |
| Auction/relist terms before listing | partial | partial | no | Auction dependency check `equipment-desk.tsx:1805-1846`; `list_machine_auction` curated `action-catalog.ts:1226`; relist/settle are raw tools `machinery-auction.ts:131,359` |
| Cancel an undelivered order | no | partial | no | `cancel_machine_order` exists `machinery.ts:1327` but is not in the curated catalog |
| Picker labels without ids | partial | partial | no | Equipment picker is `${machine.name} (${machine.id})` `entity-options.ts:197-202` |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- No dealer or advice card. `get_advice(topic:'equipment')` persists a new/used recommendation that `buy_machine` consumes through `adviceReadId` (`info-advice.ts:272`, `machinery.ts:1010-1045`), but `recommendationId` appears nowhere in `src/_astro`, so the read can be bought and never used.
- No seller-conflict badge at the purchase decision. The flag exists (`info-network.ts:106-114`) but is shown only in the Info source table (`info-desk.tsx:1885`) and the market advisor note (`market-depth.tsx:758`).
- No quote builder. Options, calibration kit, delivery, auction/relist terms and the loan are separate tool arguments (`action-fields.ts:607-621`) with no line-item sheet and no running total.
- No financing preview. The form asks `financed` as a boolean; the rate, term, payment, total interest and due date the engine computes (`machinery.ts:1081-1130`) are never shown before the order.
- No order tracker against a work window. Delivery is a date window inside the machine dossier (`equipment-desk.tsx:1391-1421`) and work orders list due days (`1669-1715`), but no surface overlays the two or warns "this delivery misses the window".
- No receipt stage of its own. The generic receipt (`action-dialog.tsx:883-980`) is not shaped as machine, options, total, delivery date, loan payment, total interest with "Track delivery" and "Done".
- The dealer showroom lives inside the generic Farm shop dialog (`shop-dialog.tsx:107-320`) rather than as a dealer with a face, an advice line and a conflict disclosure.
- Ids leak into pickers: `${machine.name} (${machine.id})` (`entity-options.ts:197-202`) instead of a name and tier line.
- `lease_machine`, `cancel_machine_order`, `settle_machine_auction` and `relist_machine_auction` are not in the curated catalog (`action-catalog.ts:2470-2500` lists only some machinery verbs), so a player cannot reach them from the guided surface.
- Repair has a quote but no downtime-versus-replace comparison, even though resale and book value are already in the dossier (`machine-dossier.ts:254-268`, `equipment-desk.tsx:709-719`).

## Proposed UX

- **Dealer card on the Equipment desk:** a showroom strip of machine cards (name, tier chip, capability chips, `new $X` / `used $Y` / `lease $Z/mo`, lead-time chip, condition and hours on used units, and one "good for" line). A used card says "here now · 1,420 h · condition 62%"; a new card says "ships in 12 days".
- **Advice strip:** the dealer's line in plain words with an accuracy band ("usually right, sometimes optimistic") and a `sells what it recommends` badge with a second-opinion link into the Info source catalog. One `Ask for a read` button prefills topic Equipment and source Equipment dealer; when a read exists it pins to the card with its confidence and expiry.
- **Quote builder drawer:** line items for machine, each factory option with its dollar delta, calibration kit, delivery, auction/relist terms and the loan. Every line is removable; the total updates live. A `New` / `Used` toggle switches the source row and re-quotes.
- **Financing block inside the quote:** down payment (bounded whole dollars), term picker, then `Payment $X/mo · term N days · total interest $Y · due day D`, with a table alternative to any chart.
- **Order tracker:** a short timeline from order day to delivery day, with the work window it must hit drawn beside it; amber when it will miss, with a `Book a contractor instead` action and a `Cancel order` path.
- **Purchase receipt:** machine, options, total, delivery date, loan payment and total interest, then `Track delivery` and `Done`, staying until dismissed.
- **Repair bay upgrade:** fault list, repair quote, downtime, and a `Repair vs replace` hint that puts repair total + downtime beside resale/book value.
- **Auction tab:** reserve input, expected range, fee and net preview before listing.
- Primary flow: need → showroom → advice (with badge) → quote → compare new/used → finance preview → place order → tracker → receipt → delivery binds to work orders.

## Data and server needs

- Project the persisted equipment recommendation into `TurnContext`: `equipmentId`, `newOrUsed`, `confidence`, `adviceReadId`, expiry and the source's conflict flag, and let the `buy_machine` form prefill `recommendationId`.
- Add a financing quote projection (rate, term, payment, total interest, first due day) from the same credit seam `machinery.ts:359-401`; never recompute rates in the browser.
- Project a work-window overlap: delivery day from `MachineView.availableDay` (`protocol.ts:2973-3040`) joined to each bound work order's due day and field operation, with the miss verdict labeled as an estimate when the window is modelled.
- Publish auction economics (reserve, expected range, fee, net) and relist fee from `AUCTION_RELIST_COST_CENTS` (`quote.ts:106`) as typed desk fields.
- Expose owner hours remaining today in the buy dialog (the People desk already reads the ring, `people-desk.tsx:708-740`).
- Curate `cancel_machine_order`, `lease_machine`, `settle_machine_auction` and `relist_machine_auction` as actions with machine prefills.
- Map `TIER_NOT_QUALIFIED`, `USED_UNAVAILABLE`, `LEAD_TIME_EXCEEDS_HORIZON`, `LOAN_LIMIT_EXCEEDED`, `DUPLICATE_FINANCING`, `NO_OPERATOR`, `INSUFFICIENT_CASH` and `DUPLICATE_EQUIPMENT` (`machinery.ts:841-1325`) to plain copy with the next step.

## Accessibility

- The quote is a real table with labelled columns and a total announced in a live region; any financing chart has a table fallback.
- Conflict and accuracy badges pair icon with text, never colour alone.
- Money is grouped dollars with the `% APR` label on the rate; the reserve is shown with its expected range.
- Keyboard path: showroom card → quote lines (add/remove) → finance fields → confirm; the confirm dialog traps focus, returns it to the quote, and Escape closes with a discard guard.
- At 360 px the showroom cards, quote lines and comparison table stack in one column with no horizontal overflow; stepper, checkbox and option rows meet 44 px.
- Axe-clean with the confirm step open; `Place the order` is the button's accessible name; reduced motion drops the delivery flourish but keeps the date and the warning.

## Player mental model and learnability

- **Prerequisites:** the student knows a work order needs a machine and that machines cost money.
- **Likely misconception:** "the dealer's advice is neutral" and "the monthly payment is the machine's cost". The advice card carries the conflict badge; the quote shows price, payment and total interest as three separate labelled lines.
- **First success:** request a quote, flip new versus used, and see the delivery date against the work window before buying.
- **Teaching order:** advice and conflict, quote building, new versus used, financing, then delivery and repair.
- **Safe practice:** the quote builder is fully editable and removable line by line; nothing is ordered until the receipt confirms.

## Usability risks

- **Trusting the dealer's advice as objective** - prevention: the conflict badge and accuracy band on every advice card; recovery: one tap to another source's read.
- **Buying a machine that arrives after the window** - prevention: the tracker overlays the window and warns before the order; recovery: contractor alternative and a cancel path before delivery.
- **Reading the loan payment as the machine's cost** - prevention: price, payment and total interest are separate labelled lines; recovery: the receipt restates all three.
- **A disabled financing option with no reason** - prevention: the quote says "financing opens after a profitable season" and keeps used and cancel available; recovery: the reason links to credit standing.
- **Surprise auction or relist fee** - prevention: the fee and net sit in the quote and manage dialog; recovery: the net preview is shown before listing.
- **Duplicate order** - prevention: the idempotent replay returns the same machine; recovery: the plain message and the existing order open without a second charge.

## Emotional experience and pacing

- **Before:** pressure - a machine is missing and a window is closing.
- **During:** deliberate comparison, friendly sales warmth, and an honest badge that keeps the warmth from becoming trust.
- **After:** justified confidence when the machine arrives in time, or a clean lesson when it misses.
- **Peak and ending:** the new-versus-used comparison resolving into a choice is the peak; the delivered machine binding to work orders is the ending. Remove the feeling that the dealer is a villain or a friend.

## Juice and feedback moments

- **Quote total updates** (level 1): lines add and remove while the total recalculates with tabular figures; reduced motion: instant total; sound: none.
- **Order delivered** (level 3): the machine settles into the fleet list and its bound orders light up; reduced motion: the final list entry appears; sound: opt-in engine start.
- **Work-window warning** (level 2): the tracker flag turns amber with the contractor alternative beside it; reduced motion: static flag and text; sound: none.
- **Financing preview** (level 1): payment and interest settle as down payment or term change; reduced motion: table values only; sound: none.

## Open questions

- Do students trust the conflict badge, or does it read as flavour text?
- Is the used-machine trade-off (here now, unknown condition) clearer than the new-machine lead time?
- Should financing be the default when cash is short, or always an explicit choice?

## Acceptance criteria

- [ ] A student can request advice, build a quote, compare new versus used and see delivery time before buying.
- [ ] The seller conflict is visible on every advice card, with a path to a second opinion.
- [ ] The loan preview shows payment, term and total interest before commitment.
- [ ] A delivery that misses the work window is warned about, with an alternative.
- [ ] Auction, relist and repair fees are shown before they are charged.
- [ ] The quote total, loan payment and total interest are distinct labelled dollar lines before the order.
- [ ] The order receipt lists machine, total, delivery date and loan cost, and stays until dismissed.
- [ ] A locked financing option explains itself in text and keeps used and cancel available.
- [ ] No raw tool name, machine id or JSON appears on the showroom; ids live only in hover titles.
- [ ] A test would fail if `recommendationId` stopped reaching the buy form or if the conflict badge disappeared.

## Core dependencies (out of scope)

- The machine catalog, tier lead times, used-machine condition and repair-cost model.
- The advice accuracy/bias draw and the conflict representation.
- The equipment-loan pricing and settlement engine.
- Auction/relist fee rules and the scheduler's work-order binding.
