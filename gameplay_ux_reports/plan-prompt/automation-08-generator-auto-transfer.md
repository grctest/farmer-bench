# Generator auto-transfer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/automation-08-generator-auto-transfer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Power & backup panel is the strongest automation surface in the dashboard: grid status with text, generator capacity and fuel, automation load, transfer-switch state, a backup-reserve gauge with the two-night target labelled an estimate, paused automation, alerts, and Refuel/Report-outage verbs, with the generator-versus-switch distinction written out and a glossary entry for each; but there is no storm drill, no per-machine "running on backup" badge, no list of stopped machines with manual fallbacks, and the switch's own card never states that it is notice-only.

## What the prompt asks for

- Resilience visible: grid status, generator capacity, fuel reserve, and which powered machines ride on backup.
- The reserve taught: fuel burns each night the generator runs, and two nights is the warning line.
- The outage as a drill the player can practise: report, watch the transfer, refuel, recover.
- The transfer switch distinguished from the plain generator infrastructure asset - the switch moves the load.
- The effect kept honest: the switch is notice-only; the payoff is the other machines that keep running.
- A Power card in the HUD, a Transfer switch card in Holdings, a storm alert, and a "running on backup" badge on dependent machines.
- Buy/bind/service/sell, refuel and report-outage verbs.
- A bounded refuel (litres to tank capacity, default fill-to-reserve) with cost and resulting nights; a one-click outage report with an explicit confirm sentence; drill steps as buttons.
- A fuel gauge with the two-night reserve line, estimated nights remaining, and a backup machine list.
- A transfer switch card with condition, rule chip, last transfer, and the notice-only explainer.
- A storm drill panel and a distinction note.
- Warnings: grid down, reserve under two nights, worn out, no rule, duplicate purchase.
- Receipts for Buy, Refuel and Service kept on the Power card; the deal visible before commitment ("capital X¢ - generator N kW, tank M L - protects: milker, dryer, barn lights" / "40 L = X¢ - reserve 1.2 -> 3.4 nights").
- An empty state: "No standby power. Storms can stop every powered machine; a transfer switch costs X¢."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid status with text, not colour alone | partial | partial | no | `power-panel.tsx:158-172`; HUD line `farm-summary.tsx:344-362` |
| Generator capacity, fuel, reserve hours, transfer switch | partial | partial | no | `power-panel.tsx:174-190`; seam `power-plan.ts:76-90` |
| Backup reserve gauge with two-night line, labelled estimate | yes | yes | no | `power-panel.tsx:210-230`; `GENERATOR_LOW_RESERVE_NIGHTS` `power-plan.ts:86`, `:148-149` |
| Machines riding on backup / running-on-backup badge | partial | partial | no | paused list only `power-panel.tsx:231-247`; HUD paused count `farm-summary.tsx:355-362` |
| Stopped machines with manual fallbacks | no | no | no | only the paused asset badges `power-panel.tsx:238-245` |
| Transfer switch card with condition, rule, last transfer | partial | partial | no | generic asset card `equipment-desk.tsx:2175-2272`; rule raw `:2183-2186` |
| Notice-only nature stated on the switch card | no | no | no | engine message `automation-effects.ts:826-840`; glossary `glossary.ts:532-537`; not on the card |
| Distinction note (generator vs switch) | partial | partial | no | `power-panel.tsx:204-208`; glossary `glossary.ts:525-537` |
| Storm drill with step list | no | no | no | no drill anywhere |
| Report outage verb with explicit confirm | partial | partial | no | `report_grid_outage` `operations.ts:895-945`; button `power-panel.tsx:257-262`; the form asks for days |
| Refuel verb with cost and resulting nights | partial | partial | no | `refuel_generator` `infrastructure.ts:759-840`; button `power-panel.tsx:248-256`; generic preview only |
| Refuel bounded by tank capacity, default fill-to-reserve | no | no | no | litres is a bare number `infrastructure.ts:765-770`; no capacity in the seam |
| Buy verb with preview (generator kW, tank, protected machines) | no | partial | no | no catalog entry; tool index over `buy_automation` `operations.ts:674-735` |
| Service verb | partial | partial | no | `equipment-desk.tsx:2239-2255`; `operations.ts:788-842` |
| Sell verb with resale and capacity removal | partial | partial | no | Sell `equipment-desk.tsx:2257-2268`; power cleared `automation-assets.ts:620-640` |
| Alerts (grid down, low reserve, worn, no rule) | partial | partial | no | `power-panel.tsx:435-457`; alerts `automation-assets.ts:730-760` |
| Receipt kept on the Power card | no | no | no | generic receipt stage only `action-dialog.tsx:880-960` |
| Empty state | partial | partial | no | "No power, fuel, generator, backup or outage records reported." `power-panel.tsx:318-323` |
| AI outage response and refuelling | no | no | no | trace names tools only `decision-trace-panel.tsx:70-90,135` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No storm drill exists: there is no practice outage, no step list and no guided sequence (report -> transfer -> refuel -> restore). The only outage control is the `report_grid_outage` form reached from the panel button (`power-panel.tsx:257-262`, `operations.ts:895-945`), and it asks for a day count rather than offering a drill.
- No per-machine backup badge. The panel lists automation assets that are *paused* by power (`power-panel.tsx:231-247`) and the HUD counts them (`farm-summary.tsx:355-362`), but nothing marks a machine as running on generator power, and nothing lists machines that stopped with a manual fallback.
- The transfer switch's notice-only nature is not on its card: the engine message says the notice changes no state (`automation-effects.ts:826-840`) and the glossary explains the switch (`glossary.ts:532-537`), but the asset card only shows a raw `security` rule and a last-run reason (`equipment-desk.tsx:2183-2186`, `:2229-2234`).
- The switch asset card shows `0 kW` because its profile power is zero (`automation-profiles.ts:148-159`, badge `equipment-desk.tsx:2195-2197`), which can read as "does nothing" without the explainer beside it.
- Refuel is unbounded in the UI and in the engine: litres is a bare number (`infrastructure.ts:765-770`) with no tank capacity in the power seam (`power-plan.ts:76-90`), no default fill-to-reserve, and the preview reports litres, cost and new fuel level but not the resulting nights (`infrastructure.ts:815-820`).
- Report-outage has no explicit confirm sentence and no cause picker in player words; the days field is required and the cause is free text (`operations.ts:900-930`).
- No receipt is kept on the Power card; the generic action dialog shows one and it disappears on close (`action-dialog.tsx:880-960`).
- The buy decision has no desk entry: `buy_automation` has no catalog definition (`action-catalog.ts`), so the generator's 20 kW, 200 L tank and the machines it protects are never previewed; the generator capacity and tank come from the profile (`automation-profiles.ts:148-159`).
- The "protects: milker, dryer, barn lights" list does not exist; the panel shows total load only (`power-panel.tsx:182-184`).
- The empty state is generic and does not name the switch's cost (`power-panel.tsx:318-323`).
- The HUD has no Power card, only a line inside Run details (`farm-summary.tsx:344-362`).

## Proposed UX

- **Power card promoted to the HUD** (collapsed to one line, expandable): grid lamp with text, `20 kW generator · 120 L`, `backup reserve 3.4 nights (est.)` with the two-night marker, and `2 machines on backup` or `all machines on grid`.
- **Transfer switch card** in Holdings: condition gauge with the 10% marker, rule chip "Storm response · bound", last transfer ("Day 12 · transferred to backup"), and the notice-only line: "This switch moves power; it does not produce anything. The benefit is the machines that keep running."
- **Storm drill panel**: four buttons - "Report an outage", "Watch the transfer", "Refuel", "Restore the grid" - each a real call with a confirm sentence ("Mark the grid down for this farm for 2 nights?") and a one-line result. Usable by keyboard and screen reader as an ordered list.
- **Backup machine list**: each dependent machine with its kW, its state ("on backup" / "stopped - no power"), and a manual fallback verb where one exists.
- **Refuel dialog**: a slider bounded by tank capacity, defaulted to fill-to-reserve, with "40 L = X¢ - reserve 1.2 -> 3.4 nights (est.)" before the button; the receipt kept on the card.
- **Buy preview**: "2,800,000¢ - generator 20 kW, tank 200 L - protects: milker, dryer, barn lights" with the current load and which assets would ride on it.
- **Empty state**: "No standby power. Storms can stop every powered machine; a transfer switch costs 2,800,000¢."

## Data and server needs

- Publish the generator tank capacity and the per-night burn on the power seam so refuel can be bounded and the resulting nights previewed (`power-plan.ts:76-90` carries reserve hours but no tank).
- Publish per-machine power state (on grid / on backup / stopped) instead of only the paused-asset list.
- Publish a `lastTransfer` stamp and the switch's notice-only effect class on the automation asset row (`AutomationAssetDeskView` `protocol.ts:1968-1990` drops it).
- Publish the generator profile (kW, tank, capital) and the 0-head/asset-cap state to the buy form.
- Add `buy_automation` and richer `set_automation` catalog actions with pickers.
- Bound `refuel_generator` by tank capacity in the engine, or return the capacity so the UI can refuse an overfill.
- Give `report_grid_outage` a one-click drill mode with a default days value and a confirm sentence.
- Keep a receipt on the power slice so the card can show the last settlement.

## Accessibility

- Keyboard path: HUD Power card -> drill buttons -> dialogs; the action dialog traps focus and restores it (`action-dialog.tsx:217-230`).
- Grid state and reserve use text + icon, never colour alone (`power-panel.tsx:158-172`; `RiskBadge`).
- Litres, kW and nights use tabular figures with units (`power-panel.tsx:174-190`).
- The drill is an ordered list of buttons with an accessible result per step, not a paragraph.
- Reduced motion: no transfer animation; the badge list updates instantly.
- At 360 px the grid lamp, gauge and machine list stack in one column; the panel already wraps (`power-panel.tsx:158-263`).
- Axe: the reserve gauge is a progress element with a value text (`game-ui.tsx:172-205`); a disabled drill button must announce why.

## Player mental model and learnability

- **Prerequisites:** storms can cut the grid, and powered machines stop without electricity.
- **Likely misconception:** the transfer switch generates power. It only moves the load to the standby generator, so the card must say "this switch moves power; it does not produce a product" and attribute the benefit to the machines that keep running.
- **First success:** run the storm drill - report the outage, watch the backup badges, refuel - and recover without losing the milker.
- **Teaching order:** grid dependence -> switch versus generator -> the two-night reserve -> the outage drill -> service.
- **Safe practice:** the drill is a practice outage with a step list before a real storm.

## Usability risks

- **Confusing the switch with the generator** - prevention: the distinction note and separate cards; recovery: capacity and switch condition side by side.
- **Running out of fuel at night** - prevention: the two-night line with an alert; recovery: refuel one click away.
- **An unbound rule during an outage** - prevention: the rule chip visible before the storm; recovery: "Bind rule" while the banner is up.
- **Overloading the generator** - prevention: the load against capacity; recovery: the stopped-machine list offers manual fallbacks.
- **Estimated nights dressed as settled** - prevention: "(estimate)" on the reserve and the two-night line labelled a planning guide; recovery: the next burn line replaces it.
- **A missing fuel reading read as empty or full** - prevention: "fuel not available" and the reserve line hides; recovery: the card links to the generator asset.
- **A refuel dialog that traps the player** - prevention: Escape with a discard guard naming unsaved litres and focus return to the gauge (`action-dialog.tsx:217-230`); recovery: the field keeps its last value.

## Emotional experience and pacing

- **Before:** vulnerability - the farm depends on the grid.
- **During:** controlled urgency - report, transfer, refuel.
- **After:** resilience - the lights and the milker stayed on.
- **Peak and ending:** the moment the backup badge lights on the milker is the peak; the grid-returns recovery is the ending. Remove helplessness - every outage has a playbook.

## Juice and feedback moments

- **Transfer event** (level 3, milestone only): the power lamp shifts to backup and the machine badges light one by one; reduced motion: instant badge list; sound: low generator thrum, opt-in.
- **Refuel** (level 1): the gauge rises above the two-night line; reduced motion: instant gauge; sound: none.
- **Reserve warning** (level 1): the gauge turns amber under two nights; reduced motion: same; sound: none.

## Open questions

- Is the drill fun once and boring after, or does it deserve a repeat?
- Do students grasp the two-night reserve as a planning line?
- Should a failed outage ever cost an animal, or only lost production?

## Acceptance criteria

- [ ] A student can buy the switch, bind the rule and respond to an outage without reading JSON or a tool name.
- [ ] Purchase, refuel and service show a preview and a confirmation.
- [ ] Outage and fuel events appear in the journal and are inspectable.
- [ ] The two-night reserve line is visible on the gauge.
- [ ] Machines on backup are listed, and stopped machines are listed with manual fallbacks.
- [ ] The switch is clearly distinguished from the generator infrastructure asset.
- [ ] The switch's notice-only nature is stated, with the benefit attributed to powered machines.
- [ ] Power loss and worn condition are recoverable with named actions.
- [ ] Resale updates cash and NAV once.
- [ ] Refuel is bounded by tank capacity, unit-labelled in litres, and previews cost and resulting reserve nights.
- [ ] Reserve nights are labelled an estimate until measured, and a missing fuel reading says "fuel not available" rather than 0 nights.
- [ ] The drill step list is usable with a keyboard and a screen reader.
- [ ] At 360 px the Power card and dialogs do not overflow horizontally, and axe is clean with the refuel dialog open.

## Core dependencies (out of scope)

- Fuel burn, generator output, power gating and transfer behaviour are engine rules.
- Grid outage events come from the environmental and storm systems.
- Load calculations come from the automation asset loads.
- Fuel prices are catalog values.
- Tank-capacity enforcement on refuel is an engine rule the UI can only display.
