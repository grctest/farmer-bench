# Generator auto-transfer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-08-generator-auto-transfer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a real Power & outage panel already reads generator kW, fuel, tank, transfer-switch flags and power alerts from records, but it lives inside Office > Equipment, shows no grid status lamp, no two-night reserve line and no list of machines riding on backup, and there is no storm drill or refuel/report-outage affordance beside it.

## What the prompt asks for

- Resilience made visible: grid status, generator capacity, fuel reserve, and which powered machines are on backup.
- The reserve taught: fuel burns each night the generator runs, and a two-night reserve is the warning line.
- The outage as a drill the player can practice: report the outage, watch the transfer, refuel, recover.
- The transfer switch distinguished from the plain generator infrastructure asset - the switch moves the load.
- The effect kept honest: the switch itself is notice-only; the payoff is the other machines that keep running.
- A Power card in the HUD, a Transfer switch card in Holdings, a storm alert, and a "running on backup" badge on dependent machines.
- Buy, bind `security`, refuel, service, sell and report-outage verbs with previews.
- A Power card with a grid lamp, generator capacity, a fuel gauge with the two-night line, estimated nights remaining, and a backup machine list.
- A distinction note between the generator asset and the switch.
- Warnings: grid down, reserve below two nights, worn switch, no rule, duplicate purchase; recoverable with named actions.
- Crew panel: which chores fell back to manual during an outage and the 0.1 h/day still required.
- AI cockpit visibility of whether the model refuelled proactively and reported the outage correctly.
- Keyboard path, text + icon state, tabular litres/kW/nights, a screen-reader-usable drill, reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Power card in the HUD | no | no | no | `Hud` has no power block (`farm-summary.tsx:25-93`) |
| Power & outage panel | partial | partial | no | `PowerPanel` inside the Equipment desk (`equipment-desk.tsx:1438`, `power-panel.tsx:112-285`) |
| Grid status lamp | no | no | no | `PowerPanel` shows outage *risk*, not grid up/down (`power-plan.ts:318-333`); `get_power_status` has it (`operations.ts:901-930`) but nothing calls it |
| Generator capacity and fuel | yes | yes | no | `powerAssets`/`powerSummary` (`power-plan.ts:213-261`); asset table (`power-panel.tsx:209-256`) |
| Fuel gauge | partial | partial | no | gauge is percent of tank (`power-panel.tsx:183-189`), not reserve nights |
| Two-night reserve line | no | no | no | engine constant `GENERATOR_LOW_RESERVE_NIGHTS = 2` (`power-system.ts:99`); UI uses `LOW_FUEL_PCT = 25` (`power-plan.ts:23`) |
| Estimated nights remaining | partial | partial | no | fuel/burn estimate in `automation-plan.ts:239-269`, shown at `equipment-desk.tsx:1556-1563` |
| Machines on backup list | no | no | no | `backupBadges` returns asset ids only (`power-plan.ts:264-270`); no dependent-machine list |
| Transfer switch vs generator distinction | partial | partial | no | both collapse into one `backup` badge (`power-panel.tsx:191-207`) |
| Notice-only honesty | no | no | no | engine classifies it (`automation-assets.ts:744-746`, `automation-effects.ts:833-843`); no UI text |
| Storm alert | partial | partial | no | power alerts render as free text (`power-panel.tsx:258-280`); no storm card |
| Refuel | partial | partial | partial | `refuel_generator` specialist (`infrastructure.ts:730-820`); reachable only as a generic action |
| Report grid outage | partial | partial | partial | `report_grid_outage` specialist (`operations.ts:831-872`); no dedicated button |
| Buy switch with preview | partial | partial | partial | `buy_automation` returns only `costCents` (`operations.ts:691-696`) |
| Bind `security` rule | partial | partial | partial | `set_automation` (`operations.ts:387-522`); read-only drawer (`equipment-desk.tsx:1405-1435`) |
| Service with fee confirm | partial | partial | partial | `service_automation` (`operations.ts:746-774`) |
| Storm drill | no | no | no | nothing in `_astro` |
| Crew fallback and 0.1 h/day | no | no | no | `workforce-panel.tsx`; `crew-plan.ts:573-585` |
| AI outage response | no | no | no | `RunDetail.tsx:607-620` lists tool names only |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The Power panel is buried in Office > Equipment (`office-dialog.tsx:91-96`, `equipment-desk.tsx:1438`) and is not in the Hud, so the state a storm depends on is two dialogs deep (`farm-summary.tsx:25-93`).
- Grid state is not shown: `PowerPanel` derives `outage risk` from fuel percent and alert severity (`power-plan.ts:318-333`), while the actual `gridUp`, cause and days remaining live in `extendedSystems.power` and are only returned by `get_power_status` (`operations.ts:901-930`).
- The reserve line is a tank-percent heuristic (`LOW_FUEL_PCT = 25`, `power-plan.ts:23`), not the two-night planning line the engine uses (`power-system.ts:99,829-833`). The nights-left estimate exists only in the separate Power summary (`equipment-desk.tsx:1526-1566`).
- There is no dependent-machine list and no "running on backup" badge: `backupBadges` returns opaque ids (`power-plan.ts:264-270`), and `pausedAutomationAssetsForState` (`automation-assets.ts:316-330`) is never projected to the UI.
- The transfer switch and the generator are not distinguished; the same `backup` badge covers both (`power-panel.tsx:191-207`), and nothing states that the switch is notice-only (`automation-assets.ts:744-746`).
- No storm drill exists, and no phase-aware outage banner ties `report_grid_outage` to the day.
- `refuel_generator` and `report_grid_outage` are only reachable as specialist actions with raw schema forms (`action-catalog.ts:1250-1265`); there is no refuel control on the Power panel and no preview of litres or delivered cost.
- `WorkforcePanel` shows neither the chores that fell back to manual nor the 0.1 h/day residual (`workforce-panel.tsx`).

## Proposed UX

- **Power card in the Hud (compact):** a grid lamp with words (`Grid: up` / `Grid: down - storm`), generator kW, fuel litres, `~2.4 nights left (est.)`, a two-night reserve tick on the gauge, and `Backup: 3 machines`. Clicking opens the Power panel.
- **Power & backup panel (Office > Equipment, expanded card):** grid status and cause, generator capacity and tank, a fuel gauge with a hard tick at two nights and an amber band below it, a machine table (`Machine | kW | On backup? | Last run`), and the switch card with `Last transfer: day N`.
- **Distinction note:** one short paragraph: "The generator makes electricity. The transfer switch moves the load to it. The switch itself produces nothing - the machines below are what keep running."
- **Storm drill panel:** a practice outage with a step list - `Report the outage` -> `Watch the load transfer` -> `Refuel` -> `Restore the grid` - each step a button with a one-line explanation and a done state. Usable with a screen reader as an ordered list.
- **Refuel dialog:** litres input with the yard diesel on hand, delivered cost preview, and the resulting reserve nights before/after. **Report outage dialog:** nights, cause, and what will keep running.
- **Backup badges:** small `on backup` chips on the milker, dryer, barn and other powered automation cards while an outage is carried.
- **Empty state:** "No standby power. Storms can stop every powered machine; a transfer switch plus generator costs 2,800,000¢."
- **Primary flow:** storm alert -> Hud power card -> report outage -> backup badges light -> reserve drops toward two nights -> refuel -> grid returns -> generator stops and fuel is conserved.

## Data and server needs

- Add a `power` block to `TurnContext`: `gridUp`, `cause`, `outageDaysRemaining`, `generatorKw`, `generatorFuelL`, `tankCapacityL`, `burnLPerNight`, `nightsRemaining`, `lowReserveAlert`, `autoTransfer`, `switchConditionPct`, `pausedAssetIds` and export tariff - `get_power_status` (`operations.ts:901-930`) already assembles most of it.
- Add an `automation` block so the switch's rule binding, condition, service fee and resale are first-class rather than regex-mined from records (`automation-plan.ts:193-237`).
- Expose the dependent-machine list with each machine's kW and whether it is on backup, derived from the automation load and `pausedAutomationAssetsForState` (`automation-assets.ts:316-330`).
- Project `lastAutomationNight` executions and generator notice notes (`AUTOMATION_GENERATOR_READY`, `automation-effects.ts:833-843`) into the inbox.
- Return preview details from `refuel_generator` (`litres`, `costCents`, resulting reserve) and from `buy_automation` (capital, maintenance, generation kW, tank litres).
- Surface the low-reserve alert (`power-system.ts:829-833`) with the nights figure, not only as free text.

## Accessibility

- Keyboard path: Hud power card -> panel -> refuel/report dialogs -> drill step list; dialogs trap focus (`action-dialog.tsx:64`).
- Grid state and reserve use text + icon (`Grid: down`), never colour alone; the gauge has a text value and a tick label.
- Litres, kW and nights use tabular figures with units; nights are always marked `est.` when derived from fuel/burn.
- The storm drill is an ordered list with per-step buttons and `aria-current` on the active step, fully screen-reader usable.
- Reduced motion disables the transfer animation, keeping the badge list.

## Player mental model and learnability

- **Prerequisites:** the student knows storms can cut the grid and that powered machines stop without electricity.
- **Likely misconception:** the transfer switch generates power. It only moves the load to the standby generator - the card must say so and attribute the benefit to the machines that keep running.
- **First success:** run the storm drill - report the outage, watch the badges light, refuel - and recover without losing the milker.
- **Teaching order:** grid dependence -> switch versus generator -> the two-night reserve -> the drill -> service.
- **Safe practice:** the storm drill is a practice outage with a step list before a real storm arrives.

## Usability risks

- **Confusing the switch with the generator** - prevention: the distinction note and separate cards; recovery: the Power panel lists generator capacity and switch condition side by side.
- **Running out of fuel at night** - prevention: the two-night tick with an amber band and the low-reserve alert; recovery: refuel from the panel in one click.
- **Unbound rule during an outage** - prevention: the rule chip is visible before the storm; recovery: `Bind rule` while the outage banner is up.
- **Overloading the generator (trust risk)** - prevention: the backup table shows summed load against capacity and marks the overage; recovery: the stopped-machines list offers manual fallbacks.

## Emotional experience and pacing

- **Before:** vulnerability - the farm depends on the grid.
- **During:** controlled urgency - report, transfer, refuel.
- **After:** resilience - the lights and the milker stayed on.
- **Peak and ending:** the moment the backup badge lights on the milker is the peak; grid-return recovery is the ending. Remove helplessness - every outage should have a playbook.

## Juice and feedback moments

- **Transfer event** (level 3 at the first real outage, then 2): the power lamp shifts to backup and the machine badges light one by one; reduced motion: instant badge list; sound: low generator thrum, opt-in.
- **Refuel** (level 1): the fuel gauge rises above the two-night tick; reduced motion: instant gauge; sound: none.
- **Reserve warning** (level 1): the gauge turns amber under two nights; reduced motion: same; sound: none.

## Open questions

- Is the drill fun once and boring after, or does it deserve a repeat?
- Do students grasp the two-night reserve as a planning line rather than a number?
- Should a failed outage ever cost an animal, or only lost production?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy the switch, bind the rule, refuel and report an outage without opening More tools.
- [ ] The two-night reserve line is visible on the fuel gauge.
- [ ] Machines on backup are listed, and machines that stopped are listed with manual fallbacks.
- [ ] The transfer switch is clearly distinguished from the generator asset.
- [ ] The switch's notice-only nature is stated, with the real benefit attributed to powered machines.
- [ ] Power loss and worn condition are recoverable with named actions.
- [ ] Resale updates cash and NAV once.

## Core dependencies (out of scope)

- Fuel burn, generator output, power gating and transfer behavior are engine rules (`power-system.ts:236,477,829-833`).
- Grid outage events come from the environmental/storm system.
- Load calculations come from the automation asset loads (`automation-profiles.ts:181-190`).
- Fuel prices are catalog values (`fuel-pricing.ts`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
  - automation asset cards
- **Still open** (this report's own Gaps):
  - The Power panel is buried in Office > Equipment (`office-dialog.tsx:91-96`, `equipment-desk.tsx:1438`) and is not in the Hud, so the state a storm depends on is two dialogs deep (`farm-summary.tsx:25-93`). - _likely addressed - verify_ (wave: "power & backup card")
  - Grid state is not shown: `PowerPanel` derives `outage risk` from fuel percent and alert severity (`power-plan.ts:318-333`), while the actual `gridUp`, cause and days remaining live in `extendedSystems.power` and are only returned by `get_power_status` (`operations.ts:901-930`). - still open
  - The reserve line is a tank-percent heuristic (`LOW_FUEL_PCT = 25`, `power-plan.ts:23`), not the two-night planning line the engine uses (`power-system.ts:99,829-833`). The nights-left estimate exists only in the separate Power summary (`equipment-desk.tsx:1526-1566`). - still open
  - There is no dependent-machine list and no "running on backup" badge: `backupBadges` returns opaque ids (`power-plan.ts:264-270`), and `pausedAutomationAssetsForState` (`automation-assets.ts:316-330`) is never projected to the UI. - still open
  - The transfer switch and the generator are not distinguished; the same `backup` badge covers both (`power-panel.tsx:191-207`), and nothing states that the switch is notice-only (`automation-assets.ts:744-746`). - still open
  - No storm drill exists, and no phase-aware outage banner ties `report_grid_outage` to the day. - still open
  - `refuel_generator` and `report_grid_outage` are only reachable as specialist actions with raw schema forms (`action-catalog.ts:1250-1265`); there is no refuel control on the Power panel and no preview of litres or delivered cost. - _likely addressed - verify_ (wave: "power & backup card")
  - `WorkforcePanel` shows neither the chores that fell back to manual nor the 0.1 h/day residual (`workforce-panel.tsx`). - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Power panel now reads the power seam with Grid up/DOWN, cause, outage days, engine fuel, capacity, reserve hours, transfer-switch state, nights-of-backup gauge against the 2-night target, paused automation and Refuel/Report outage buttons (`power-panel.tsx:123-260`), and the HUD shows grid state (`farm-summary.tsx:266-272`); it is still inside the Equipment desk (`equipment-desk.tsx:2480`), the `LOW_FUEL_PCT` heuristic still exists (`power-plan.ts:23,431`), and no storm drill was found.
