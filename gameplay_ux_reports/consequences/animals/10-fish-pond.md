# Fish pond - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/10-fish-pond.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - each pond is a card inside the Animals desk with grow-out progress, health, survival, oxygen, disease, structure, ration, grade, season window and harvest/stock/care buttons, and the generic sale wizard covers fish lots, but there is no Pond desk, no aerate/treat/repair one-taps, no water-shortage readout, no mortality debt, and the harvest form asks for a work order the pond card does not pick.

## What the prompt asks for

- See the baseline: pond ids, field and acres, installed year and day, fingerlings, growth days, health, survival, ration, last care, water delivered and shortage, residue and lot ids.
- Name the trigger: overstocking, skipped care, an over or under ration, drought curtailment, an oxygen crash, disease pressure, or an out-of-season action.
- Feel the first effect: health, survival, fingerling count, ration stamp, water shortage, a notice or the disposal ledger change visibly.
- Watch it compound: mortality under the daily rate, health decline, stalled growth and disposal debt under clear bounds.
- See it spread: the field and structure, water sources, weather, harvest work orders, inventory lots, buyers, shared labour and cash.
- Find it after the year boundary: pond condition and resale value, the stocked year, growth days, residue, water stamps, mortality debt and lot grade.
- Act on the first warning: cause, severity, affected ids, deadline and the enabling action before the stock is lost.
- Recover at a real cost: care, correct the ration, aerate, treat, repair, wait for water, rebuild - once and bounded, residual damage kept.
- Face the buyer: dead, unsaleable, immature or grade C fish are discounted or refused at every outlet.
- Reconcile: fingerling, feed, care and disposal cash, inventory removal, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond card: field, acres, fingerlings, growth day, health, survival | yes | yes | no | `PondCard` `animals-desk.tsx:1389-1577`; `PondView` `protocol.ts:2668-2697` |
| Water card: litres delivered vs need, shortage percentage, drought note | partial | partial | no | Water-required paragraph `animals-desk.tsx:1521-1530`; delivered water is explicitly not published |
| Oxygen card: percentage, alert threshold, aeration action with cost | partial | yes | no | Oxygen fact `animals-desk.tsx:1419-1431`; engine alert 60% `animal-enterprises.ts:127`; no Aerate button |
| Disease card: pressure, alert threshold, treatment action | partial | yes | no | Disease fact `animals-desk.tsx:1432-1442`; engine alert 50% `animal-enterprises.ts:129`; card colours at 30% |
| Ration card: plan, under or over with each effect | partial | yes | no | Ration shown as a fact `animals-desk.tsx:1448-1450`; the three-way choice lives only in `manage_fish_pond` `crop-animal-expansion.ts:800-820` |
| Harvest card: active work order, grade thresholds, ready state | partial | yes | no | Ready badge `animals-desk.tsx:1504-1513`; work order is a form picker `entity-options.ts:162-181`, not picked from the pond |
| Sale gate: grade multiplier, dead-stock and quantity refusals, lien guard | partial | partial | no | `GrainSaleWizard` `grain-sale-wizard.tsx:99-166`; `sell_fish` is the sole outlet `crop-animal-expansion.ts:650-695`; lien code in `outcome-banner.tsx:42` |
| Structure repair and stocking controls | partial | yes | no | Structure fact `animals-desk.tsx:1443-1447`; stock button 1556-1567; repair only inside the care form |
| First warning: cause, severity, ids, deadline, action | partial | partial | partial | Oxygen/disease tone facts; pond suggestion `suggestions.ts:304-317`; `POND_CARE` text `language.ts:358` |
| Mortality debt and disposal ledger | no | partial | no | Engine charges `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` `animal-enterprises.ts:116-117`; no projection or UI |
| Year-boundary persistence visible | no | no | no | No frontend reads prior-year ponds, residue or debt |
| Reconcile the pond once | partial | partial | no | Shared `SettlementTicket` in `action-dialog.tsx`; no pond card |

## Gaps

- There is no Pond desk: ponds are one card inside the Animals desk (`animals-desk.tsx:3050-3056`) and the Office tab list has no pond tab (`office-dialog.tsx:65-229`); with no ponds the card renders nothing at all, so the prompt's empty state is absent.
- The only pond verb exposed is one `manage_fish_pond` button (`animals-desk.tsx:1569-1576`); aeration, treatment and repair are buried behind the form's `action` field (`crop-animal-expansion.ts:739-800`) with no oxygen or disease card owning its own priced action.
- The card's disease threshold is 30% (`animals-desk.tsx:1438`) while the engine alerts at 50% (`animal-enterprises.ts:129`); the oxygen 80% warning band (`animals-desk.tsx:1425-1427`) has no engine counterpart. Two thresholds, one number - the player cannot tell which is authoritative.
- Delivered water is not published, as the card itself admits (`animals-desk.tsx:1524-1529`); `PondView` has no shortage field, so "water delivery is short" has no reading.
- `harvest_fish_pond` accepts an optional work order and books one when absent (`crop-animal-expansion.ts:583-610`), but the pond card prefills only `pondId` (`pondPrefill` `animals-desk.tsx:1379-1387`) and the generic picker lists every work order on the farm (`entity-options.ts:162-181`).
- Mortality debt is real in the engine (`POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `animal-enterprises.ts:116-117`) but neither the pond card nor the journal shows a disposal cost or a cumulative loss.
- Pond residue (`POND_RESIDUE_LB_PER_FISH`, `animal-enterprises.ts:118-119`) is not in `PondView` (`protocol.ts:2668-2697`) and has no card.
- The grade basis (`PondView.gradeBasis`, `protocol.ts:2695`) is unread; the card prints "Grade B (persisted)" (`animals-desk.tsx:1451-1457`) without saying why.
- A fish lot is titled "Sell livestock" in the sale wizard because its unit matches the livestock branch (`grain-sale-wizard.tsx:27-33`), and the Sell shortcut only routes the spot action (`market-desk.tsx:675-692`), not `sell_fish`.
- The refuse-then-dispose loop is text-only: the dead-stock message exists (`language.ts:353`) but the sale receipt offers no dispose action.

## Proposed UX

- **Entry:** Animals desk -> Ponds section, upgraded to a pond list with a pond page, or Office -> Animals -> Ponds; keep the card for a single pond and add the empty state.
- **Pond header:** pond name "Pond 1 · 4 ac · North field", fingerlings, growth day `54/120`, health band, survival, grade with its basis in a detail row.
- **Water card:** litres needed per acre, delivered versus need with the shortage share, the drought note, and a "wait for water / reduce the load" line when short.
- **Oxygen card:** gauge with the 60% alert band drawn, the trend arrow, and an Aerate button priced at $8 before it opens; the engine alert is the only threshold.
- **Disease card:** pressure against the 50% alert, the Treat button at $12, and the last treatment day.
- **Ration card:** a three-way segmented control (Plan / Under / Over) with each effect in one line and Plan as the default, pre-submitting `manage_fish_pond action=care`.
- **Harvest card:** the pond's own active harvest orders in a picker, the grade thresholds, and a Harvest button that books a proposed order when none exists and says so.
- **Sale gate:** a fish-specific gate row - grade multiplier, dead stock, quantity, lien - and a refusal receipt that carries Dispose.
- **Primary flow:** pond card shows oxygen 52% in the alert band -> Aerate -> confirm the $8 charge -> the oxygen number settles -> the survival trend stops falling -> harvest -> ticket shows kg, grade and disposal of dead stock.
- **Empty state:** "No pond yet. Build one on an owned field; fingerlings are stocked in season."

## Data and server needs

- Add delivered water, water shortage, residue and mortality/disposal totals to the pond projection (`observe-views.ts:5396-5432`) and `PondView` (`protocol.ts:2668-2697`).
- Expose the pond's own harvest work orders beside the pond so the picker is scoped, not farm-wide (`entity-options.ts:162-181`).
- Publish the pond alert thresholds (oxygen 60, disease 50) as data so the card stops inventing its own bands (`animal-enterprises.ts:127-137`).
- Route `sell_fish` as the fish lot's enabling tool in the sale surface (`SaleableLotView.enablingTool`, `protocol.ts:1091`) and let the Sell shortcut honour it.
- Carry the `manage_fish_pond` economics (aerate $8, treat $12, repair per point) into the button labels (`crop-animal-expansion.ts:744-790`).

## Accessibility

- Keyboard path: pond list -> pond card -> action -> confirm; each pond card is a labelled region.
- Oxygen, disease, water and residue are icon plus text; the tone thresholds stay worded ("below the alert band").
- Numbers in litres, acres, percent, days and dollars, tabular and unit-labelled (`animals-desk.tsx:326-368`).
- Reduced motion: the oxygen gauge settles instantly; no flashing on a mortality event.
- At 360 px the pond card and the sale gate stack with no horizontal scroll; Stock and Harvest are 44 px targets.
- Axe clean on the pond section with the stocking and harvest dialogs open; "Aerate" includes its cost in the accessible name.

## Player mental model and learnability

- **Prerequisites:** fish need oxygen, water, feed and space; a harvest needs a work order.
- **Likely misconception:** "a pond is a set-and-forget asset." The pond card shows oxygen, disease and survival moving daily.
- **First success:** a first harvest with a good grade.
- **Teaching order:** stock -> care and ration -> water -> oxygen -> disease -> harvest -> sale -> season carry-over.
- **Safe practice:** practice mode; aeration is previewed; a harvest is previewed.

## Usability risks

- **A pond is stocked out of season** - prevention: the Stock button is disabled with the season window shown; recovery: the card says when the window reopens.
- **An oxygen dip is missed** - prevention: the oxygen card shows the trend and the alert band; recovery: Aerate at a posted cost.
- **A dead lot is sold because it looks like a C lot** - prevention: the sale gate refuses dead stock in words with the Dispose action; recovery: dispose from the same receipt.
- **Trust risk: the harvest weight is an estimate until the fish ticket** - prevention: label it; recovery: the ticket shows the final weight and grade.
- **Two disease thresholds disagree** - prevention: one engine band, worded; recovery: the detailed status tool explains the reading.

## Emotional experience and pacing

- **Before:** calm ownership.
- **During:** the daily check, then an oxygen or disease card that demands action.
- **After:** satisfaction at a harvest, or acceptance of a loss.
- **Peak and ending:** harvest day is the peak; the settlement ticket is the ending. Remove waiting without removing the water's pace.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings settle into the pond and the count posts; reduced motion: static count; sound: water, opt-in.
- **Aeration** (level 2): the oxygen needle rises; reduced motion: final number; sound: aerator hum, opt-in.
- **Harvest** (level 3): the net weight and grade land on one ticket; reduced motion: final ticket; sound: quiet.
- **Mortality** (level 1): the survival number drops and the disposal cost posts; reduced motion: static number; sound: none.

## Open questions

- Should a pond be a one-season asset or carry over between years?
- How visible should disease pressure be before the player treats it?
- Should the lien guard appear in the standard ruleset?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Stocking above the per-acre cap is refused with the remaining allowance shown.
- [ ] Stocking out of season is disabled with the season window and the fingerlings kept.
- [ ] Water shortage raises stress and mortality and is visible as a number.
- [ ] Oxygen below the engine alert triggers a notice and Aerate is a paid recovery one tap away.
- [ ] Disease above the engine alert triggers a notice and Treat is a paid recovery one tap away.
- [ ] The ration control is the three-way choice with each effect shown and Plan as the default.
- [ ] Harvest requires an active work order or books a proposed one, and the picker is scoped to the pond.
- [ ] Dead fish are refused at sale in words with the Dispose path on the same receipt.
- [ ] The grade multiplier is applied at every fish outlet and cannot be relabelled.
- [ ] Pond condition, residue and disposal debt survive the year boundary.
- [ ] The harvest receipt shows kg and grade.
- [ ] The pond section at 360 px has no horizontal overflow and 44 px action targets.
- [ ] Axe reports no serious/critical violations with the stocking and harvest dialogs open.

## Core dependencies (out of scope)

- Mortality, growth, oxygen and disease models are engine calibration; the UI displays them.
- Stocking caps, season windows, grade multipliers and the sale guard are engine/catalog truth.
- Settlement and NAV are engine settlement; the UI reconciles but never recomputes.
