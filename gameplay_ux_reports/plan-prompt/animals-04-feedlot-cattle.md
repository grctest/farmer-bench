# Feedlot pen - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-04-feedlot-cattle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a feedlot pen gets a Batch tab with weight and market readiness plus a sale gate, but the phase arc, FCR, finish curve, grade forecast and the graded settlement ticket are all missing.

## What the prompt asks for

- Make the finish a visible arc: placement weight, phase sequence, daily gain, target weight and carcass grade.
- Teach that grade is earned: grain-plus-hay finishing, steady water, good pen conditions and health raise it; grass-only lowers it.
- Make the phase sequence a player concept: a gap between starter, grower and finisher shows a gain penalty instead of silently slowing growth.
- Make the sale a single satisfying settlement at a graded price per lb.
- Keep welfare and compliance visible: heat, mud, pen cleaning, withdrawal before slaughter.
- A Cattle pen card with head, average weight, days on feed and phase chip, a Pen detail screen and a "Pen ready to finish" suggestion.
- A phase strip, facility card with a plain-words CFO note, ration builder, finish curve 380 -> 650 kg with a sell window, and a grade forecast with its factors.
- Placement and sale previews with cash before -> after and a grade band marked estimate until settlement.
- A settlement ticket with carcass weight, grade stamp, price per lb and the grade explanation, plus "Re-place pen".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place feeders with head and price preview | partial | yes | yes | `buy-livestock` `action-catalog.ts:380-386`; head min 1 default 1 `action-fields.ts:577-585`; price lines `action-summary.ts:227-272` |
| Pen card with head, kg, days on feed, phase | no | n/a | n/a | herd tile shows head, health band, species `farm-board.tsx:205-291` |
| Pen detail screen | yes | yes | partial | `HerdPage` `animals-desk.tsx:1780-2033`; feedlot tabs `herd-plan.ts:1089-1096` |
| Pen header with kg, phase, ADG, FCR, heat | partial | partial | no | avg weight in Batch tab `animals-desk.tsx:1243-1245`; THI in Grazing 1657-1663; no ADG/FCR |
| Phase strip with gap warning | no | no | no | `ration.phase` parsed `herd-plan.ts:1514` and never rendered |
| Facility card with capacity and compliance | partial | partial | no | create-housing verb `action-catalog.ts:641-647`; capacity gauges `animals-desk.tsx:3070-3105`; no compliance character, no assign |
| Stocking density, pen condition, mud/heat | partial | partial | no | stocking card `animals-desk.tsx:2389-2459`; heat/cold flags `entity-choices.ts:106-107`; no pen condition or mud |
| Ration builder with required components and expected gain | partial | yes | partial | `RationCard` components/missing/bunk space `animals-desk.tsx:464-563`; components via "More arguments" `action-dialog.tsx:623-692`; no expected gain |
| Finish curve and sell window | no | no | no | explicitly not published `animals-desk.tsx:1279-1282` |
| Grade forecast with factors and compare hold | no | no | no | no grade band or hold comparison in `animals-desk.tsx:1240-1285` |
| Sell pen at graded settlement | partial | yes | partial | sale gate `herd-plan.ts:853-916`; no Sell button on the tab `animals-desk.tsx:2008-2021`; process verb `animal-care.ts:1136-1140` |
| Grass-only ration grade cap warning | no | no | no | no cap readout in `herd-plan.ts` or the pen UI |
| Withdrawal blocks slaughter | yes | yes | yes | `SaleGateBanner` `sale-gate-banner.tsx:35-99`; treatment clocks `animals-desk.tsx:862-875` |
| Grade explanation after settlement | partial | partial | partial | `OutcomeBanner` detail rows `outcome-banner.tsx:76-110`; no grade explanation |
| Manure visible and usable | partial | yes | no | Manure desk exists; no link from the pen page |
| Two pens compared | partial | partial | no | multiple herds render as cards `animals-desk.tsx:2941-3068`; no comparison |
| Empty state with cost and 180-day timeline | no | no | no | generic "No herds on the farm yet." `animals-desk.tsx:2945-2946` |

Legend: yes = the dashboard renders it end to end; partial = a value or shell exists but the player loop is incomplete; no = nothing reaches the screen.

## Gaps

- The Batch tab is the only pen-specific surface (`animals-desk.tsx:1240-1285`) and it admits it has no grade forecast or finish curve, no phase, no days on feed, no ADG and no FCR, although the engine owns the 380 -> 650 kg, 180-day, 1.5 kg/day, FCR 6 curve (`livestock-growth.ts:39-45,63-74`).
- Phase is never shown; `ration.phase` is parsed (`herd-plan.ts:1514`) but no pen component renders it, so a starter-grower-finisher gap cannot be seen or penalized in the UI.
- The pen facility is create-only (`action-catalog.ts:641-647`), and its display name embeds the raw id (`observation.ts:4970`); there is no assign/move verb and no CFO compliance character.
- No grade forecast, no grass-only cap warning, and no explanation of the settled grade. The settlement is whatever `OutcomeBanner` prints from result details (`outcome-banner.tsx:76-110`).
- No compare "sell now / hold one week" card, and no Sell pen button on the Sell tab (`animals-desk.tsx:2008-2021`).
- Pen condition and mud have no readout; only heat/cold flags and bedding state exist (`entity-choices.ts:106-107`, `animals-desk.tsx:2155-2159`).
- The ration components are free "More arguments" fields (`action-dialog.tsx:623-692`) rather than required slots with stock on hand.
- The empty state is generic, with no placement cost or 180-day expectation.

## Proposed UX

- Pen tile: "Feedlot · 48 head · 512 kg · day 96 · finisher" with a heat or ration alert; one tile.
- Pen header: head, average kg, days on feed of 180, phase chip, daily gain, FCR, health and heat, each with a unit.
- Phase strip: Starter -> Grower -> Finisher as three connected steps, the current one filled, and a warning icon with the gain penalty when the sequence has a gap. Tapping a step shows the age/weight boundary.
- Home tab: facility card (capacity, stocking density, pen condition, mud/heat note, CFO note in plain words) with a change-facility action.
- Feed tab: required grain + hay slots, a silage substitute slot, water demand and a live "expected daily gain" estimate that drops when the mix is wrong; stock on hand beside each slot.
- Finish tab (reuse Batch): weight curve 380 -> 650 kg, the projected market date, a sell-window band and a text summary.
- Sell tab: grade forecast A/B/C with the factors that push it up or down, carcass weight and price per lb marked estimate, the sale gate, and a compare card "sell now vs hold 7 days: +kg weight value vs +feed cost".
- Settlement: an in-dialog ticket with carcass weight, grade stamp, price per lb and the grade explanation ("grass-only ration capped the grade", "heat stress cost 12 kg"), then "Re-place pen".
- Empty state: "Pen empty. Placing up to 60 feeder cattle costs X¢/head and takes about 180 days to finish."

## Data and server needs

- Publish days on feed, phase, average daily gain, FCR, market-weight target and days to market on the herd observation; the curve and FCR are engine-side (`livestock-growth.ts:48-135`).
- Publish a grade band and its factors, clearly labelled an estimate until the carcass settlement; the settlement details should carry the grade explanation.
- Publish pen condition, mud and stocking density on the housing or herd row, and the facility compliance character on `HousingChoice` (`entity-choices.ts:155-176`).
- Add a pen assign/move verb, or a prefillable facility field on `manage_livestock`.
- Publish the species ration slot list so grain/hay/mineral can be required fields instead of free arguments.
- Expose the grass-only cap as a ration warning before commitment.
- Keep the carcass weight, grade and price per lb in the result details so the ticket can assemble them.

## Accessibility

- Phase and grade use text plus icons, never colour alone; each phase step is named "Starter", "Grower", "Finisher".
- Weights and prices use tabular figures with units and locale formatting; a missing weight reads "no weigh-in", never 0 kg.
- The weight curve has a text summary and a data-table view; the summary is primary at 360 px.
- The phase strip and finish curve fall back to a one-column list at 360 px with no horizontal overflow; ticket rows and steppers stay 44 px.
- The sale dialog traps focus (`action-dialog.tsx:137`) and must return it to Sell after the ticket.
- Reduced motion removes the pen-fill animation (`global.css:216-236`); the cash count-up ends on the settled value.
- Axe-clean with the sale dialog open; the sale control is named "Sell pen".

## Player mental model and learnability

- **Prerequisites:** the student knows a pen holds a fixed head count and that cattle are sold by weight and grade.
- **Likely misconception:** more grain always means faster gain. The ration needs hay, and a broken phase sequence is penalized, so the phase strip must show the gap and its cost.
- **First success:** place a pen of feeders, complete the starter ration, and watch daily gain post at the first week boundary.
- **Teaching order:** pen facility choice, the three-phase sequence, ration completion, heat and water care, then the graded sale.
- **Safe practice:** the guided chain "Place -> Reach finisher -> Sell a graded carcass" on one pen before a second pen or contract buyers appear.

## Usability risks

- **Skipping a phase** - prevention: the strip shows connected steps and a warning on a gap; recovery: "Review phases" explains the gain penalty before it compounds.
- **Running a grass-only ration** - prevention: the feed tab states the grade cap while the mix is built; recovery: the sale forecast shows the lower grade and the fix.
- **Trusting the grade forecast** - prevention: the A/B/C forecast is labelled an estimate and kept separate from the settlement; recovery: the ticket explains what moved the grade.
- **Losing the placement form on a capacity refusal** - prevention: capacity is checked inline; recovery: entries are kept and the error names the pen.
- **A disabled "Sell pen" with no reason** - prevention: the button carries the cause (withdrawal days, empty pen, no buyer) and the countdown; recovery: the reason links to the withdrawal list or buyer picker.
- **Reading the projected carcass value as settled money** - prevention: every projection is tagged "estimate" with a dotted underline; recovery: the settlement reconciles estimate and actual side by side.

## Emotional experience and pacing

- **Before:** optimism with a 180-day runway ahead.
- **During:** tuning tension - ration, heat, mud, and the sell-now versus hold-one-week card - with multi-day sleep and a critical interrupt available (`day-clock.tsx:122-150`).
- **After:** payoff or a lesson; the grade explanation keeps a lower grade instructive rather than shaming.
- **Peak and ending:** the carcass settlement is both peak and ending; it must feel like the sum of 180 days, not a dice roll.

## Juice and feedback moments

- **Phase advance** (level 2): the strip fills the next step and the ration card updates; reduced motion: instant fill; sound: none.
- **Weekly gain in the journal** (level 0): a quiet table row with kg and FCR; reduced motion: same; sound: none.
- **Pen settlement** (level 3): carcass weight, grade stamp and price per lb assemble into a ticket while cash rolls; reduced motion: final ticket with a highlight; sound: gavel thump, opt-in.

## Open questions

- Does the sell-now versus hold-one-week card change student behaviour, or do they always wait?
- How much of the 180 days should be time-compressed before the loop feels like a grind?
- Which is more instructive for a first pen: a mediocre grade with a clear cause, or a high grade?

## Acceptance criteria

- [ ] A student can place, feed, finish and sell a pen without reading JSON or a tool name.
- [ ] Placement and sale have a preview and confirmation; the sale shows grade, weight and price.
- [ ] The carcass settlement lands in the journal/inbox and is inspectable.
- [ ] The three-phase sequence and any gap penalty are visible as player concepts.
- [ ] Facility capacity and its compliance character are shown before purchase.
- [ ] A grass-only ration warns that the grade will be capped before the player commits.
- [ ] Heat and water problems surface before gain collapses.
- [ ] Withdrawal blocks slaughter and states the remaining days.
- [ ] Two pens can be compared and a second finishing cycle is possible.
- [ ] Manure from the pen is visible and usable.
- [ ] Every number (head, kg, price per lb, days on feed) is bounded, unit-labelled and defaulted; projections are labelled estimates until the carcass settlement.
- [ ] The placement and sale dialogs show cash before -> after and the one consequence that matters before commitment.
- [ ] The settlement ends on an in-dialog ticket with grade, weight, price per lb and the explanation, and also posts to the journal.
- [ ] Facility and buyer are pickers showing capacity and compliance character, never raw ids.
- [ ] A test would fail if a grass-only ration stopped capping the grade forecast or if the phase-gap penalty stopped showing.

## Core dependencies (out of scope)

- Growth, FCR, phase gain penalties, heat response and mortality are engine calibration.
- Carcass grading rules and buyer prices are engine/catalog truth.
- Facility compliance categories (CFO thresholds) are engine rules; the UI translates them to plain language.
- THI weather and storm/power events come from environmental systems.
