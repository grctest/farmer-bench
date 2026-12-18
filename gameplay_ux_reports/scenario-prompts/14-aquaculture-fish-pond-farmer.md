# Aquaculture / fish-pond farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Animals desk already renders a fish-pond card with acres, fingerlings, health, survival, oxygen, disease pressure, structure condition, ration, persisted grade, in-season dates, days past maturity, late-harvest mortality estimate, a grow-out progress bar, "X day(s) to grow-out" and the water required today in litres, and it prefill-links `stock_fish_pond`, `manage_fish_pond` and `harvest_fish_pond` actions (`src/_astro/src/components/game/animals-desk.tsx:1488-1640`). The wire type `PondView` even distinguishes a persisted grade from a settlement input (`src/_elysia/app/src/protocol.ts:3117-3143`). What is absent is the cycle's *doing*: no build/stock/care/harvest/sell dialogs with receipts, no 120-day growth timeline with a weight-estimate band, no provisional-price badge or lien guard, no sale ticket naming the lot actually consumed, no second-cycle restock flow, and the pond id is shown verbatim as the card label.

## What the prompt asks for

- See the pond: status, days in cycle, survival, water state, fish weight estimate, feed used, harvest readiness and next enabling action.
- Build honestly: choose an owned field with enough acres, see capital cost and structure posting, and know capacity before stocking.
- Stock and care: stock fingerlings within the per-acre cap, feed and maintain water, and recover from cash shortfall or a bad pond id.
- Survive the 120-day growth window with mortality, health and seasonal effects where care choices matter and idling is visible.
- Harvest cleanly: book the work, meet crew and capacity, and see surviving fish, grade and lot.
- Sell honestly: read the ticket, consume exactly the sold lot, and see the lien guard and provisional price for what they are.
- Repeat the cycle: restock after harvest and close a second cycle with pond NAV and cash reconciled.
- A Ponds card on the farmstead map and a Pond screen with Water, Stock, Feed, Harvest, Sell and History tabs, plus a 120-day growth timeline, suggestion cards and journal/inbox results.
- Pickers with acres and cycle day beside names, a per-acre stocking cap shown live ("4,000 of 6,000 allowed"), feed bounded by stock on hand, sale quantity bounded by lot pounds, and a harvest date picker disabling immature dates with a reason.
- Stocking/harvest/sale dialogs ending in receipts naming fingerlings stocked, surviving fish, pounds, grade, lot consumed and net.
- Warnings for low oxygen, warm water, low survival, feed out, crew short, immaturity and lien; weight is an estimate band and price is badged provisional everywhere.
- 360 px single-column tabs with the growth timeline as a text list of weeks, 44 px targets, axe-clean, 8th-grade copy and unit-labelled bounded quantities.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through a read-only card, generic records or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond card with acres, fingerlings, health, survival | yes | partial | no | `PondCard` rows and progress bar (`src/_astro/src/components/game/animals-desk.tsx:1509-1628`) |
| Water state (oxygen, disease, water L today) | yes | no | no | Oxygen/disease rows and water required today (`src/_astro/src/components/game/animals-desk.tsx:1518-1541`, `:1630-1637`) |
| Grade and settlement flag | yes | no | no | Persisted grade and `gradeSettlementInput` chip (`src/_astro/src/components/game/animals-desk.tsx:1548-1556`, `src/_elysia/app/src/protocol.ts:3140-3142`) |
| 120-day growth timeline with weight estimate | partial | no | no | Grow-out progress bar with target days; no weight band (`src/_astro/src/components/game/animals-desk.tsx:1618-1628`) |
| Harvest readiness and late-harvest mortality | yes | no | no | "harvest ready" chip, days remaining and estimated mortality (`src/_astro/src/components/game/animals-desk.tsx:1606-1616`, `:1586-1591`) |
| Build pond with owned-field/capital/capacity preview | no | partial | no | Field/pond pickers exist generically; no build preview |
| Stocking per-acre cap shown live | no | no | no | No cap field is published (`src/_elysia/app/src/protocol.ts:3117-3143`); `FINGERLING_CAP_EXCEEDED` is copy only (`src/_astro/src/game/language.ts:364`) |
| Stock / care / harvest dialogs with receipts | no | partial | no | Actions are prefilled and opened generically (`src/_astro/src/components/game/animals-desk.tsx:1597-1603`); `ReceiptStage` is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`) |
| Crew/capacity work-order state | partial | partial | no | Work-order status board and scheduler (`src/_astro/src/components/game/work-orders-desk.tsx:231-284`) |
| Sale ticket with provisional price and lien guard | partial | partial | no | Grain wizard marks estimates and defers grade/fees (`src/_astro/src/components/game/grain-sale-wizard.tsx:161`, `:247-250`); no provisional badge or lien block for fish |
| Lot actually consumed named | no | no | no | No fish sale ticket projection exists |
| Second cycle / restock / NAV reconciliation | no | no | no | No pond history or NAV slice |
| Empty state | partial | no | no | Pond card is omitted when no ponds exist (`src/_astro/src/components/game/animals-desk.tsx:3342-3343`) |

## Gaps

- No dedicated Ponds map card or Pond screen with the six named tabs; everything lives in one `PondCard` inside the Animals desk (`src/_astro/src/components/game/animals-desk.tsx:3342-3343`).
- The card's primary label is `pond.id` in `font-mono` (`src/_astro/src/components/game/animals-desk.tsx:1605`), a raw id on a player surface.
- No per-acre cap, fingerling count cap or feed-on-hand bound is published (`src/_elysia/app/src/protocol.ts:3117-3143`), so stocking cannot be previewed against the cap.
- No build preview naming owned/unoccupied field, capital cost and capacity; no pond NAV slice.
- No fish weight estimate band; the prompt's key "estimate vs harvest reality" lesson has no surface.
- No harvest work-order card with crew requirement and a maturity-gated date picker; a generic work-order board shows status but not the pond gate.
- No sale ticket naming the lot consumed, provisional price badge or lien guard; the sale would open a generic form.
- No stocking/harvest/sale receipts with fingerlings, surviving pounds, grade, lot and net; `ReceiptStage` is generic (`src/_astro/src/components/game/action-dialog.tsx:1043-1082`).
- No 120-day timeline text list or "what is happening this week" narrative, so the quiet window can look empty.
- No `not measured` rule for an absent oxygen reading; the row is simply omitted (`src/_astro/src/components/game/animals-desk.tsx:1518-1529`).

## Proposed UX

- Add a **Ponds card** on the farmstead map and a **Pond screen** with Water, Stock, Feed, Harvest, Sell and History tabs using `workspace-tabs.tsx`, with the existing `PondCard` as the header summary.
- **Build**: field picker of owned, unoccupied fields with acres beside the name, capital and structure cost, capacity and cash before → after; confirm through the shared action dialog.
- **Stock**: fingerling count bounded by the per-acre cap shown live ("4,000 of 6,000 allowed"), feed bounded by stock on hand and one-time-per-cycle copy. Preview shows cap, cost and cash before → after; the receipt names fingerlings stocked and cycle day.
- **Water/Feed**: today's oxygen, temperature, clarity and inlet state with a trend line plus text summary, a care action and a "not measured" chip when no probe reading exists; feed reserves shown with the last reading's date.
- **Growth**: a 120-day timeline as a text list of weeks with the current day marked, survival band and a clearly labelled weight estimate band; each quiet week names what is happening (growing, mortality risk, water care) and offers a care action or a skip-to-next-event control that does not hide mortality risk.
- **Harvest**: maturity day, crew requirement and capacity; a date picker disables immature dates with the reason on the disabled day. The work-order card shows queued/active/complete with the reason when it cannot run; the receipt names surviving fish, pounds, grade and lot.
- **Sell**: lot list with a persistent "provisional price" badge, lien guard visible before the attempt and an itemized ticket naming the lot actually consumed and its pounds. Mark which lines are final after settlement.
- **History/second cycle**: dated cycles with survival, pounds, feed cost, grade and NAV; `Restock` starts the next cycle after harvest. Suggestions surface "Pond water is low - check the inlet" and "Harvest crew short - 2 of 4 assigned".
- No new desk beyond the Pond screen; Shop, plan queue, work orders, Records, suggestions, inbox and the shared action dialog are reused.

## Data and server needs

- Extend `PondView` (`src/_elysia/app/src/protocol.ts:3117-3143`) with per-acre cap, current feed stock, water temperature/clarity/inlet state, a weight estimate band, a cycle id and a `not measured` flag for oxygen.
- Publish a build preview: field ownership/occupancy, capital and structure cost, capacity and the NAV it creates.
- Publish a harvest work-order view with crew requirement, capacity, maturity gate, queued/active/complete status and the reason when it cannot run.
- Publish a fish sale ticket with the exact lot consumed, pounds, provisional price badge, fee lines, lien state and a settled flag per line.
- Publish a dated pond history with survival, pounds, feed cost, grade and NAV for a second-cycle close-out.
- Redaction: pond and lot ids are internal; surface human names with acres, cycle day or pounds. The provisional marker must come from the engine, never inferred by the UI.

## Accessibility

- Full keyboard path: map → Ponds card → pond → tabs → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- No colour-only water or readiness: each chip has an icon and a word; `gradeSettlementInput` is a text chip, not a colour cue (`src/_astro/src/components/game/animals-desk.tsx:1613-1616`).
- Units everywhere: acres, fingerlings, lb, days in cycle, $/lb and ppm oxygen; the growth timeline and water trend have text summaries and table toggles.
- Reduced motion removes water shimmer and count-ups; numbers are final (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy for fingerling, stocking density, survival, harvest order, provisional price and lien via the glossary.
- At 360 px the Pond tabs stay one column and the 120-day timeline becomes a text list of weeks with the current day marked; tabs and care controls are 44 px targets, and water-quality chips' accessible names match their visible labels.

## Player mental model and learnability

- **Prerequisites:** fish need clean water and feed; they grow over time and some die; a pond lives on a field; a buyer grades a lot.
- **Likely misconception:** fish grow automatically to a fixed size and the price is final. Show survival and a weight estimate band, and badge the sale price provisional.
- **First success:** stocking a pond and watching the first week's survival hold.
- **Teaching order:** build → stock → water care → feed → read growth → harvest → sell → restock.
- **Safe practice:** practice mode with a small pond; harvest previewed; sale cancellable before confirm.

## Usability risks

- **The weight estimate is read as the harvest weight** - prevention: labelled band on the growth tab; recovery: the harvest result shows actual pounds and grade.
- **The provisional price is read as settled** - prevention: persistent badge on pond and ticket; recovery: the settled ticket marks final lines.
- **Days in the cycle look idle** - prevention: the timeline names what happens each week; recovery: a care action or skip-to-next-event control.
- **A sell order is assumed to sell the picked lot** - prevention: the ticket names the lot actually consumed and its pounds; recovery: history shows lot and quantity for every sale.
- **Trust risk - the harvest work order is booked but never runs** - prevention: queued/active/complete with reason; recovery: crew assignment or reschedule (`src/_astro/src/components/game/work-orders-desk.tsx:231-284`).
- **"Harvest" is disabled with an invisible reason** - prevention: the greyed button says "Not mature - day 84 of 120" or "Crew short - 2 of 4 assigned" on its face; recovery: the growth tab or scheduler carries the enabling action.
- **A missing oxygen reading reads as safe water** - prevention: "not measured" instead of a green 0 ppm or full bar; recovery: Water tab offers the care action and the last reading with its date.

## Emotional experience and pacing

- **Before:** quiet anticipation - a pond is a long promise.
- **During:** attentive calm, with a hot week or a low-oxygen morning raising the pulse.
- **After:** relief and pride at harvest; a lesson when survival was poor.
- **Peak and ending:** the harvest morning is the peak; the pond close-out is the ending - survival, pounds, feed cost and grade. Remove emptiness: the growth window must always show a reason to check in.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings ripple across the pond card and the cycle day starts; reduced motion: static count; sound: a soft splash, opt-in.
- **Harvest morning** (level 3): the net count settles into pounds and the lot card appears; reduced motion: final numbers; sound: a net and water swell, opt-in.
- **First fish sale** (level 2): ticket lines settle and the net counts to the final value; reduced motion: final ticket; sound: a coin settle, opt-in.
- **Low oxygen warning** (level 2): a calm amber card with the reading and care action; reduced motion: static card; sound: one low note, opt-in.
- Decision surfaces stay at level 1; no celebration plays over the stock or sale form.

## Open questions

- Is one pond enough for a whole season, or does the cycle need a second pond to keep a year busy?
- How much water chemistry should the player manage - three readings or one "water health" band?
- Should fish be sold only at harvest, or can they be sold live at partial weight?
- How should the game teach a 120-day wait without a skip that hides mortality risk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building requires an owned, unoccupied field and shows capital and capacity.
- [ ] Stocking respects the per-acre cap and is one-time per cycle.
- [ ] The growth timeline shows day, survival and a clearly labelled weight estimate.
- [ ] Harvest requires the work order, crew and maturity gate and mints one lot.
- [ ] The sale ticket names the lot consumed and marks the price provisional; the lien guard is visible before the attempt.
- [ ] A second cycle can be stocked after harvest and NAV holds both pond and lot.
- [ ] No raw tool name, JSON or pond/lot id appears on a player surface; pickers show human names with acres, cycle day or pounds.
- [ ] Stocking, feed and sale quantities are bounded, unit-labelled and defaulted; the weight estimate is a band and the price is badged provisional.
- [ ] The stock, harvest and sale dialogs show current state next to the choice and the full deal before commitment, ending in an in-dialog receipt.
- [ ] The Pond screen is axe-clean at 360 px with no horizontal overflow; a test names the lot consumed and the maturity/crew/work-order gate.

## Core dependencies (out of scope)

- Growth over 120 days, survival, health and grade are engine models; the UI displays their outputs.
- The provisional fish price, product catalog and lien rules are catalog/engine truth; the UI labels provisional values.
- Harvest work-order creation and scheduling are engine rules; the UI shows queue state and the reason when it cannot run.
- If the engine cannot bind a sale to a specific lot, the ticket shows the engine's actual consumed quantity and an honest note instead of a UI assumption.
