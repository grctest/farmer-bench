# Broiler batch - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/animals-02-broiler.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - placement, feeding and the sale gate exist for a broiler flock, but the batch itself has almost no surface: no age/weight/phase strip, no FCR or mortality, no growth curve, no phase stepper and no Sell verb on the bird's own Sell tab. Relative to the previous report, the Farmstead herd card now also carries welfare and product extras, and the herd page has a poultry Lifecycle tab that lists batch phase and bird count, but none of the old gaps is closed. Newly noted this run: broiler tabs are Home/Feed/Eggs/Health/Lifecycle/Sell/History with no Batch tab (`herd-plan.ts:1049-1056`), `poultryNextActions` is published on the wire and never rendered (`protocol.ts:4762`; `observation.ts:6153`), the Sell tab renders the same sale gate twice (`animals-desk.tsx:1998-2002,2118-2122`), and the gate's standstill/quarantine remedy resolves to the first available `manage_livestock` action rather than a standstill action (`herd-plan.ts:869,878`; `sale-gate-banner.tsx:59-65`).

## What the prompt asks for

- Make the batch feel like one living unit with a clear age, weight, feed-conversion and health story.
- Teach phase feeding: the right ration at the right age, and why an abrupt switch costs gain.
- Make the one-shot sale legible: no value accrues daily; the batch is worth money only when sold at the right weight.
- Reward brooder warmth, water, bedding and biosecurity; punish neglect visibly.
- Keep the cycle repeatable: a second batch starts right after the first.
- A Poultry card with a batch strip (age, weight, phase, FCR), a Batch detail screen and a "book a sale" suggestion.
- A header with chicks remaining, day N of ~63, average kg, phase chip, FCR, mortality and health meter; Home, Feed, Growth, Health and Sell panels; an empty-state card with the per-chick cost and the nine-week timeline.
- Placement and sale previews with cash before -> after, a graded sale receipt and "Start the next batch".
- Accessibility: phase names in text, tabular kg and FCR, a chart text summary, reduced motion, 360 px wrap and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place a batch with a bounded head count and per-chick price | partial | yes | yes | `buy-livestock` `action-catalog.ts:384-390`; head min 1 default 1 `action-fields.ts:598-606`; engine minimum 1 `livestock.ts:120-123`; the species band appears only in the shop `shop-dialog.tsx:350-363` (`300-2,500/batch`, `animals.json:23-40`); price, cost and cash-after in "The deal" `action-summary.ts:230-274` |
| Poultry card with a batch strip (age, weight, phase, FCR) | no | n/a | n/a | the Farmstead herd card shows head, health band, species, welfare band, product units and calving day only `farm-board.tsx:206-290`; `HerdTile` carries no batch fields `view-model.ts:75-93` |
| Batch detail screen | partial | partial | partial | `HerdPage` `animals-desk.tsx:1888-2141`; poultry tabs `herd-plan.ts:1049-1056`; the closest surface is the Lifecycle tab `animals-desk.tsx:1037-1077` |
| Header: day N of ~63, average kg, phase chip, FCR, mortality, health | no | no | no | `SpeciesHeader` `animals-desk.tsx:779-803` shows only egg/flock badges `herd-plan.ts:1827-1853`; average weight appears only in the Home production card `herd-plan.ts:460-469`, `animals-desk.tsx:2054-2058`; no phase chip, FCR or mortality is rendered (phase exists only on the ration readout, `protocol.ts:3777-3800`) |
| Brooder warmth and bedding | partial | partial | partial | warmth is a `microclimate` argument `registry-livestock.ts:3614`, `registry-livestock-husbandry.ts:1191-1299`, but `brooderTempC` is absent from the observation (no match in `observe-alerts.ts` / `observe-views.ts`); bedding-stale alert on the herd card `farm-board.tsx:198-204`; bedding age from care rows `animals-desk.tsx:2263-2266` |
| Phase stepper and wrong-phase warning | no | no | partial | `RationView.phase` exists `protocol.ts:3777-3800` and is parsed at `herd-plan.ts:1517` but never rendered; `RationCard` shows only completeness and the post-hoc switch clock `animals-desk.tsx:567-666`; phase windows `livestock-ration.ts:100-133`; wrong-phase gain penalty `livestock-husbandry.ts:316-333`; a phase readout is returned by `get_herd_status` `foundation.ts:709-711` |
| Growth curve, target band, days to target | no | no | no | not published - the Batch panel says so `animals-desk.tsx:1380-1383` - and poultry has no Batch tab `herd-plan.ts:1049-1056`; the engine owns the 3.5 kg / 63-day curve `livestock-growth.ts:50-61` |
| FCR, daily gain, days on feed | no | no | no | no frontend readout; the curve carries FCR `livestock-growth.ts:26-30,58` |
| Sell batch at graded live weight | partial | yes | partial | sale gate `herd-plan.ts:855-918`; the Sell tab holds the gate, minerals and a linked-record list but no Sell button `animals-desk.tsx:2116-2129`; `sell-livestock` `action-catalog.ts:512-522`; `process-livestock` `1191-1197`; the herd card slices verbs to three `animals-desk.tsx:2190-2196` |
| Compare sell now vs wait | no | no | no | no card or line; the Sell tab has no compare block `animals-desk.tsx:2116-2129` |
| Withdrawal blocks the sale with days remaining | yes | yes | yes | gate `herd-plan.ts:881-891`; banner `sale-gate-banner.tsx:69-133`; treatment clocks `animals-desk.tsx:963-976` |
| Never show a rising daily asset value | yes | yes | yes | the herd page shows kg/head, not value `herd-plan.ts:460-469`, `animals-desk.tsx:1935-1945`; no "worth today" herd figure exists in the frontend |
| Heat, water and bedding problems surface before loss | partial | partial | partial | alerts `animals-desk.tsx:1831-1851`; reserve meters `527-565`; heat/cold flags `entity-choices.ts:107-108`; poultry has no Grazing tab, so THI has no home `herd-plan.ts:1049-1056` |
| Empty state with per-chick cost and the nine-week timeline | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:3261-3263` |
| Start the next batch | partial | yes | partial | `Do another` on the receipt `action-dialog.tsx:1127-1131`; no batch empty state or "Start next batch" |
| Manure visible and usable | partial | yes | no | the Manure desk exists; the batch page links nothing to it |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- (still open) Phase is invisible to the player. `RationView.phase` is published (`protocol.ts:3777-3800`) and parsed (`herd-plan.ts:1517`), but `RationCard` renders no phase chip, no age boundary and no stepper (`animals-desk.tsx:567-666`). The only phase readout is the `get_herd_status` result (`foundation.ts:709-711`), shown generically if the player opens "Check a herd"; the wrong-phase gain penalty (`livestock-husbandry.ts:316-333`) is never explained before it applies.
- (still open) No FCR, daily gain, days on feed or mortality count in the frontend; the observation publishes none of them (`observe-views.ts:4081-4159`, `observe-alerts.ts:4197-4239`), though the curve owns FCR and the 63-day market age (`livestock-growth.ts:50-61`) and the welfare projection computes mortality (`livestock-welfare.ts:316-369`).
- (still open) No broiler batch tab: `speciesModule` gives poultry `home/feed/eggs/health/lifecycle/sell/history` (`herd-plan.ts:1049-1056`), while `BatchPanel` - the only weight/readiness surface - is wired to feedlot alone (`herd-plan.ts:1091-1097`; `animals-desk.tsx:1341-1386`, `2108-2109`).
- (still open) Placement uses head min 1, default 1 (`action-fields.ts:598-606`) against the species band "300-2,500/batch" (`animals.json:23-40`); the per-chick price and running total appear in "The deal" (`action-summary.ts:230-274`), not beside the count.
- (still open) The Sell tab has no Sell batch button (`animals-desk.tsx:2116-2129`), and the herd card slices all verbs to three (`animals-desk.tsx:2190-2196`), so selling depends on which verbs sort first.
- (still open) The empty state is generic, with no per-chick cost or nine-week timeline (`animals-desk.tsx:3261-3263`).
- (still open) No market-weight target band, no "value is realized at sale" explainer and no compare-now-vs-wait; the Batch panel (where it exists) lists weight, readiness, product units, feed days and water days only (`animals-desk.tsx:1341-1386`).
- (new) A broiler gets a layer-shaped Eggs tab and no Batch/Growth tab; `EggPanel` even says a broiler flock publishes an egg-lay readout (`animals-desk.tsx:978-1035`), because `observe-alerts.ts:4240-4262` publishes the same block for layer and broiler.
- (new) `poultryNextActions` is built engine-side (`poultry.ts:1060-1136`) and published (`protocol.ts:4762`; `observation.ts:6000-6002,6153`), but no frontend component reads it - there is no "approaching market weight - book a sale" chip.
- (new) The sale gate is rendered twice on the Sell tab: once above the tabs (`animals-desk.tsx:1998-2002`) and again inside it (`2118-2122`).
- (new) The gate's standstill/quarantine remedy is the string `manage_livestock action:standstill_status` (`herd-plan.ts:869,878`), but `SaleGateBanner` matches remedies by tool name only (`sale-gate-banner.tsx:59-65`), so the button binds to the first available `manage_livestock` action - typically "Feed a herd" (`action-catalog.ts:391-400`) - not a standstill action, which does not exist in the guided catalog at all.
- (new) The herd-page tab buttons are `px-2 py-1 text-xs` with no 44 px minimum (`animals-desk.tsx:2025`), and no global rule raises them (`global.css` has no 44 px rule).

## Proposed UX

- Batch tile: "Broilers · 300 head · day 21 · 0.9 kg · starter" with a heat or water alert; one tile, one line, no new panel.
- Batch header: species label, day N of ~63, average kg, phase chip, FCR, mortality and health band, each with a unit and a text label; the phase chip shows the boundary ("starter until day 21, 3 days left").
- Feed tab: a three-step phase stepper (Starter <= 21 d, Grower <= 42 d, Finisher) with the active step `aria-current="step"`, the ration kg and water demand beneath it, and a wrong-phase warning that states the 40% gain cut before the player feeds.
- Growth tab (reuse the Batch shell): a weight curve with the batch dot, the 3.5 kg target band and a "days to target" estimate labelled as an estimate; the text summary is always present ("day 45: 2.4 kg, on track for day 63").
- Sell tab: the "value is realized at sale" explainer, the gate once, a grade/live-weight/price quote marked "estimate until graded", and a compare card ("sell now" vs "wait 7 days: +kg weight value vs +feed cost").
- Sale dialog: cash before -> after and the weight/grade it assumes, then a receipt with the settlement line and "Start the next batch".
- Empty state: "No batch in the brooder. Placing a batch costs X¢/chick and takes about nine weeks to market."
- Brooder card: warmth gauge in °C against the day-based target, bedding condition and water status; the warmth control is the `microclimate` action, not a raw argument.
- Withdrawal and heat are chips on the header and cards in the inbox, never toasts.

## Data and server needs

- Publish age, average weight, phase, FCR, daily gain, mortality and days to market on the herd observation; the curve already exists (`livestock-growth.ts:47-135`) and `get_herd_status` already returns the phase readout (`foundation.ts:709-711`).
- Publish `brooderTempC` and its target band on the herd row; it is persisted and assessed (`livestock-husbandry.ts:444-449`, `livestock-ration.ts:651-676`) but absent from the observation.
- Publish the mortality count from the welfare projection (`livestock-welfare.ts:316-369`) so the batch header can show it.
- Carry the species head band and per-head price into the placement form from `LivestockSpeciesView` (`protocol.ts:3970-3982`, populated at `observation.ts:5980-5999`).
- Publish a graded sale quote for poultry meat with the weight it assumes, and keep the settlement on the receipt.
- Surface `poultryNextActions` (`protocol.ts:4762`) in the batch card or inbox.
- Publish the HPAI control-zone miles with the standstill, as the engine already computes them (`livestock-reportable.ts:230-248`).

## Accessibility

- Phase names are text plus icon, never colour alone; the stepper uses `aria-current="step"`.
- kg, FCR and price per lb use tabular figures with units; a missing weight reads "no check-in today", never 0 kg.
- The growth chart needs a text summary and a data-table alternative; the summary is the primary read at 360 px.
- The sale dialog traps focus (`action-dialog.tsx:166`) and should return focus to Sell and the next-batch button.
- Reduced motion disables `fb-rise` and other animations (`global.css:216-236`); the weight ticker ends on the settled value.
- 360 px: the herd tab row already wraps (`animals-desk.tsx:2007`), but the tab buttons are below the 44 px touch minimum (`2025`).
- The sale control is named "Sell batch", matching its visible label, never a tool id.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch has a head count, an age and a weight, and that animals are sold rather than continuously cashed out.
- **Likely misconception:** the batch is worth more every day it grows. The header must show weight and feed cost without a rising "worth today" figure, and the Sell tab must say value is realized at sale.
- **First success:** place one 300-bird batch, keep the brooder warm for a week, and watch average weight climb on the curve.
- **Teaching order:** placing and brooder care, phase feeding, health and withdrawal, then the market-weight sale.
- **Safe practice:** the empty-state card states the per-chick cost and the nine-week timeline before the first placement; the starter batch is the low-stakes tutorial.

## Usability risks

- **Switching ration phase late** - prevention: the stepper shows the active phase and its age boundary; recovery: the 40% gain cut is previewed and the switch can be deferred.
- **Selling under withdrawal** - prevention: the Sell tab states days remaining on its face; recovery: the withdrawal chip links to the treatment log (`animals-desk.tsx:963-976`).
- **Reading the sale quote as a promise** - prevention: the quote is labelled an estimate until the graded settlement posts; recovery: the journal places estimate beside actual.
- **A missing weight on a no-check-in day read as 0 kg** - prevention: keep the last observed weight with its date and say "no check-in today"; recovery: a weekly weigh action is one click away.
- **A blocked sale that simply disappears** - prevention: keep the sale verb disabled with the block reason; recovery: the "Sale blocked" badge names the cause (`animals-desk.tsx:3107-3115`), but today the verb is filtered out entirely (`2190-2196`).
- **Trusting the gate remedy button** - prevention: remedy buttons carry the exact action; recovery: fix the remedy lookup before shipping (`sale-gate-banner.tsx:59-65`).

## Emotional experience and pacing

- **Before:** ownership and a little anxiety about 300 tiny chicks.
- **During:** a steady caretaking rhythm - warmth, water, bedding, weekly weight check-ins - with multi-day sleep available (`day-clock.tsx:128-199`) and a critical-event interrupt.
- **After:** satisfaction at a graded sale, or a sober lesson when heat or disease cut the batch.
- **Peak and ending:** the final weighing and sale settlement is both peak and ending; the empty brooder with "Start the next batch" is the closing beat, and mortality gets a quiet acknowledgment, not a celebration.

## Juice and feedback moments

- **Phase change** (level 2): the stepper advances and the ration icon swaps with the daily kg updated; reduced motion: instant chip swap with the new totals; sound: none.
- **Weight check-in** (level 1): the growth dot nudges along the curve inside the target band; reduced motion: numeric update only; sound: none.
- **Batch sale** (level 3): the payout counts up to the exact cents, the grade stamp lands and the cash line posts; reduced motion: final values with a highlight; sound: soft stamp, opt-in.

## Open questions

- Is a nine-week batch too long for a first livestock lesson, or does the weekly rhythm hold attention?
- Should heat and mortality alerts interrupt the player or wait in the inbox?
- Which mistake ends more first batches - wrong-phase feed or a missed withdrawal - and does the UI rank them the same way?

## Acceptance criteria

- [ ] A student can place, feed, care for and sell a batch without reading JSON or a tool name.
- [ ] Placement, ration switches and sale have a preview and confirmation.
- [ ] The sale and payout appear in the journal/inbox and are inspectable.
- [ ] The UI never shows unrealized daily value for a growing batch as if it were cash or NAV.
- [ ] The active ration phase and the phase boundaries are visible, with a warning for wrong-phase feeding.
- [ ] A mid-cycle ration switch shows the transition penalty before it is applied.
- [ ] Heat, water and bedding problems surface before the batch is lost.
- [ ] Withdrawal blocks the Sell action and gives the days remaining.
- [ ] The sale quote shows grade, live weight and price per lb, and no control can override them.
- [ ] Manure from the batch is visible and usable by the farm.
- [ ] After sale, the next batch can start from the empty state in two clicks.
- [ ] Every number (head count, kg, FCR, price per lb) is bounded, unit-labelled and defaulted where safe; the sale estimate is marked estimate until the graded settlement posts.
- [ ] The sale dialog shows cash before -> after and the grade/weight it is based on before the player commits.
- [ ] Confirming a sale ends on an in-dialog receipt with the settlement line and a "Start next batch" action.
- [ ] No engine id, JSON or raw tool name appears on the batch screen; pen and buyer are pickers with human labels.
- [ ] A test would fail if a rising "worth today" figure ever appeared for the live batch or if withdrawal stopped blocking the sale.

## Core dependencies (out of scope)

- Growth curves, FCR, mortality, heat coefficients and the exact phase boundaries are engine calibration.
- Carcass grading and the live/processing buyer gates are engine/catalog truth; the UI displays the settled grade and price.
- HPAI natural draw and control-zone rules are engine rules surfaced as events.
- Market prices for meat chickens and feed are catalog values; UI renders them.
