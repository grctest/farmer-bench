# Net metering and grid power - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/54-net-metering-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the power seam is already an honest card (grid up or down, outage days, generator fuel and reserve, transfer switch, paused automation) and the core actually has a net-metered export meter settled by `sell_power_export`, so the prompt's "no export path" premise is out of date; what is missing is a player-facing Utilities surface with an electricity bill, usage by activity, an outage cost trail, and curated refuel/report verbs.

## What the prompt asks for

- Electricity as a visible operating cost: usage, price and an outage history.
- Power availability as a real constraint on irrigation, processing and automation.
- Outage reporting and recovery with consequences and costs.
- An honest answer when the player wonders whether surplus power can be sold - never a fake button.
- A Utilities card with power status and this month's electricity cost, an outage alert, the electricity line in the expense breakdown, and a "Can I sell power?" help card.
- A usage panel by day and activity with a table alternative and a text summary.
- An outage card naming what is offline, since when, the cost of waiting, and actions Report / Start generator / Wait.
- An electricity bill with usage, rate, fixed fee and total, linked to the input market.
- A generator choice by name with fuel level and cost per day, an empty-fuel row disabled with the reason, and a refuel price.
- A generator-start receipt ("Power restored", fuel spent, daily cost) and a pre-commit block with daily cost, wait estimate, offline activities and cash after.
- A bounded kWh purchase with live cost, and a bill whose rate and fee are read-only engine figures.
- Keyboard completion, icon+text power state, tabular numbers, reduced motion, and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Utilities card with power status, draw, monthly cost, outage history | partial | partial | partial | `PowerPanel` in the Equipment desk shows grid state, cause, outage days, generator figures, reserve gauge and alerts (`power-panel.tsx:124-462`, `equipment-desk.tsx:2479-2487`); the farm summary repeats grid state (`farm-summary.tsx:344-356`); no draw, monthly cost or history |
| What is running: irrigation, processing, automation | partial | partial | partial | Paused automation assets are listed (`power-panel.tsx:230-249`) and power assets are a table (`:386-433`); no activity-to-power mapping |
| Outage handling: report, start generator, wait | partial | partial | no | `report_grid_outage` (`operations.ts:901-970`) and `refuel_generator` (`infrastructure.ts:759-830`) exist but are only generic specialist actions (`action-catalog.ts:2655-2680`); the panel shows the verbs only when the actions are present (`power-panel.tsx:145-150`, `:250-263`); emergency response prices generator start and cold-chain checks (`emergency-response.ts:88-100`) |
| Electricity bill as an operating cost | partial | partial | no | Electricity is a utility input (`catalog/data/products/utility.json`), the utilities expense account exists (`ledger.ts:109`), and irrigation pumping posts electricity (`water-rights.ts:1876`, `field-work.ts:474`); there is no bill panel or usage line |
| Sell-power path exists and is honest | yes | partial | partial | The export meter card shows kWh, tariff and credit with a Settle export verb and a grid-down refusal (`water-desk.tsx:1363-1420`), `sell_power_export` is a catalog action (`action-catalog.ts:1268-1273`), the `energyExport` slice feeds it (`observe-views.ts:1777-1788`), and settlement is engine-side (`power-system.ts:634-759`) |
| Honest no-export explainer | superseded | superseded | superseded | The core does have net-metered export (`power-system.ts:634-759`); the honest surface is the meter card, not an empty state |
| Outage cost trail | partial | partial | no | The emergency response carries `lossPerDayCents: 12_000` for a power outage (`emergency-response.ts:88-100`); the panel shows no running cost |
| Generator fuel level and cost per day | partial | partial | no | Fuel and tank are in the asset table (`power-panel.tsx:386-433`); refuel posts a delivered fuel cost (`infrastructure.ts:759-830`) but no daily cost or preview is shown |
| Automation shows "paused - no power" | yes | partial | no | Paused automation with load is listed from the seam (`power-panel.tsx:230-249`, `power-plan.ts:56-108`); the engine gate is `powerAvailable` (`automation-assets.ts:293-313`) |
| Model's power checks observable | no | no | partial | The cockpit is a live log stream (`AIScreen.tsx:790-810`) and the trace groups tools by domain (`decision-trace.ts:94-100`); no power-specific view |

Legend: yes = the surface exists and is named; partial = the capability exists only as a generic tool form, receipt row or flat fact; no = nothing in the dashboard.

## Gaps

- **Power is buried.** The grid gets one HUD line (`farm-summary.tsx:344-356`) and a technical panel inside the Equipment desk (`equipment-desk.tsx:2479-2487`); the Home tray has no utilities card, so an outage is not where the player starts the day.
- **No electricity bill or usage.** The utilities ledger account and the electricity product exist, but nothing aggregates them into kWh, rate, fee and total, and nothing attributes cost to irrigation, processing or household.
- **No outage cost.** The engine prices a loss per day (`emergency-response.ts:88-100`) but the panel shows only days remaining.
- **Generator verbs are uncurated.** Refuel and report are generic specialist forms with no bounded litres, no cost preview, no daily cost, and no disabled reason for an empty tank.
- **The export surface is in the wrong room and mixed up.** It sits in the Water desk's Energy & export card (`water-desk.tsx:1285-1420`) together with digester revenue, and the power card never links to it, so "can I sell power?" has an answer the player cannot find.
- **Published power facts are unused.** `get_power_status` returns the export quote, grid export share, settlement due day, last export day, outage hazard and low-reserve alert (`operations.ts:944-1015`); none is shown.
- **No outage trail.** The outage start day, what was offline and the final cost are not kept after the card clears.
- **Raw asset ids lead.** The asset table shows `asset.id` and `asset.kind` in mono (`power-panel.tsx:91-121`), not a named generator.

## Proposed UX

- **Utilities card on the Home tray:** a power badge with icon and word ("Power: on" / "Power: out since day 213 - 2 days left"), current draw in kW, this month's electricity cost as an expense line, a generator reserve reading with its estimate label, and one primary verb - "Handle outage" or "Refuel generator" - plus a quiet "Can I sell power?" link.
- **Outage sheet:** what is offline (irrigation, processing, automation, each with a small icon), since when, the cost so far as a running figure, days remaining, the generator's daily fuel cost, and two buttons - "Start generator" (with cash after) and "Wait for repair" - so the trade is legible before either is chosen.
- **Generator receipt:** "Power restored", litres burned, cost, daily cost and the activities back online, with "View utilities".
- **Electricity bill card:** kWh used, rate `¢/kWh`, fixed fee and total as a negative expense, a usage table by activity with a one-sentence summary, and a link to the input market for the electricity price.
- **Sell-power card** moved beside the utilities card (or linked from it): metered export kWh, tariff, credit, last settlement day and "Settle export", with the honest explanation "Surplus from your solar and wind contracts is metered here and paid at the export tariff. The meter only settles while the grid is up; a backup generator does not connect you to the grid."
- **Answer the misconception directly:** the "Can I sell power?" link opens that card, not a disabled button and not an empty state - because an export path exists.
- **Keep `PowerPanel` in the Equipment desk** as the technical detail (assets, transfer switch, alerts), unchanged in density.
- **Primary flow:** notice outage -> triage what is offline and what waiting costs -> start generator or wait -> receipt -> pay the bill -> settle an export when the meter has surplus.

## Data and server needs

- Extend `desks.infrastructure.power` (`power-plan.ts:115-153`, `power-panel.tsx:124-266`) with `outageStartedDay`, `outageCostCents`, `offlineActivities` (label, kW, since day) and `generatorCostPerDayCents`; the engine already carries grid, cause and outage days (`power-system.ts`).
- Add a utilities/bill slice: kWh used, rate, fixed fee, total and per-activity rows from the utilities ledger entries (`ledger.ts:109`), plus the electricity input price (`catalog/data/products/utility.json`).
- Extend `energyExport` (`observe-views.ts:1777-1788`) with `exportedKwh`, `exportCreditTotalCents`, `lastExportDay`, `settlementDueDay` and `gridExportShare` - all available from `get_power_status` (`operations.ts:944-1015`) and the power state (`power-system.ts:634-759`).
- Curate `refuel_generator` and `report_grid_outage` into the utilities flow: litres bounded by tank capacity and cash with the cost preview, outage days bounded by the engine's `reportGridOutage`.
- Project the outage emergency loss per day (`emergency-response.ts:88-100`) into the running cost.
- Split the digester annual revenue out of the export card; it is not export.

## Accessibility

- Power state is icon plus text, never colour alone ("Power: on", "Power: out since day 213").
- The usage chart has a table alternative and a summary sentence; kWh and dollars use tabular numerals with units.
- Keyboard: Utilities card -> outage actions -> generator rows -> usage table -> sell-power card; Escape closes the outage sheet and returns focus to the Utilities card.
- Reduced motion removes the outage pulse and the power badge flip animation; the badge still changes text.
- At 360 px the usage chart collapses to its table and summary with no horizontal overflow; outage buttons keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows electricity is something the farm buys and machines consume, and can read a monthly expense line.
- **Likely misconception:** a farm with a solar array gets paid automatically for any surplus. The meter only fills from contracted generation and must be settled at the tariff, and a backup generator never connects the meter to the grid.
- **First success:** handle one guided outage by starting the generator and seeing the irrigator come back online with the fuel cost posted.
- **Teaching order:** read the Utilities card -> see what an outage stops -> start a generator -> pay a bill -> settle an export -> read how export works.
- **Safe practice:** the first outage is a guided event with a working generator, so no crop is lost while the student learns.

## Usability risks

- **Hunting for a sell-power button** - prevention: the "Can I sell power?" help card opens the real export meter with its tariff and settle verb; recovery: the card links to solar/wind and biogas for earning paths.
- **Ignoring an outage while irrigation is stopped** - prevention: the outage card names each offline activity and the accruing cost; recovery: Start generator and Wait both stay until cleared.
- **Running the generator dry** - prevention: the generator row shows fuel level, daily cost and a disabled reason; recovery: Refuel with the price on the same row.
- **Reading the electricity bill as income** - prevention: it is styled as an expense with a negative sign; recovery: the expense breakdown shows the line.
- **Trust risk - export credit read as cash before settlement** - prevention: the card labels the credit as "metered, not yet paid" until Settle export posts it; recovery: the ticket reconciles meter, tariff and cash.
- **The outage cost read as zero while it accrues** - prevention: "cost so far" is a running figure; recovery: the cleared summary reconciles the final cost to it.

## Emotional experience and pacing

- **Before:** mild worry when a utility problem appears.
- **During:** focused triage - what is offline, what waiting costs, is the generator worth it.
- **After:** relief when power returns, and a clear sense that the farm buys power and can also sell metered surplus.
- **Peak and ending:** power returning to the irrigator is the peak; the paid bill plus the export ticket is the ending. Remove the frustration of a dead-end search.

## Juice and feedback moments

- **Outage alert** (level 1): the Utilities card shows the icon and text with the offline list; reduced motion: same; sound: none.
- **Generator start** (level 2): the power badge flips from out to on and the irrigator icon resumes; reduced motion: instant badge change; sound: engine rumble, opt-in.
- **Bill paid** (level 1): the expense line posts with kWh and dollars; reduced motion: same; sound: none.
- **Export settled** (level 2): the meter drains to zero while the cash credit counts up; reduced motion: final credit with the tariff line highlighted; sound: none.

## Open questions

- Does the export tariff teach net metering well, or does it muddy "power is a cost" for a first-year student?
- How much outage pain is fair before a new student learns to keep the generator fueled?
- Should the power price vary by time of day to make load planning meaningful?

## Acceptance criteria

- [ ] A student can see the power state, the cost and what an outage stops from the Home tray.
- [ ] Reporting an outage and starting a generator both have visible consequences and costs.
- [ ] Electricity is presented as a cost with a real bill, never as income.
- [ ] The sell-power question is answered truthfully from the export meter, with the tariff and the grid-up rule stated.
- [ ] No UI element implies surplus power is paid automatically.
- [ ] The usage panel attributes cost to activities.
- [ ] An outage leaves a clear trail of what was offline, for how long and at what cost.
- [ ] No raw asset id is the only label; powered assets are chosen from a named picker.
- [ ] The kWh field is bounded, unit-labelled and shows the cost live; the bill's rate, fee and total are labelled engine figures.
- [ ] The generator start shows daily cost, offline activities and cash after before it is confirmed.
- [ ] The generator start ends in an in-dialog receipt with the fuel line and "View utilities".
- [ ] The utilities flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Outage frequency, generator fuel cost and power gating rules come from the power/utilities engine (`events.ts:92-95`, `automation-assets.ts:293-313`).
- Electricity prices come from the input market catalog; the export tariff comes from the power price catalog (`power-system.ts:596-617`).
- Automation power dependencies come from the automation systems.
- Grid-export settlement already exists (`power-system.ts:634-759`); a richer export market or time-of-day pricing would be engine and catalog work.
