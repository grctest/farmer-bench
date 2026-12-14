# Net metering and grid power - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/54-net-metering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** A Power & outage panel, outage alerts and a real metered-export settlement now exist, but there is no Utilities card, no electricity bill, no usage-by-activity view and no outage actions in the guided flow, and the prompt's central premise - that the farm cannot sell power at all - is out of date: `sell_power_export` is a canonical engine tool, so the honest-absence card would now be dishonest.

## What the prompt asks for

- Electricity as a visible operating cost with usage, price and an outage history.
- Power availability as a real constraint on irrigation, processing and automation.
- Report an outage and recover with consequences and costs.
- An honest answer about selling power back to the grid - with no fake button - and, if there is no path, an explainer pointing at what does earn money.
- A Utilities card with power status and this month's cost, an outage alert, the electricity expense line and a "Can I sell power?" help card.
- A usage panel with a chart by day and activity plus a table alternative, an outage card with actions, and an electricity bill.
- Manual: Farm > Utilities and Finance > Expenses. AI cockpit: the model's power checks, outage handling and any attempted export.
- Warnings naming what an outage stops and what generator fuel costs.
- Automation that depends on power shows paused - no power, and a calm empty state when there are no utility problems.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Utilities card: power state, draw, monthly cost | partial | partial | no | Power panel `power-panel.tsx:112-285` inside Equipment `equipment-desk.tsx:1438`; no draw or cost |
| Grid state and outage remaining | no | no | no | Observation exists `observe.ts:2656-2661`; no frontend reads `gridUp`/`outageDaysRemaining` |
| Outage alert with what is offline | partial | partial | partial | Alerts `observe-alerts.ts:1598-1599,3026-3027`; power alerts listed `power-panel.tsx:258-280`; no offline list |
| Outage actions: report, generator, wait | partial | partial | no | `report_grid_outage` `operations.ts:834-870` and `refuel_generator` `infrastructure.ts:730-760` are generic specialist actions `action-catalog.ts:1262-1277`, not guided verbs |
| Electricity bill as an operating cost | partial | partial | no | Electricity is a catalog input `utility.json:6-9`; excluded from input price rows `market-desk.tsx:99-100`; no bill panel |
| Usage by activity with chart and table | no | no | no | No power-usage projection in `observe-views.ts`; water desk only sums irrigation kWh `water-desk.tsx:239-265` |
| Sell-power path | partial | partial | no | `sell_power_export` `action-catalog.ts:852-858`; quote `observe-views.ts:1346-1356` shown as facts `market-desk.tsx:730` |
| Explain the export rules (tariff, grid share, settlement day) | no | no | no | `power-system.ts:56-99,596-618`; `get_power_status` `operations.ts:877-950` is not surfaced |
| Generator status, fuel and backup | yes | partial | no | `power-plan.ts:213-333`; `power-panel.tsx:183-207` |
| Honest explainer instead of a fake button | no | no | no | The old premise is obsolete: export settlement exists `diversification.ts:98-144,298-321` |
| Model's power checks, outage handling and export | no | no | no | Transcript tool names only `protocol.ts:270-277`; `sell_power_export` maps to market `decision-trace.ts:20-97` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The live power state is never rendered. `TurnContext` carries `power: { gridUp, cause, outageDaysRemaining, generatorFuelL }` (`observe.ts:2656-2661`), but nothing in `src/_astro` reads it; the panel infers risk from machine and record fields instead (`power-panel.tsx:112-152`).
- The power panel is buried in the Equipment tab and is an asset inspector, not a Utilities card: no current draw, no monthly cost, no bill, no outage history (`power-panel.tsx:160-280`).
- Electricity is a catalog input with a price (`utility.json:6-9`) but the Market desk's input price filter does not match it (`INPUT_PRODUCT` `market-desk.tsx:99-100`), so its cost is invisible.
- Outage verbs have no guided surface. `get_power_status` (`operations.ts:877-950`), `report_grid_outage` (`operations.ts:834-870`) and `refuel_generator` (`infrastructure.ts:730-760`) are registered tools, but they appear only as generic specialist actions in the tool index (`action-catalog.ts:1262-1277`): no outage card lists them, the Water & Energy tab's own action filter does not match `power`, and there is no offline list or bill context around them.
- "Report an outage" is semantically wrong as a player verb: the tool actually puts the grid down for a number of nights with a cause (`operations.ts:834-870`, `power-system.ts:248-330`). A player-facing report should be a message to the utility, not a switch that creates the outage.
- There is no "start generator" verb to build. The transfer switch runs automatically; the player's real lever is fuel (`power-system.ts:363-447`; `infrastructure.ts:730-760`), so the outage card should say `Refuel generator` and explain that backup starts itself.
- Export is real but unexplained. `sell_power_export` is a one-click action (`action-catalog.ts:852-858`) whose quote (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`) appears only as flat engine facts (`market-depth.tsx:730`; `observe-views.ts:1346-1356`); nothing says what kWh means, that the meter is credited first, or that `settle_power_export` is an alias of the same settlement (`diversification.ts:98-144,298-321`).
- The prompt's "no grid-export market" explainer would now be false. The replacement - an export primer - does not exist.
- Automation cards do not say `paused - no power`; there is no power-gating readout in the automation plan or desk.
- No glossary terms for net metering, export tariff, transfer switch or outage (`glossary.ts:18-427`), and the fuel reserve is an estimate only labeled in the panel hint (`power-panel.tsx:148-152`).

## Proposed UX

- **Utilities card** at the top of the Water & Energy tab: a `Power: on` / `Power: out since day 213` badge (icon plus text), current draw in kW, this month's electricity cost, generator fuel `64% · 2.1 nights`, and a chip for open alerts. On an outage the card turns amber and names the first offline activity.
- **Outage card**: since when, cause if known, the offline list (`Irrigation - stopped`, `Processing - stopped`, `Automation - paused`), accrued cost, and two verbs - `Refuel generator (40 L, $X)` and `Wait for repair (est. 2 days)` - plus `What stops?` as an expander. No verb that conjures an outage.
- **Usage panel**: a stacked bar by day and by activity (irrigation, processing, dairy, household) with a table alternative and a one-sentence summary, `Irrigation used 62% of your power this month`.
- **Electricity bill ticket**: usage kWh, rate, fixed fee, total, posted as a negative cash line with a link to the input market; the expense breakdown keeps the line.
- **Export card**: meter kWh, export tariff, estimated credit, settlement day, and a `Sell surplus power` button opening a preview ticket (`42 kWh x $0.08 = $3.36 credit`); a short primer: `Your solar/wind contract meters half its generation here. Export settles at the export tariff, not the contract rate.`
- **Generator card**: fuel gauge with litres and nights remaining, winter-diesel flag, condition, and the refuel action.
- **Primary flow**: Water & Energy > Utilities > outage alert > refuel > power returns > bill paid > usage review > export primer > sell surplus.
- **Empty state**: `No utility problems today - power is on, 214 kWh used this month.` rather than a blank panel.

## Data and server needs

- Render the existing `power` observation (`observe.ts:2656-2661`) and `energyExport` slice (`observe-views.ts:1346-1356`); `protocol.ts:814` types the latter as `unknown`.
- Add electricity to the input price rows (`INPUT_PRODUCT` `market-desk.tsx:99-100`).
- Project a `utilities` desk view with power state, generator fuel/capacity, open alerts, monthly kWh and cost by activity; the last needs an engine usage ledger, not a client guess.
- Add guided actions for `get_power_status`, `refuel_generator` and a player-safe outage report; keep `report_grid_outage` operator-only unless it is split into a real report verb.
- Surface the export settlement rules (`POWER_EXPORT_CENTS_PER_KWH`, grid share, settlement day) from `get_power_status` (`operations.ts:877-950`) next to the sell action.
- Add `paused - no power` to automation views from the existing power gating (`power-system.ts:186-246`).
- Add glossary entries for export tariff, net metering, transfer switch and outage (`glossary.ts:18-427`).

## Accessibility

- Keyboard path: Water & Energy > Utilities > outage card > refuel > bill > usage table > export.
- Power state is icon + text (`Power: out since day 213`), never a red dot alone; severity uses words as well as color.
- The usage chart has a data table and a summary sentence; kWh, kW, litres and dollars all carry units.
- The fuel reserve is labeled `estimate`; the export credit is labeled `estimate` until settled.
- Reduced motion removes the outage pulse and the meter-to-credit animation; the credit amount is present at once.
- Generator and export controls are reachable without a mouse, with focus kept on the card after a refuel.

## Player mental model and learnability

- **Prerequisites:** the student knows electricity is something the farm buys, machines consume it, and a bill is an expense.
- **Likely misconception:** a solar array means free power or a cheque; and an outage is only about lights. The card must state that power gates irrigation and processing, that export is metered and small, and that the generator burns fuel.
- **First success:** handle one guided outage by refueling, watch the irrigator resume, and read the posted fuel cost.
- **Teaching order:** utilities card > outage > refuel > bill > usage > export primer > sell surplus.
- **Safe practice:** the first outage is a guided event with a fueled generator, so no crop is lost while the student learns.

## Usability risks

- **Ignoring an outage while irrigation is stopped** - prevention: the card names each offline activity and the accruing cost; recovery: `Refuel generator` or `Wait for repair` stay on the card until cleared.
- **Running the generator dry** - prevention: fuel gauge with nights remaining and a low-reserve warning (`power-plan.ts:23,318-333`); recovery: `Refuel` with the litres and price.
- **Reading the electricity bill as income** - prevention: the bill is styled as an expense with a negative sign; recovery: the expense breakdown keeps the line.
- **Assuming export pays the contract or buy price** - prevention: the export primer states the export tariff and grid share beside the quote; recovery: the settlement ticket shows kWh x tariff.

## Emotional experience and pacing

- **Before:** mild worry when a utility problem appears.
- **During:** focused triage - what is offline, what does waiting cost, is fuel worth it.
- **After:** relief when power returns, and a clear sense that the farm buys power and can export a little.
- **Peak and ending:** the moment the irrigator resumes is the peak; the paid bill with its usage line is the ending. Remove the frustration of a dead-end search.

## Juice and feedback moments

- **Outage alert** (level 1): the utilities card shows the icon, the since-day and the offline list; reduced motion: same; sound: none.
- **Power restored** (level 2): the badge flips to on and the irrigator icon resumes; reduced motion: instant badge change; sound: engine settle, opt-in.
- **Bill paid** (level 1): the expense line posts with kWh and dollars; reduced motion: same; sound: none.
- **Export settled** (level 2): the meter drains into the cash line with the credit count ending on the settled value; reduced motion: final credit with the kWh x tariff line; sound: none.

## Open questions

- Is grid export a permanent teaching feature or a sandbox mechanism that needs a clearer on-ramp?
- How much outage pain is fair before a new student learns to keep the generator fueled?
- Should the power price vary by time of day so load planning becomes a real decision?

## Acceptance criteria

- [ ] A student can see power state, this month's cost and what an outage stops.
- [ ] Refueling and waiting both have visible consequences and costs.
- [ ] Electricity is presented as a cost with a real bill, never as income.
- [ ] The export path is explained in plain language with kWh, tariff and settlement day, and no UI element promises a different price.
- [ ] No UI element lets the player invent an outage.
- [ ] The usage panel attributes cost to activities with a table alternative.
- [ ] An outage leaves a clear trail of what was offline and for how long.
- [ ] The generator fuel reserve is labeled as an estimate.

## Core dependencies (out of scope)

- Grid-export settlement, meter crediting and the export tariff are engine rules (`power-system.ts:56-99,524-770`); the UI displays them.
- Outage frequency, generator fuel burn and power gating rules come from the power engine (`power-system.ts:248-447`).
- Electricity prices come from the input market catalog (`utility.json:6-9`).
- Automation power dependencies come from the automation systems.
- Usage attribution by activity needs an engine-side energy ledger before any chart is honest.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The live power state is never rendered. `TurnContext` carries `power: { gridUp, cause, outageDaysRemaining, generatorFuelL }` (`observe.ts:2656-2661`), but nothing in `src/_astro` reads it; the panel infers risk from machine and record fields instead (`power-panel.tsx:112-152`).
  - The power panel is buried in the Equipment tab and is an asset inspector, not a Utilities card: no current draw, no monthly cost, no bill, no outage history (`power-panel.tsx:160-280`).
  - Electricity is a catalog input with a price (`utility.json:6-9`) but the Market desk's input price filter does not match it (`INPUT_PRODUCT` `market-desk.tsx:99-100`), so its cost is invisible.
  - Outage verbs have no guided surface. `get_power_status` (`operations.ts:877-950`), `report_grid_outage` (`operations.ts:834-870`) and `refuel_generator` (`infrastructure.ts:730-760`) are registered tools, but they appear only as generic specialist actions in the tool index (`action-catalog.ts:1262-1277`): no outage card lists them, the Water & Energy tab's own action filter does not match `power`, and there is no offline list or bill context around them.
  - "Report an outage" is semantically wrong as a player verb: the tool actually puts the grid down for a number of nights with a cause (`operations.ts:834-870`, `power-system.ts:248-330`). A player-facing report should be a message to the utility, not a switch that creates the outage.
  - There is no "start generator" verb to build. The transfer switch runs automatically; the player's real lever is fuel (`power-system.ts:363-447`; `infrastructure.ts:730-760`), so the outage card should say `Refuel generator` and explain that backup starts itself.
  - Export is real but unexplained. `sell_power_export` is a one-click action (`action-catalog.ts:852-858`) whose quote (`exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`) appears only as flat engine facts (`market-depth.tsx:730`; `observe-views.ts:1346-1356`); nothing says what kWh means, that the meter is credited first, or that `settle_power_export` is an alias of the same settlement (`diversification.ts:98-144,298-321`).
  - The prompt's "no grid-export market" explainer would now be false. The replacement - an export primer - does not exist.
  - Automation cards do not say `paused - no power`; there is no power-gating readout in the automation plan or desk.
  - No glossary terms for net metering, export tariff, transfer switch or outage (`glossary.ts:18-427`), and the fuel reserve is an estimate only labeled in the panel hint (`power-panel.tsx:148-152`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
