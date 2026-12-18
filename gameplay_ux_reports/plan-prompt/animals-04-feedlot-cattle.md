# Feedlot pen - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-04-feedlot-cattle.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - a feedlot herd is a real species module with Home, Feed, Batch, Grazing, Health, Sell and History tabs, a Batch panel with weight/market-readiness/feed/water days, a ration completeness card and an ordered sale gate, and the catalog advertises `0-60` head, `4-6 mo`, graded carcass and manure. But the finishing arc the prompt centres on is not built: no starter/grower/finisher phase strip, no daily-gain or FCR readout, no 380→650 kg finish curve, no grade forecast and no graded-carcass settlement ticket. Newly noted this run: `BatchPanel` renders an explicit `NotPublished` row for "Grade forecast and finish curve" (`animals-desk.tsx:1380-1383`) - a stale-reference confirmation that the old lead is genuinely absent, not merely moved - and `rationReadout` publishes a `phase` string and `feedDaysRemaining` (`herd-plan.ts:1517,1552`) that the panel never uses.

## What the prompt asks for

- Make the finish a visible arc: placement weight, phase sequence, daily gain, target weight and carcass grade.
- Teach that grade is earned: grain + hay, steady water, good pen conditions and health raise it; grass-only lowers it.
- Make starter → grower → finisher a player concept, with a gap penalty shown rather than silent.
- Make the sale one graded-carcass settlement at price per lb.
- Keep welfare and compliance visible: heat, mud, pen cleaning, withdrawal before slaughter.
- Pen card on the map with head, average weight, days on feed and phase chip; a Pen detail screen; suggestions.
- Manual livestock tools scoped to the pen plus facility tools; AI cockpit placement/ration/sale calls with grade and ledger line.
- Placement and sale previews with cost, projected finish date and grade band marked as estimates.
- Grade explanation mandatory on the sale result; empty state with price per head and 180-day guidance.

## Current UX support

Legend: yes = rendered end to end; partial = a value or shell exists but the loop is incomplete; no = nothing reaches the screen.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Feedlot as a distinct herd family with tabs | partial | partial | partial | `speciesModule` feedlot tabs `home/feed/batch/grazing/health/sell/history`, `sellable: true` (`herd-plan.ts:1091-1097`) |
| Buy feeder cattle at a published per-head price | partial | yes | yes | Shop card with price/head, housing, cycle, products (`shop-dialog.tsx:345-393`); catalog `0-60`, 120000¢/head (`animals.json`); `buy_livestock` head min 1 default 1 (`action-fields.ts:598-606`) |
| Pen card: head, kg, days on feed, phase chip | partial | n/a | n/a | Map tile shows species, head, products, calving day, welfare/health bands (`farm-board.tsx:218-285`); no kg, days-on-feed or phase chip |
| Placement cost + facility capacity + compliance preview | partial | partial | partial | Generic "The deal" section (`action-dialog.tsx:752-785`); housing field options are `confined` / `range` (`action-fields.ts:607-612`), no CFO-style capacity/compliance picker |
| Ration builder with grain + hay + silage substitute | partial | partial | partial | `RationCard` completeness % and missing components (`animals-desk.tsx:567-666`); `rationReadout` has `phase`, `components`, `missing`, `substituteOnly` (`herd-plan.ts:1505-1531`) |
| Phase strip with gap penalty | no | no | no | No phase-strip component; `rationReadout.phase` is not rendered (`herd-plan.ts:1517`) |
| Daily gain / FCR / finish curve | no | no | no | `BatchPanel` shows avg weight, market readiness, feed/water days only (`animals-desk.tsx:1341-1369`); grade/finish curve is `NotPublished` (`1380-1383`) |
| Grade forecast A/B/C with factor explanation | no | no | no | No grade forecast field in `herd-plan.ts` or `animals-desk.tsx`; the Sell tab is a gate, minerals and a cull-quote list (`animals-desk.tsx:2116-2129`) |
| Graded-carcass settlement at price per lb | partial | partial | partial | Generic `sell-livestock` verb, `manage_livestock action:sell` with `head` (`action-catalog.ts:512-522`); receipt is generic (`action-dialog.tsx:1043-1110`) |
| Heat / water / pen-condition warnings | partial | partial | partial | Feedlot heat-window alerts (`observe-alerts.ts:1748-1774`), water-frozen and heat rows; no pen-condition meter or mud note on the Batch panel |
| Withdrawal blocks slaughter with days | partial | partial | partial | Withdrawal clocks (`herd-plan.ts:409`, `animals-desk.tsx:963-...`) and sale gate (`herd-plan.ts:786-...`); raw remedy strings can leak (`sale-gate-banner.tsx:116-127`) |
| Manure from the pen visible and usable | no | no | partial | Catalog lists `manure` as a product (`animals.json`); no pen-scoped manure action in the curated catalog |
| Empty state with price/head and 180-day note | no | n/a | n/a | Generic "No herds on the farm yet." (`animals-desk.tsx:3261-3263`); the specific feedlot empty text is absent |

## Gaps

- **No phase arc.** `rationReadout` publishes a `phase` string (`herd-plan.ts:1517`), but the herd page renders only a ration completeness ring and missing list (`animals-desk.tsx:609-660`). There is no connected Starter→Grower→Finisher strip and no gap warning, so a broken sequence cannot be seen before it costs gain.
- **Grade forecast is explicitly unimplemented in the UI.** `BatchPanel` renders `NotPublished` for "Grade forecast and finish curve" with the reason "the herd observation publishes no grade schedule; the sale quote on the Sell tab is the priced read" (`animals-desk.tsx:1380-1383`). The prompt's A/B/C forecast with factor explanation has no data source.
- **No daily gain or FCR.** `herd-plan.ts` has no gain/FCR readout; the Batch panel shows `avgWeightKg`, `readyForMarket`, `productUnits`, `feedDaysRemaining`, `waterDaysRemaining` (`animals-desk.tsx:1344-1368`). Weekly gain journal lines therefore cannot be produced by this view.
- **No facility capacity/compliance picker.** `buy_livestock` exposes `housing` as two options, `Confined (default)` and `Range` (`action-fields.ts:607-612`), and the shop card shows only a free-text `housing` string from the catalog (`observation.ts:5988`). No capacity or compliance character is shown before purchase.
- **Head bounds are shop-only.** The catalog advertises `0-60` (`animals.json`), but the form field is `min: 1, step: 1, integer, defaultValue: 1` with the hint "Housing capacity caps the sale" (`action-fields.ts:598-606`). A player can type 61 and learn the cap from a rejection, not from a bounded stepper.
- **Placement/sale previews are generic.** "The deal" shows whatever summary lines the engine supplies (`action-dialog.tsx:752-785`); there is no projected finish date or grade band marked "estimate until settlement".
- **The sale gate can show a raw tool name.** `SaleGateBanner` renders `Next step: ${block.remedy}` when no matching action resolves (`sale-gate-banner.tsx:116-127`), and `herd-plan.ts` remedies include strings such as `manage_livestock action:standstill_status`. This violates the no-raw-tool-name criterion.
- **Manure is a catalog product, not a pen action.** The curated catalog has `spread-manure`-style verbs elsewhere but no pen-scoped manure entry tied to the feedlot herd (`action-catalog.ts` animal group).
- **Suggestions are generic.** `suggestions.ts` has no feedlot "pen ready to finish" suggestion; the closest livestock logic is a withdrawal block (`suggestions.ts:231-256`).

## Proposed UX

One Pen surface, built on the existing herd page - no new desk. Reuse **farm map** tile, **HerdPage** tabs, **RationCard**, **SaleGateBanner**, **plan queue**, **suggestions**, **Records/Journal**, **action dialog** with preview/receipt, and the **crew panel**.

- **Pen tile**: `Feedlot · 40 head · 512 kg avg · day 96 of 180 · Finisher` with a heat badge and a ration chip. Keep it one tile; add avg kg, days on feed and phase to `extras` (`farm-board.tsx:219-227`).
- **Pen header**: species label, head, average kg, days on feed of 180, phase chip, daily gain, FCR, health and heat badge. Numbers are tabular, unit-labelled and derived from published fields only; missing reads "not reported", never zero.
- **Phase strip**: three connected steps, Starter → Grower → Finisher, current step filled, a warning icon with a plain penalty sentence on a gap. Clicking a step opens a `Review phases` card explaining the gain cost before it compounds.
- **Feed tab**: ration builder with required grain + hay, a silage substitute slot, water demand, and a live "expected daily gain" **estimate** that drops when the mix is wrong; show `substituteOnly` and `missing` from `rationReadout` (`herd-plan.ts:1528-1531`). Grass-only states the grade cap while the mix is built.
- **Home tab**: facility card with capacity and a plain-language compliance character, stocking-density bar, pen-condition meter and mud/heat note. `Confined` / `Range` is a picker with capacity shown inline, bounded head stepper `0-60` defaulting to free capacity (`action-fields.ts:598-606` needs bounds per species).
- **Finish curve**: 380→650 kg with a projected market date and a "sell window" band, labelled estimate, with a text summary and data table for accessibility.
- **Sell tab**: grade forecast A/B/C with the factors that push it up or down, carcass weight estimate, price per lb, and a `sell now / hold one week` card comparing feed cost against gain. The sale dialog shows cash before → after, feed cost to date and the grade band marked "estimate until settlement".
- **Receipt**: an in-dialog ticket - carcass weight, grade stamp, price per lb, and the grade explanation ("grass-only ration capped the grade", "heat stress cost 12 kg") - with `Re-place pen` as the next action; also posts to the journal.
- **Empty state**: "Pen empty. Placing up to 60 feeder cattle costs X¢/head and takes about 180 days to finish."
- **Crew**: pen cleaning, feeding, health checks and manure as work orders with coverage and uncovered cost in the crew panel (`work-orders-desk.tsx`); no new desk.

## Data and server needs

- Publish the phase sequence and gap penalty on the herd observation; `rationReadout.phase` exists (`herd-plan.ts:1517`) but not the strip or the penalty reason.
- Publish daily gain, FCR, placement weight, target weight and a grade forecast band with factors; the current observation has none (`animals-desk.tsx:1380-1383` is the honest "not published").
- Publish facility capacity and a plain-language compliance character, and bound `head` per species in `action-fields.ts:598-606`.
- Expose a projected finish date and sell-window band as labelled estimates, and a graded-carcass quote with per-lb price and grade explanation at settlement.
- Pair every sale-gate remedy with a plain label in the UI (`sale-gate-banner.tsx:116-127`) so no raw `manage_livestock action:...` string reaches a player.
- Redaction/privacy: no buyer id without a name; grade band is an estimate until settlement; projections never enter NAV.

## Accessibility

- Keyboard path map → pen → tabs → dialog; tab roving already uses arrows/Home/End (`animals-desk.tsx:1961-1979`), and the sale dialog traps focus and returns it on close.
- Phase and grade use text plus icons, never colour alone; the pen tile's accessible name states head/kg/phase.
- Weights and prices use tabular numerals with units and locale formatting (`action-fields.ts:71-73` unit detection pattern).
- The finish curve needs a text summary and data-table view (`evidence-card.tsx:662-727` table pattern is a good model).
- Reduced motion removes the pen-fill animation (`global.css` reduced-motion block); the grade stamp is static.
- 360 px: phase strip and curve fall back to a one-column list plus the text summary; ticket rows and steppers are 44 px targets.
- Axe clean for serious/critical on the pen screen and sale dialog; phase steps named by visible words (Starter, Grower, Finisher), not codes.

## Player mental model and learnability

- **Prerequisites:** the student knows a pen holds a fixed head count and that cattle are sold by weight and grade.
- **Likely misconception:** more grain always means faster gain. The ration needs hay and a broken phase sequence is penalised, so the strip must show the gap and its cost.
- **First success:** place a pen, complete the starter ration and watch daily gain post at the first week boundary.
- **Teaching order:** facility choice → three-phase sequence → ration completion → heat/water care → graded sale.
- **Safe practice:** the guided chain `Place → Reach finisher → Sell a graded carcass` on one pen before a second pen or contract buyers appear.

## Usability risks

- **Skipping a phase** - prevention: connected steps with a gap warning (`herd-plan.ts:1517` is unused today); recovery: `Review phases` explains the penalty before it compounds.
- **Running a grass-only ration** - prevention: the feed tab states the grade cap while mixing; recovery: the sale forecast shows the lower grade and the fix.
- **Trusting the grade forecast** - prevention: label A/B/C as an estimate separate from settlement; recovery: the settlement card explains what moved the grade.
- **Losing the placement form on a capacity refusal** - prevention: bound head in the form (`action-fields.ts:598-606`); recovery: keep entries and name the pen in the error.
- **A disabled "Sell pen" with no reason on its face** - prevention: the button carries withdrawal days / empty / no buyer; recovery: the reason links to withdrawal or the buyer picker. The existing banner can leak a raw remedy (`sale-gate-banner.tsx:116-127`).
- **Projected carcass value read as settled money** - prevention: "estimate" tag with dotted underline; recovery: settlement reconciles estimate and actual.

## Emotional experience and pacing

- **Before:** optimism with a 180-day runway ahead.
- **During:** tuning tension - ration, heat, mud, and sell-now versus hold-one-week.
- **After:** payoff or a lesson; the grade explanation keeps a lower grade instructive rather than shaming.
- **Peak and ending:** the carcass settlement must feel like the sum of 180 days, not a dice roll.
- **Feeling to remove:** the flatness of an ungraded `sell-livestock` receipt (`action-catalog.ts:512-522`).

## Juice and feedback moments

Guided Farm default level 2, milestones 3; decision surfaces level 1 (UX_LENS mode table).

- **Phase advance** (level 2): the strip fills the next step and the ration card updates; reduced motion: instant fill; sound: none.
- **Weekly gain in the journal** (level 0): a quiet table row with kg and FCR; reduced motion: same; sound: none.
- **Pen settlement** (level 3): carcass weight, grade stamp and price per lb assemble into a ticket while cash rolls; reduced motion: final ticket with a highlight; sound: gavel thump, opt-in with visual twin.

## Open questions

- Does the sell-now vs hold-one-week card change student behaviour, or do they always wait?
- How much of the 180 days should be time-compressed before the loop feels like a grind?
- Is a mediocre grade with a clear cause more instructive for a first pen than a high grade?

## Acceptance criteria

- [ ] A student can place, feed, finish and sell a pen without reading JSON or a tool name.
- [ ] Placement and sale have a preview and confirmation; the sale shows grade, weight and price.
- [ ] The carcass settlement lands in the journal/inbox and is inspectable.
- [ ] The three-phase sequence and any gap penalty are visible as player concepts.
- [ ] Facility capacity and its compliance character are shown before purchase.
- [ ] A grass-only ration warns that grade will be capped before commitment.
- [ ] Heat and water problems surface before gain collapses.
- [ ] Withdrawal blocks slaughter and states the remaining days.
- [ ] Two pens can be compared and a second finishing cycle is possible.
- [ ] Manure from the pen is visible and usable.
- [ ] Every number is bounded, unit-labelled and defaulted; projections are labelled estimates until settlement.
- [ ] The dialogs show cash before → after and the one consequence that matters before commitment.
- [ ] The settlement ends on an in-dialog ticket with grade, weight, price and explanation, and also posts to the journal.
- [ ] Facility and buyer are pickers showing capacity and compliance character, never raw ids.
- [ ] A test would fail if the grade-forecast `NotPublished` row were removed without a real forecast, or if the phase-gap penalty stopped showing.

## Core dependencies (out of scope)

- Growth, FCR, phase gain penalties, heat response and mortality are engine calibration.
- Carcass grading rules and buyer prices are engine/catalog truth.
- Facility compliance categories (CFO thresholds) are engine rules; the UI translates them to plain language.
- THI weather and storm/power events come from environmental systems; the UI displays the signal.
