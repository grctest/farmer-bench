# Feedlot pen - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/animals-04-feedlot-cattle.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a feedlot herd has a card, a tabbed Herd page and generic ration, health and sale forms, but the 180-day finish arc, the three-phase strip, the grade forecast and the finish curve are entirely absent from the dashboard.

## What the prompt asks for

- The finish as a visible arc: placement weight, phase sequence, daily gain, target weight and carcass grade.
- Grade taught as earned: grain-plus-hay finishing, steady water, pen conditions and health raise it; grass-only lowers it.
- The phase sequence as a player concept, with a gain penalty shown when starter/grower/finisher has a gap.
- One satisfying graded settlement at price per lb.
- Welfare and compliance visible: heat, mud, pen cleaning, withdrawal before slaughter.
- A Pen card and Pen detail screen with header (head, average kg, days on feed of 180, phase, gain, FCR, health, heat).
- A phase strip, facility card with capacity and a plain-words CFO note, stocking density, pen condition, mud/heat note.
- A ration builder (grain + hay required, silage substitute), water demand and a live "expected daily gain" estimate.
- A finish curve 380 -> 650 kg with a projected market date and sell-window band.
- A Sell view with an A/B/C grade forecast and factors, carcass weight estimate, price per lb and a sell-now vs hold-one-week card.
- An empty state with per-head cost and the 180-day timeline.
- Pre-harm warnings, a mandatory grade explanation at settlement, chores/automation coverage and AI cockpit reasoning.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Place feeder cattle with per-head price and pen facility | partial | partial | partial | `shop-dialog.tsx:114-123`; `action-catalog.ts:207-213`; `livestock.ts:115-160` housing confined/range, no CFO note |
| Pen header: head, kg, days on feed, phase, gain, FCR, health, heat | partial | partial | no | Herd card `animals-desk.tsx:937-994`; weight in Production card `695-699`; no days on feed, phase, gain or FCR |
| Phase strip with gap warning and gain penalty | no | no | no | Phase helpers only in the engine (`livestock-ration.ts:145-162`) |
| Facility capacity, density, pen condition, mud/heat | partial | partial | partial | Housing gauges `animals-desk.tsx:879-889,999-1034`; `heatDanger`/`thi` observed (`observe.ts:1276-1278`) but unsurfaced; no pen condition or mud |
| Ration builder with required components and gain estimate | partial | partial | partial | Generic feed form `action-catalog.ts:214-223`; fields documented `livestock.ts:92`; no expected-gain readout |
| Water demand and gap consequence | partial | partial | partial | Water action `action-catalog.ts:224-233`; reserve meters `herd-plan.ts:371-420` |
| Clean pen | partial | partial | partial | `husbandry-bedding` `action-catalog.ts:383-392`; no pen-condition meter |
| Treat/vet with pre-slaughter withdrawal | partial | partial | partial | Treat `action-catalog.ts:234-243`; sale block `herd-plan.ts:625-651`; `animals-desk.tsx:299-313` |
| Graded settlement at price per lb | partial | partial | partial | Generic sell `action-catalog.ts:282-291`; beef grade ladder `livestock-processing.ts:279-345`; `get_cull_quote` `quotes.ts:427` |
| Finish curve and sell window | no | no | no | Only the current `avgWeightKg` number is shown |
| Grade forecast with factors | no | no | no | Grade is computed at settlement only; no forecast surface |
| Sell-now vs hold-one-week compare | no | no | no | Nothing compares feed cost against gain |
| Manure visible and usable | partial | partial | no | `manure-desk.tsx:187-469` |
| Empty state with cost and 180-day timeline | partial | no | no | Herd board says only "No herds on the farm yet." (`animals-desk.tsx:935`) |
| Warnings and persistent error cards | partial | partial | no | `suggestions.ts:222-258`; journal alerts `journal-panel.tsx:55-60` |
| Chores, auto feeder/scraper coverage | partial | partial | no | `workforce-panel.tsx:36-147`; no automation assets in `TurnContext` |
| AI placement/sale reasoning with grade outcome | no | partial | partial | Domain buckets `decision-trace.ts:25-41`; transcript tool names `protocol.ts:270-277` |
| Tutorial: place -> finisher -> sell | partial | no | no | `tutorial.ts:70-107` |

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

## Gaps

- No phase strip: `cattlePhaseForAgeDays` and `cattlePhaseGainFactor` (`livestock-ration.ts:145-162`) are engine-only; the herd page has no phase row at all (`animals-desk.tsx:687-751`).
- No finish curve: `avgWeightKg` is a single Production-card number (`herd-plan.ts:332-341`), while the market weight (650 kg) and market-ready derivation live in `livestock-cohorts.ts:1535-1552`.
- No grade forecast or explanation: the beef grade ladder is in `livestock-processing.ts:279-345` and `get_cull_quote` in `quotes.ts:427`, but the Sell tab only lists linked records (`animals-desk.tsx:730-744`).
- No days-on-feed clock: `HerdObservation` exposes `daysSinceBirth` (`observe.ts:1254-1267`) but no days on feed, so "day 84 of 180" cannot be rendered without a new projection.
- No sell-now/hold compare: nothing on the client reads daily gain or feed cost, and no read-only projection exposes them.
- Facility compliance character is absent: housing shows only capacity (`animals-desk.tsx:999-1034`); there is no CFO/non-CFO plain-words note.
- Pen condition, mud and ventilation have no view; heat is only an alert word on the map (`farm-board.tsx:101-116`).
- The empty state has no placement cost or 180-day expectation (`animals-desk.tsx:934-935`).
- AI visibility is domain-level tool names with error counts (`decision-trace.ts:25-41`); no grade outcome per decision.

## Proposed UX

- **Pen card (herd board):** "Feedlot · 48 head · 512 kg · day 84 of 180 · Finisher", a heat badge with text and a health band.
- **Pen header:** head, average kg, days on feed of 180, phase chip, daily gain, FCR, health, heat band; each number carries its unit.
- **Phase strip:** Starter -> Grower -> Finisher as three connected steps; the current step filled; a gap shows a warning icon and the gain penalty ("sequence broken: gain x0.8").
- **Home:** facility card (capacity, stocking density bar, a plain-words CFO note, pen condition meter, mud/heat note), a Clean pen action with a preview.
- **Feed:** ration builder with grain and hay required, a silage-substitute slot, water demand, and a live "expected daily gain" line that visibly drops when the mix is wrong; a grass-only warning states the grade cap before commit.
- **Finish curve:** a weight chart from 380 to 650 kg with the pen dot, the projected market date, the sell-window band and a text summary.
- **Sell:** a grade forecast card (A/B/C) with the factors that push it up or down, carcass weight estimate labelled an estimate, price per lb, and a "Sell now / Hold one week" card showing feed cost versus expected gain.
- **Settlement:** a ticket with carcass weight, grade, price per lb and net, plus a mandatory "why this grade" expander ("grass-only ration capped the grade", "heat stress cost 12 kg").
- **Empty state:** "Pen empty. Placing up to 60 feeder cattle costs X¢/head and takes about 180 days to finish." with a Place feeders primary.
- **Flow:** notice the pen strip -> set the ration and phase -> check the finish curve weekly -> open Sell -> compare now vs hold -> confirm with the estimate labelled -> read the settlement and the grade explanation -> re-place the pen.

## Data and server needs

- Add `daysOnFeed` (or `daysSincePlacement`) to `HerdObservation`/`HerdDetailView` (`observe.ts:1254-1382`); today only `daysSinceBirth` exists.
- Expose the phase readout and expected gain as engine projections (phase boundaries and gain factors are engine truth, `livestock-ration.ts:145-162`), not client-side guesses.
- Expose a read-only grade forecast and carcass estimate from the same engine helpers that grade the sale (`livestock-processing.ts:279-345`), clearly marked as an estimate until settlement.
- Provide `get_cull_quote` (`quotes.ts:427`) as a quote card before the sale form.
- Surface `nutrition.readyForMarket` (`observe-alerts.ts:3670-3675`) and `capacityHead` (`observe.ts:1339-1341`) in the typed herd view.
- Type `TurnContext.herds` (`protocol.ts:1200`) and add a `GET /api/sessions/:sessionId/herds/:herdId` route or a herd-detail map in `SessionDetail` (`protocol.ts:1250-1254`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) with placement cost, feed per day, projected finish date and grade band.
- Record settlement results in `SessionDetail.inbox` instead of the localStorage-only journal (`language.ts:78-152`); keep `redactSeeds` (`observation.ts:1028`).

## Accessibility

- Keyboard path: pen card -> tabs (arrow/Home/End already supported, `animals-desk.tsx:608-626`) -> action dialog with focus trap (`action-dialog.tsx:64`); the sale dialog returns focus on close.
- Phase and grade use text plus icon, never color alone.
- Weights and prices use tabular figures with units and locale formatting; the weight curve has a text summary and data-table toggle.
- Reduced motion removes the pen-fill animation; no flashing on mortality or heat events.
- Glossary chips for CFO, FCR, carcass grade and withdrawal (`glossary.ts:149-172`).

## Player mental model and learnability

- **Prerequisites:** a pen holds a fixed head count and cattle are sold by weight and grade.
- **Likely misconception:** more grain always means faster gain. The ration needs hay, and a broken phase sequence is penalized, so the phase strip must show the gap and its cost.
- **First success:** place a pen of feeders, complete the starter ration and watch daily gain post at the first week boundary.
- **Teaching order:** pen facility choice, the three-phase sequence, ration completion, heat and water care, then the graded sale.
- **Safe practice:** the guided chain "Place -> Reach finisher -> Sell a graded carcass" on one pen before a second pen or contract buyers appear.

## Usability risks

- **Skipping a phase** - prevention: the phase strip shows connected steps and a warning icon on a gap; recovery: "Review phases" explains the gain penalty before it compounds.
- **Running a grass-only ration** - prevention: the Feed tab states the grade cap while the mix is built; recovery: the sale forecast shows the lower grade and the fix.
- **Trusting the grade forecast** - prevention: the A/B/C forecast is labelled an estimate and kept visually separate from the settlement; recovery: the settlement explains what moved the grade.
- **Losing the placement form on a capacity refusal** - prevention: capacity is checked inline from `housingHeadroom` (`entity-choices.ts:178-195`); recovery: every entry is kept and the error names the pen.

## Emotional experience and pacing

- **Before:** optimism with a 180-day runway ahead.
- **During:** tuning tension - ration, heat, mud, and the sell-now versus hold-one-week card.
- **After:** payoff or a lesson; the grade explanation keeps a lower grade instructive rather than shaming.
- **Peak and ending:** the carcass settlement is both peak and ending; it must feel like the sum of 180 days, not a dice roll.

## Juice and feedback moments

- **Phase advance** (level 2): the strip fills the next step and the ration card updates; reduced motion: instant fill; sound: none.
- **Weekly gain in the journal** (level 0): a quiet table row with kg and FCR; reduced motion: same; sound: none.
- **Pen settlement** (level 3): carcass weight, grade stamp and price per lb assemble into a ticket while cash rolls to the settled value; reduced motion: final ticket with a highlight; sound: a gavel thump, opt-in.

## Open questions

- Does the sell-now versus hold-one-week card actually change student behavior, or do they always wait?
- How much of the 180 days should be time-compressed before the loop feels like a grind?
- Which is more instructive for a first pen: a mediocre grade with a clear cause, or a high grade?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The three-phase sequence and any gap penalty are visible as player concepts.
- [ ] Facility capacity and its compliance character are shown before purchase.
- [ ] A grass-only ration warns that grade will be capped before commit.
- [ ] Heat and water problems surface before gain collapses.
- [ ] Withdrawal keeps slaughter blocked and states the remaining days.
- [ ] Two pens can be compared and a second finishing cycle is possible.
- [ ] Pen manure is visible and usable.

## Core dependencies (out of scope)

- Growth, FCR, phase gain penalties, heat response and mortality are engine calibration.
- Carcass grading rules and buyer prices are engine/catalog truth.
- Facility compliance categories (CFO thresholds) are engine rules; the UI translates them to plain language.
- THI weather and storm/power events come from environmental systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-05-livestock-and-wildlife.md`):
  - complete herd projection
  - shop species cards
  - herd standstill/withdrawal
- **Still open** (this report's own Gaps):
  - No phase strip: `cattlePhaseForAgeDays` and `cattlePhaseGainFactor` (`livestock-ration.ts:145-162`) are engine-only; the herd page has no phase row at all (`animals-desk.tsx:687-751`). - still open
  - No finish curve: `avgWeightKg` is a single Production-card number (`herd-plan.ts:332-341`), while the market weight (650 kg) and market-ready derivation live in `livestock-cohorts.ts:1535-1552`. - still open
  - No grade forecast or explanation: the beef grade ladder is in `livestock-processing.ts:279-345` and `get_cull_quote` in `quotes.ts:427`, but the Sell tab only lists linked records (`animals-desk.tsx:730-744`). - still open
  - No days-on-feed clock: `HerdObservation` exposes `daysSinceBirth` (`observe.ts:1254-1267`) but no days on feed, so "day 84 of 180" cannot be rendered without a new projection. - still open
  - No sell-now/hold compare: nothing on the client reads daily gain or feed cost, and no read-only projection exposes them. - still open
  - Facility compliance character is absent: housing shows only capacity (`animals-desk.tsx:999-1034`); there is no CFO/non-CFO plain-words note. - still open
  - Pen condition, mud and ventilation have no view; heat is only an alert word on the map (`farm-board.tsx:101-116`). - still open
  - The empty state has no placement cost or 180-day expectation (`animals-desk.tsx:934-935`). - still open
  - AI visibility is domain-level tool names with error counts (`decision-trace.ts:25-41`); no grade outcome per decision. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
