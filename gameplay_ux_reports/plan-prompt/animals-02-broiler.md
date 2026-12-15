# Broiler batch - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-02-broiler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a broiler flock lives on the shared herd page with a ration switch warning and a sale gate, but the batch has no phase stepper, no FCR or growth curve, no sale verb on its own tab, and a generic empty state.

## What the prompt asks for

- Make the batch feel like one living unit with a clear age, weight, feed-conversion and health story.
- Teach phase feeding: the right ration at the right age, and why an abrupt switch costs gain.
- Make the one-shot sale legible: no value accrues daily; the batch is worth money only when sold at the right weight.
- Reward brooder warmth, water, bedding and biosecurity; punish neglect visibly.
- Keep the cycle repeatable: a second batch starts right after the first.
- A Poultry card with a batch strip (age, weight, phase, FCR), a Batch detail screen and a market-weight suggestion.
- Phase stepper, growth chart with a target band, health and withdrawal, and a sell tab with a "value is realized at sale" explainer and a compare-now-vs-wait card.
- Placement and sale previews with cash before -> after, a graded sale receipt and a "Start the next batch" action.
- Accessibility: phase names in text, tabular kg and FCR, a chart text summary, reduced motion, 360 px wrap and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place a batch with a bounded head count and price | partial | yes | yes | `buy-livestock` `action-catalog.ts:380-386`; head min 1 default 1 `action-fields.ts:577-585`; price/cost/cash lines `action-summary.ts:227-272` |
| Batch strip on the map | no | n/a | n/a | herd tile shows head, health band, species only `farm-board.tsx:205-291` |
| Batch detail screen | partial | partial | partial | `HerdPage` `animals-desk.tsx:1780-2033`; the Batch tab is wired to feedlot only `herd-plan.ts:1089-1096` |
| Header: day N, kg, phase, FCR, mortality | no | no | no | avg weight only in the production card `herd-plan.ts:458-467`; no phase, FCR or mortality anywhere in `src/_astro/src` |
| Brooder warmth and bedding | partial | partial | partial | bedding badge `animals-desk.tsx:2155-2159`; heat/cold flags `entity-choices.ts:106-107`; no warmth gauge |
| Phase stepper and wrong-phase warning | no | no | no | `ration.phase` parsed `herd-plan.ts:1514` and never rendered; switch warning shown only after the fact `animals-desk.tsx:544-556` |
| Growth curve, target band, days to target | no | no | no | explicitly not published `animals-desk.tsx:1279-1282` |
| Sell batch at graded live weight | partial | yes | partial | sale gate `herd-plan.ts:853-916`; no Sell button on the tab `animals-desk.tsx:2008-2021` |
| Compare sell now vs wait | no | no | no | no line for it in the batch panel `animals-desk.tsx:1240-1285` |
| Withdrawal blocks sale | yes | yes | yes | `SaleGateBanner` `sale-gate-banner.tsx:35-99`; treatment clocks `animals-desk.tsx:862-875` |
| Never show a rising daily asset value | yes | yes | yes | the herd page shows product units and weight only, no "worth today" (`herd-plan.ts:150-154,458-467`) |
| Heat, water, wrong-phase warnings | partial | partial | partial | alerts block `animals-desk.tsx:1723-1743`; reserve meters `animals-desk.tsx:424-462` |
| Empty state with per-chick cost and timeline | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:2945-2946` |
| Start the next batch | partial | yes | partial | `Do another` on the receipt `action-dialog.tsx:974-978`; no batch empty state |
| Manure visible and usable | partial | yes | no | Manure desk exists; no link from the batch page |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- Phase is invisible: `RationReadout.phase` is read (`herd-plan.ts:1514`) but `RationCard` renders no phase chip and no age boundary (`animals-desk.tsx:464-563`). The only feedback is the post-commit "production dips for N more day(s)" card (`animals-desk.tsx:544-556`).
- No FCR, daily gain or days-on-feed readout exists in the frontend, though the engine owns a broiler curve with 3.5 kg market weight, 63 days to market and 1.8 FCR (`livestock-growth.ts:51-62`).
- The Batch tab is a feedlot-only tab (`herd-plan.ts:1089-1096`), so a broiler never sees `BatchPanel` even though `avgWeightKg` and `readyForMarket` are published for every herd (`observe-alerts.ts:4234-4240`).
- Placement uses head min 1 default 1 (`action-fields.ts:577-585`) instead of the species band ("300-2,500/batch", `animals.json:26`); the per-chick price appears only in "The deal" summary, not beside the count.
- The Sell tab has no Sell batch button (`animals-desk.tsx:2008-2021`); sale verbs are sliced to three on the board card (`animals-desk.tsx:2082-2088`).
- The empty state is generic, with no per-chick cost or nine-week timeline.
- No mortality count, no market-weight target band and no "value is realized at sale" explainer; the batch panel only lists weight, readiness, feed days and water days (`animals-desk.tsx:1240-1285`).

## Proposed UX

- Batch tile on the map: "Broilers · 300 head · day 21 · 0.9 kg · starter" with a heat or water alert; one tile, one line, no new panel.
- Batch header: species label, day N of ~63, average kg, phase chip, FCR, mortality count and health band, each with a unit and a text label.
- Feed tab: a three-step phase stepper (Starter <= 21 d, Grower <= 42 d, Finisher) with the active step filled, the age boundary printed, and the ration kg and water demand under it. Switching shows the 7-day transition penalty and its expected gain loss before the button.
- Growth tab (reuse the Batch tab): a weight curve with the batch dot, the 3.5 kg target band and a "days to target" estimate labelled as an estimate. Text summary always present ("day 45: 2.4 kg, on track for day 63").
- Sell tab: the "value is realized at sale" explainer, the sale gate, a grade/weight/price quote marked "estimate until graded", and a compare card ("sell now" vs "wait 7 days: +kg feed cost, +kg weight value").
- Sale dialog: cash before -> after, the weight and grade it assumes, then a receipt with the settlement line and "Start the next batch".
- Empty state: "No batch in the brooder. Placing a batch costs X¢/chick and takes about nine weeks to market."
- Withdrawal and heat are chips on the header and cards in the inbox, never toasts.

## Data and server needs

- Publish phase, days on feed, average weight, FCR, daily gain, mortality and days to market on the herd observation; the curve and FCR already exist engine-side (`livestock-growth.ts:48-135`).
- Wire the Batch tab for broiler (and swine) in `speciesModule`, not only feedlot (`herd-plan.ts:1045-1147`).
- Carry the species head band and per-head price into the placement form from `LivestockSpeciesView` (`protocol.ts:3461-3473`, populated at `observation.ts:4977-4995`).
- Publish a graded sale quote for poultry meat with the weight it assumes, and keep the settlement on the receipt.
- Publish the ration phase boundary or age band so the stepper can warn before a switch.
- Keep `poultryNextActions` visible in the batch header (`protocol.ts:4183`).

## Accessibility

- Phase names are text plus icon, never colour alone; the stepper uses `aria-current="step"`.
- kg, FCR and price per lb use tabular figures with units; a missing weight reads "no check-in today", never 0 kg.
- The growth chart needs a text summary and a data-table alternative, and the summary is the primary read at 360 px.
- The sale dialog already traps focus (`action-dialog.tsx:137`); the receipt returns focus to Sell and the next-batch button.
- Reduced motion disables `fb-rise` (`global.css:216-236`); the weight ticker ends on the settled value.
- 360 px: the stepper and quote table wrap to one column; steppers and sliders stay 44 px tall.
- The sale control is named "Sell batch", matching the visible label, never a tool id.

## Player mental model and learnability

- **Prerequisites:** the student knows a batch has a head count, an age and a weight, and that animals are sold rather than continuously cashed out.
- **Likely misconception:** the batch is worth more every day it grows. The header must show weight and feed cost without a rising "worth today" figure, and the Sell tab must say value is realized at sale.
- **First success:** place one 300-bird batch, keep the brooder warm for a week, and watch average weight climb on the curve.
- **Teaching order:** placing and brooder care, phase feeding, health and withdrawal, then the market-weight sale.
- **Safe practice:** the empty-state card states the per-chick cost and the nine-week timeline before the first placement; the starter batch is the low-stakes tutorial.

## Usability risks

- **Switching ration phase late** - prevention: the stepper shows the active phase and its age boundary; recovery: the 7-day transition penalty is previewed and the switch can be deferred.
- **Selling under withdrawal** - prevention: the Sell tab is disabled with days remaining on its face; recovery: the withdrawal card links to the treatment log.
- **Reading the sale quote as a promise** - prevention: the quote is labelled an estimate until the graded settlement posts; recovery: the journal places estimate beside actual.
- **A missing weight on a no-check-in day read as 0 kg** - prevention: keep the last observed weight with its date and say "no check-in today"; recovery: a weekly weigh action is one click away.
- **The phase boundary arriving overnight** - prevention: the header says "starter until day 21, 3 days left"; recovery: the feed tab offers the switch with the penalty preview.

## Emotional experience and pacing

- **Before:** ownership and a little anxiety about 300 tiny chicks.
- **During:** a steady caretaking rhythm - warmth, water, bedding, weekly weight check-ins - with multi-day sleep available (`day-clock.tsx:122-150`) and a critical-event interrupt.
- **After:** satisfaction at a graded sale, or a sober lesson when heat or disease cut the batch.
- **Peak and ending:** the final weighing and settlement is both peak and ending; the empty brooder with "Start the next batch" is the closing beat, and mortality gets a quiet acknowledgment, not a celebration.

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
- [ ] The active ration phase and its boundaries are visible, with a wrong-phase warning.
- [ ] A mid-cycle ration switch shows the transition penalty before it is applied.
- [ ] Heat, water and bedding problems surface before the batch is lost.
- [ ] Withdrawal blocks the Sell action and gives the days remaining.
- [ ] The sale quote shows grade, live weight and price per lb, and no control overrides them.
- [ ] Manure from the batch is visible and usable.
- [ ] After sale, the next batch starts from the empty state in two clicks.
- [ ] Every number (head, kg, FCR, price per lb) is bounded, unit-labelled and defaulted where safe; the sale estimate is marked estimate until settlement.
- [ ] The sale dialog shows cash before -> after and the grade/weight it is based on before the player commits.
- [ ] Confirming a sale ends on an in-dialog receipt with the settlement line and "Start next batch".
- [ ] No engine id, JSON or raw tool name appears on the batch screen; pen and buyer are pickers with human labels.
- [ ] A test would fail if a rising "worth today" figure appeared for the live batch or if withdrawal stopped blocking the sale.

## Core dependencies (out of scope)

- Growth curves, FCR, mortality, heat coefficients and exact phase boundaries are engine calibration (`livestock-growth.ts`).
- Carcass grading and live/processing buyer gates are engine/catalog truth; the UI displays the settled grade and price.
- HPAI natural draw and control-zone rules are engine rules surfaced as events.
- Meat-chicken and feed prices are catalog values; the UI renders them.
