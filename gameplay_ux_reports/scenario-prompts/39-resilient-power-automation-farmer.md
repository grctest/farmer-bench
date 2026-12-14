# Resilient power and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/39-resilient-power-automation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk renders a Power & outage card, a fuel-reserve estimate, backup badges, an asset table and alerts, and the engine already projects grid state, reserve hours, installed load and paused automation into `desks.infrastructure`, but the Guided Farm never reads that slice: there is no Uptime board, critical-load list, transfer-switch state, carry-over drawer, blocked-seam list or outage simulator.

## What the prompt asks for

- An Uptime board with a power strip: grid up or outage with days remaining, generator kW, fuel hours at current load, critical load kW and coverage such as "covered 34 of 40 kW".
- A critical-load list: each load's kW, what it protects and whether it is covered, sorted by consequence.
- A generator card: rating, fuel, transfer-switch status, condition, service date and a low-reserve warning.
- Automation cards: rule name, condition, last run, next run, power gate and a pause reason when paused.
- A carry-over drawer: paused orders with age, reason, conditions and resume or cancel.
- An infrastructure list: wells, pumps, barns and bins with condition, the function they block and a repair action.
- A "what if the grid drops now?" simulator: coverage, reserve hours and what stops - a dry run with no cost.
- A NAV panel: automation and sensor capital, residual value, forced-liquidation haircut and liabilities, each bucket labelled.
- Warnings for reserve below the threshold, uncovered critical load, a failed pump, a rule paused by power and an order staled by carry-over.
- Honest labels: coverage is an estimate from nameplate kW, and protected value is an estimate while posted cost is settled.
- Accessibility: gauges with numbers and words, icon-plus-word states, units, the simulator as text, reduced-motion drain and 8th-grade explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power strip with grid, days, kW, reserve hours, coverage | no | partial | partial | `power-panel.tsx:136-189` shows installed kW, fuel on hand and a fuel-% gauge; `desks.infrastructure.power` (`observe-views.ts:2297-2315`) is unread; `get_power_status` (`operations.ts:877`) is Manual-only |
| Critical-load list with protected function | no | no | no | `installedAutomationLoadKw` (`power-system.ts:158-165`) totals load; no per-load protected function is projected |
| Generator card with transfer-switch status | partial | partial | no | `power-panel.tsx:209-256` asset table and `:191-207` backup badges; transfer is a generic flag (`power-plan.ts:154-159`); service queue in `automation-plan.ts:281-306` |
| Automation cards with pause reason, last/next run | partial | partial | no | `equipment-desk.tsx:1334-1436` lists controllers and a rule drawer (`automation-plan.ts:193-237`); paused assets are projected (`automation-assets.ts:316-330`) but never rendered |
| Carry-over drawer for paused orders | no | partial | no | `desks.carryover` is rendered only as year-boundary balances (`finance-desk.tsx:259-274`, `:808-913`); resume tools at `scheduler.ts:1235`, `:1297` |
| Infrastructure health with blocked seam | partial | partial | no | `observe-views.ts:2260-2295` projects machines, structures and assets with condition; `water-desk.tsx:350-373` reads only winterisation and drainage rows |
| "What if the grid drops now?" simulator | no | no | no | No component; `outageRisk` (`power-plan.ts:318-333`) is an ok/watch/risk band, not a dry run |
| NAV panel with haircut and liabilities | partial | partial | no | `finance-desk.tsx:773-806` NAV breakdown on one basis; no automation capital or forced-liquidation buckets |
| Warnings: low reserve, uncovered load, failed pump, paused rule, stale order | partial | partial | no | `power-panel.tsx:49-73` plus `LOW_FUEL_PCT` (`power-plan.ts:23`); engine low-reserve alert (`power-system.ts:811-833`); no coverage or carry-over warning |
| Paused order resume path | no | yes | partial | `machine-dossier.ts:542-559` resume plan per machine; `pause_work_order`/`set_resume_conditions`/`resume_work_order` (`scheduler.ts:440`, `:1235`, `:1297`) |
| Refuel, install, repair actions | partial | yes | partial | `refuel_generator` (`infrastructure.ts:730`), `repair_infrastructure_asset` (`:274`), `report_grid_outage` (`operations.ts:834`) |
| AI uptime view with rejected codes | no | no | partial | `AIScreen.tsx` streams logs and a timeline; rejected codes appear in the transcript (`history-desk.tsx:98-100`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- `DeskViews.infrastructure` is `unknown` (`protocol.ts:935`), and `WaterDesk` reads only `winterisation` and drainage assets (`water-desk.tsx:350-373`), so `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation` never reach a screen.
- `PowerPanel` parses machine and record scalar fields with regexes (`power-plan.ts:6-20`, `:213-231`) and derives a fuel percentage (`:238-261`); it cannot know whether the grid is up or how many hours of load remain.
- Two competing summaries exist: `power-plan.ts powerSummary` and `automation-plan.ts powerSummary` (`:239-269`) read different inputs and can show different numbers, neither from engine authority.
- A transfer switch is a boolean badge. The engine tracks `generator_auto_transfer` condition and `powerAvailable` (`operations.ts:902-906`; `power-system.ts:218-230`), but the panel cannot say "manual transfer only" versus "automatic".
- No critical-load mapping: the engine totals installed automation load but the projection does not say which barn, parlour or pump each load protects.
- Carry-over is a finance year-boundary panel, not a work-order drawer: no age, cause, conditions, auto-cancel window, resume/cancel or priced sunk cost.
- `resumePlan` exists only inside one machine's dossier (`machine-dossier.ts:542-559`), so a paused order whose machine is unassigned or sold is invisible.
- No simulator: the student cannot ask what stops before an outage.
- `buildSuggestions` (`suggestions.ts:97-340`) has no power rule; low reserve and paused automation arrive only as generic alert text.
- Automation and sensor residuals, haircuts and liabilities are not labelled as separate NAV buckets.

## Proposed UX

- **Uptime board** (Office tab, or the top of Water & Energy): power strip, critical loads, generator, automation cards, carry-over drawer, infrastructure list and NAV panel. The same board answers "what stops?" for one load or six; complexity grows by coverage, not by new screens.
- **Power strip**: grid icon and word ("Grid up" / "Outage - day 2 of 4 - storm"), `Generator 48 kW`, `Reserve 18 h at 6 kW`, `Critical load 6 kW - covered`, each with its unit and a label on anything estimated.
- **Critical-load list**: rows sorted by consequence, e.g. "Milking parlour - 12 kW - covered", "Barn ventilation - 8 kW - NOT covered - animals at heat risk". Each row has a Shed action that names the consequence first.
- **Generator card**: rating, fuel, hours at load, transfer badge ("automatic" / "manual only" / "not installed") with the install action, condition, service date and a low-reserve banner under the engine threshold.
- **Automation card**: rule name, condition summary, last run, next run, power gate ("needs 6 kW; 2 kW free") and a pause reason that links to the fixing action.
- **Carry-over drawer**: paused orders with age, cause, conditions, days to auto-cancel, window open or closed, and Resume or Cancel; Cancel states the sunk cost before it posts.
- **Infrastructure list**: wells, pumps, barns and bins with condition, "blocks: irrigation", and Repair.
- **Simulator**: a "What if the grid drops now?" button opening a dry-run panel with coverage, reserve hours and the list of what stops. No cost, no state change, no fake precision.
- **NAV panel**: automation and sensor capital, residual value, forced-liquidation haircut and liabilities, each bucket labelled with its basis (holding or forced).
- **Primary flow**: notice a low reserve or a paused rule -> open its card -> preview cost, hours gained and coverage after -> confirm -> strip and cards update -> the Night run posts its effects in the journal.

## Data and server needs

- Type `infrastructure` in `DeskViews` instead of `unknown` (`protocol.ts:931-962`): `power { gridUp, cause, outageDaysRemaining, generatorFuelL, generatorKw, installedAutomationLoadKw, generatorReserveHours, pausedAutomation[] }`, `machines`, `structures`, `assets`, `winterisation` and `binDustRisk` from `observe-views.ts:2241-2340`.
- Add `criticalLoads` (assetId, kind, loadKw, protectedFunction, covered) from engine state; if the engine has no such list, record it as a core dependency rather than inventing it in the client.
- Type the `carryover` desk slice and paused-order fields (age, cause, conditions, autoCancelDay, windowOpen, sunkCents) from the scheduler.
- Type the automation asset fields the cards need (rule, condition, lastRun, nextRun, powerGate, pauseReason).
- Extend `PreviewResult.details` for refuel, install and repair with cost, hours gained and coverage after.
- Add a simulator endpoint or a pure client dry run over already-published values; never reimplement power physics in the client.
- Keep `redactSeeds` unchanged; power and automation values are not seeds.

## Accessibility

- Gauges always carry numbers and words: "18 h reserve", "34 of 40 kW covered", never a bare bar.
- No colour-only state: covered, uncovered, paused and failed each carry an icon and a word.
- Units everywhere - kW, kWh, hours, litres, dollars - with tabular figures.
- The simulator is a text list of what stops, not only a diagram.
- Reduced motion removes the gauge drain and row cascade; values appear final (`global.css:216-219`).
- Glossary links for "reserve", "critical load", "carry-over", "borrowing base" and "haircut" on first use.

## Player mental model and learnability

- **Prerequisites:** the student knows electricity powers machines and that outages happen.
- **Likely misconception:** an outage only stops lights, or a saved automation rule keeps running forever. The critical-load list and the pause reasons correct both: power is a chain and automation obeys conditions.
- **First success:** carrying one critical load through a short outage with the reserve visibly holding.
- **Teaching order:** read the strip -> refuel -> survive an outage -> install a transfer -> set a timer -> carry over -> repair.
- **Safe practice:** practice mode with a simulated outage and a free simulator; refuels spend real money only after the preview.

## Usability risks

- **Reserve is assumed infinite** - prevention: hours at current load are always shown with a low-reserve state; recovery: refuel or shed is one click away.
- **A paused automation is blamed on a bug** - prevention: every pause names its cause (power, failed asset, operator, window); recovery: the card links to the fixing action.
- **The transfer switch is assumed installed** - prevention: the generator card says "manual transfer" until the asset exists; recovery: the buy/install action sits on the card.
- **Trust risk: coverage is treated as a guarantee** - prevention: label it "estimated from nameplate kW" and show actual load; recovery: the post-outage report compares planned and actual coverage.

## Emotional experience and pacing

- **Before:** quiet vigilance - a system checked, not feared.
- **During:** controlled urgency when the grid drops, then calm as the reserve holds.
- **After:** relief when nothing stopped; a specific worry when something did.
- **Peak and ending:** the peak is an outage survived with every critical load covered; the ending is the season report - uptime, fuel, repairs and protected value. Remove helplessness: every stop has a cause and an action.

## Juice and feedback moments

- **Grid drops** (level 2): the strip turns to outage with days and reserve; reduced motion: static strip with the same text; sound: one low tone, opt-in.
- **Transfer switch engages** (level 2): critical-load rows turn covered one by one; reduced motion: rows change at once; sound: a single relay click, opt-in.
- **Outage ends** (level 2): the grid returns and the reserve settles; reduced motion: final values; sound: a soft click, opt-in.
- **Repair completes** (level 2): the blocked seam reopens and the paused order flips to ready; reduced motion: final state; sound: one warm mechanical click, opt-in.

## Open questions

- Should outages be random, seasonal or forecast-driven?
- How much electrical detail is fun before the board becomes a wiring diagram?
- Does a no-backup control season teach the value of resilience better than a summary line?
- Should the simulator ever cost fuel, or must it stay a pure dry run to be trusted?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Reserve hours and critical-load coverage are visible before an outage night.
- [ ] A transfer switch that is not installed is shown as missing, with the enabling action.
- [ ] A paused rule or order names its cause and the next enabling tool.
- [ ] Carry-over preserves standing rules and cancels stale orders with a priced sunk cost.
- [ ] A failed well, barn or bin visibly blocks its function, and a repair restores it.
- [ ] Automation capital enters NAV once, with haircuts and liabilities labelled.
- [ ] Coverage estimates are labelled as estimates, and any unpublished value shows "unavailable".

## Core dependencies (out of scope)

- Power generation, load, fuel burn and outage events are engine rules (`power-system.ts`); the UI displays their state and never recomputes it.
- Automation assets, Night rule execution and effects are engine authority (`automation.ts`, `automation-assets.ts`); the UI shows what ran and what it changed.
- Scheduler carry-over, resume conditions and stale cancellation are engine authority; the UI explains the decisions.
- Infrastructure failure and repair are engine rules; the UI shows the blocked seam.
- Capital residuals, haircuts, liabilities and NAV are engine and scoring authority; the UI displays both bases.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): typed infrastructure/farm-plan/negotiation/custom-hire/land-enterprise slices; desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `DeskViews.infrastructure` is `unknown` (`protocol.ts:935`), and `WaterDesk` reads only `winterisation` and drainage assets (`water-desk.tsx:350-373`), so `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`, `installedAutomationLoadKw`, `generatorReserveHours` and `pausedAutomation` never reach a screen. - likely addressed - verify
  - `PowerPanel` parses machine and record scalar fields with regexes (`power-plan.ts:6-20`, `:213-231`) and derives a fuel percentage (`:238-261`); it cannot know whether the grid is up or how many hours of load remain.
  - Two competing summaries exist: `power-plan.ts powerSummary` and `automation-plan.ts powerSummary` (`:239-269`) read different inputs and can show different numbers, neither from engine authority.
  - A transfer switch is a boolean badge. The engine tracks `generator_auto_transfer` condition and `powerAvailable` (`operations.ts:902-906`; `power-system.ts:218-230`), but the panel cannot say "manual transfer only" versus "automatic".
  - No critical-load mapping: the engine totals installed automation load but the projection does not say which barn, parlour or pump each load protects.
  - Carry-over is a finance year-boundary panel, not a work-order drawer: no age, cause, conditions, auto-cancel window, resume/cancel or priced sunk cost.
  - `resumePlan` exists only inside one machine's dossier (`machine-dossier.ts:542-559`), so a paused order whose machine is unassigned or sold is invisible.
  - No simulator: the student cannot ask what stops before an outage.
  - `buildSuggestions` (`suggestions.ts:97-340`) has no power rule; low reserve and paused automation arrive only as generic alert text.
  - Automation and sensor residuals, haircuts and liabilities are not labelled as separate NAV buckets.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
