# Integrated two-enterprise farmer (cross-domain seams) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - both enterprises exist as real engine domains and the dashboard has herd, field, manure, apiary and market desks, but there is no Loop board, flow diagram, loop-health card, shared-capacity strip, feed-budget card or combined NAV panel that makes the seam between them visible.

## What the prompt asks for

- Orient across both domains: fields and herd or apiary, their deadlines, and shared capacity before starting.
- Close the shared input: hay or silage into the ration, or hives placed into the live pollination factor - not merely observed.
- Work the partner enterprise: feed, water, plant, spray and harvest while seeing which side is being starved.
- Return the flow: manure hauled, composted and applied to soil nutrients, or honey harvested and graded into a saleable lot - once, with no duplicate credit.
- Resolve competing work orders: scheduling, preemption, carry-over and overdue cancellation without losing either side's work.
- Sell both outputs: separate lots through their proper outlets without bypassing withdrawal, lien or quality gates.
- Reconcile the year: both domains valid, combined NAV, shared costs and a repeated seam cycle.
- A Loop board with two enterprise cards and a flow diagram, a shared-capacity strip, a loop-health card, dual sale tickets and a combined NAV panel; suggestion cards when one side runs short.
- Warnings for forage short, manure storage full, withdrawal active, pollination window narrow and one domain's order preempted.
- Never hide when a flow changed one side but not the other, or when an alert is a budget rather than measured consumption.
- Accessibility: a text equivalent for the diagram, word-based flow states, units, both cards readable without the diagram, reduced motion and 8th-grade explanations of head-day, ration, pollination factor and digestate.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two enterprise cards | partial | partial | no | `farm-board.tsx:132-148` tiles fields and herds; `animals-desk.tsx` has herd detail and `field-desk.tsx` field detail; no paired cards |
| Flow diagram with quantity and state | no | no | no | No component draws the seam; `view-model.ts:110-128` `FarmView` has no flows |
| Loop-health sentence | no | no | no | No loop model in the client |
| Shared hands, machine and cash strip | partial | partial | no | `protocol.ts:1200-1203` exposes workers and machines as separate arrays; no shared-capacity projection |
| Feed budget with head-days and days of cover | partial | partial | no | Reserve meters with an estimate note (`herd-plan.ts:371-397`) and `rationSummary` (`herd-plan.ts:557-565`), rendered at `animals-desk.tsx:573`; the engine budgets in head-days (`forage.ts:1590`) but the client has no head-day card |
| Nutrient ledger with one credit | partial | partial | partial | `nutrientPreview`, `setbackChecks` and `spreadWindow` (`manure-plan.ts:160-209`); the engine keeps one ledger (`manure-storage.ts:6`); the Manure desk previews one application, no running ledger |
| Dual sale tickets with combined cash | partial | partial | no | `SettlementTicketBoard` (`market-depth.tsx:397-457`); sales are one lot at a time in `market-desk.tsx`, with no combined line |
| Pollination placement persisted | no | partial | no | No hive placement verb in `action-catalog.ts`; the engine reads placement (`agronomy-field-weather.ts:4-21`, `bees.ts:700-715`); the Apiary channel is in `neighbours-desk.tsx:630-660`; a spray warning at `pest-triage-wizard.tsx:195-200` |
| Competing orders: winner, loser, resume | no | partial | no | No order-queue UI; paused-order fields exist in `observe.ts:3061-3067,3130-3160`; resume tools are generic |
| Warnings before harm | partial | partial | no | Generic `context.alerts`/`deadlines` in `journal-panel.tsx`; no seam-specific warning |
| Text equivalent for the diagram | no | no | no | No diagram exists to have an equivalent |

Legend: yes = the mode has a working surface for this requirement; partial = a generic or incomplete surface exists; no = nothing in that mode.

## Gaps

- There is no Loop board component. `farm-board.tsx` renders fields, herds and buildings as independent tiles, and `selected-entity.tsx` shows one entity at a time with no relationship to the other.
- No flow diagram and no loop-health model: the client has no arrow, quantity or state between two enterprises, and the apiary does not even appear on the map.
- No shared strip: `TurnContext` has workers, machines and cash in separate places (`protocol.ts:1200-1203`, `finance`), with no capacity projection.
- No feed-budget card with head-days and days of cover. `herd-plan.ts` shows reserve meters and ration facts, but not the herd's days of cover or a budget-versus-measured warning.
- No nutrient ledger: the manure wizard previews one application, but nothing accumulates manure in, applied, remaining and soil-pool change across the year.
- No dual sale tickets or combined cash line; sales are one lot at a time.
- No pollination placement surface: the Apiary channel lists market and contract facts in the Neighbours desk, and the only pollinator mention in field work is a spray warning.
- No order preemption view with winner, loser and resume path, even though the carryover observation publishes the paused orders.

## Proposed UX

- **Loop board (farm-map panel or Office tab "Loop"):** two enterprise cards side by side with a flow column between them.
- **Enterprise card:** title (Herd, Field or Apiary), stage and stress line, key number (head and health, hives and colony quality, field stage and moisture), next enabling action and a small state chip.
- **Flow diagram:** two nodes and two arrows. Each arrow carries a quantity and a word state: "Forage -> herd: 900 head-days, short" or "Bees -> crop: 12 hives, flowing". A text list beneath repeats every node, arrow, quantity and state.
- **Loop-health card:** one sentence with a cause and a horizon ("Forage is short by 300 head-days; the herd draws down reserves in 4 days") plus two buttons, "Plant forage" and "Buy forage".
- **Shared strip:** hands-hours, machine-hours and cash, each with used/free and a text total.
- **Feed budget card:** lot, head-days on hand, days of cover, ration evaluation, and the line "Alert says 4 days; measured consumption unavailable" when the engine cannot publish it.
- **Nutrient ledger:** manure in, applied, remaining and soil-pool change, with a "no second credit" note when the same manure is claimed twice.
- **Dual sale tickets:** one itemized ticket per enterprise and a combined cash line below.
- **Primary flow:** notice an imbalance -> open the Loop board -> choose the source or sink side -> preview the quantity moved, the effect on both sides, hours and cost -> confirm -> both cards update, one journal line per domain, and the ledger or inventory delta posts.
- **Empty state:** "One enterprise active. Adding the partner turns a farm into a loop."

## Data and server needs

- Add a typed `loop` projection to `TurnContext` (or a `desks.loop` slice): enterprise ids and kinds, flow arrows with quantity and state, shortage head-days, days of cover and next enabling action.
- Keep the herd tile projection (`view-model.ts:148-225`) and add the apiary and field sides so one card pair can read both domains.
- Project shared capacity for the strip and derive machine-hours from `machines` (`protocol.ts:1200-1203`).
- Add a `feedBudget` (lot id, head-days, days of cover, ration evaluation, basis `budget` or `measured`) and a `nutrientLedger` (in, applied, remaining, soilPoolDelta) projection.
- Type the `apiary` desk slice (`protocol.ts:936`) so hive placement and colony quality can be read by the loop card.
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for a feed or placement action with the effect on both sides and days of cover after; keep `redactSeeds` because herd and apiary figures are not seeds.

## Accessibility

- The loop diagram has a text equivalent listing nodes, arrows, quantities and states.
- No color-only flow state: short, blocked and flowing carry words.
- Units everywhere: head-days, tons, litres, kg N, dollars, with tabular figures.
- Both enterprise cards can be read in sequence without the diagram.
- Reduced motion stops the arrow animation; the quantity appears at once.
- Head-day, ration, pollination factor and digestate are explained on first use in the glossary.

## Player mental model and learnability

- **Prerequisites:** the two enterprises exchange something - feed, pollination, nutrients.
- **Likely misconception:** the two enterprises run independently and the loop is automatic. The flow diagram and the short/blocked states correct that: each arrow is work.
- **First success:** seeing one arrow actually change the other side - forage consumed by the herd, or hives raising crop quality.
- **Teaching order:** one enterprise, add the partner, feed or pollinate, return the flow, resolve contention, sell both.
- **Safe practice:** practice mode with a small herd and one field; a feed or placement can be changed before the day advances.

## Usability risks

- **The flow is assumed automatic** - prevention: each arrow shows its state and the action that moves it; recovery: the loop-health card names the missing side.
- **Manure is assumed free fertilizer** - prevention: the nutrient ledger shows what it adds and what it costs to haul; recovery: the soil report reconciles.
- **Bee placement is assumed to pay immediately** - prevention: the crop stage and window are on the card before placing; recovery: the pollination line shows zero until flowering.
- **Trust risk - a forage budget alert is read as measured consumption** - prevention: label it "budget" and show measured herd consumption beside it when available, otherwise "unavailable"; recovery: the feed log reconciles.

## Emotional experience and pacing

- **Before:** curiosity about how the two halves fit.
- **During:** balancing attention - both sides have needs and only some hours.
- **After:** pride when the loop closes; a lesson when one side was starved.
- **Peak and ending:** the peak is the first cycle where the herd's manure visibly feeds the crop that feeds the herd; the ending is the combined NAV. Remove the feeling that the second enterprise is a chore: make the seam the reward.

## Juice and feedback moments

- **Flow arrow completes** (level 2): the arrow fills and both node totals update; reduced motion: numbers change at once; sound: a soft connecting click, opt-in.
- **Pollination benefit posts** (level 2): the crop quality line lifts with the hive count named; reduced motion: final line; sound: a faint buzz, opt-in.
- **Both enterprises sell** (level 3): the two tickets settle in turn, then the combined cash line; reduced motion: final tickets; sound: two soft coins, opt-in.
- **Order preempted** (level 1): the loser card shows a waiting chip and the resume time; reduced motion: static; sound: none.

## Open questions

- Which pair teaches the seam best first: cattle and forage, or bees and crops?
- How much of the loop should be a diagram before it becomes decoration?
- Should a shared cost ever be allocated per enterprise, or is the farm-level line the honest lesson?
- Is a feed budget with no measured consumption better taught as "unavailable" or as a range?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Both domains stay valid through the year and advance in the canonical order.
- [ ] A shared input is consumed by the receiving domain, not merely displayed.
- [ ] Pollination placement persists and is read by crop quality or yield.
- [ ] Manure returns to one nutrient ledger with no duplicate credit.
- [ ] Competing orders show a winner, a loser and a resume path.
- [ ] Both outputs sell through their own outlets without lot cross-contamination.
- [ ] Combined NAV counts each enterprise's assets once.
- [ ] A budget alert is labeled as a budget, and measured consumption shows "unavailable" if the engine cannot publish it.

## Core dependencies (out of scope)

- Cross-domain state coexistence, canonical tick order and invariants are engine rules; the UI shows both domains' state.
- Forage production, ration evaluation, pollination factors and manure nutrient math are engine models; the UI displays their results.
- Shared scheduler capacity, preemption and carry-over are engine authority; the UI explains the decisions.
- Separate lot settlement, combined NAV and scoring are engine authority; the UI reconciles the tickets.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no Loop board component. `farm-board.tsx` renders fields, herds and buildings as independent tiles, and `selected-entity.tsx` shows one entity at a time with no relationship to the other.
  - No flow diagram and no loop-health model: the client has no arrow, quantity or state between two enterprises, and the apiary does not even appear on the map.
  - No shared strip: `TurnContext` has workers, machines and cash in separate places (`protocol.ts:1200-1203`, `finance`), with no capacity projection.
  - No feed-budget card with head-days and days of cover. `herd-plan.ts` shows reserve meters and ration facts, but not the herd's days of cover or a budget-versus-measured warning.
  - No nutrient ledger: the manure wizard previews one application, but nothing accumulates manure in, applied, remaining and soil-pool change across the year.
  - No dual sale tickets or combined cash line; sales are one lot at a time.
  - No pollination placement surface: the Apiary channel lists market and contract facts in the Neighbours desk, and the only pollinator mention in field work is a spray warning.
  - No order preemption view with winner, loser and resume path, even though the carryover observation publishes the paused orders.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
