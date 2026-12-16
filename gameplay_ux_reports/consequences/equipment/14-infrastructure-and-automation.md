# Infrastructure and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/14-infrastructure-and-automation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - each node is individually strong (asset watch with affects and enabling tools, automation rules with a nightly log, the power seam with paused automation, sensor coverage and read bands, drainage retention), but they are scattered across five desks with no Infrastructure desk, no load-shed plan, no sensor-drift-to-decision link, and no separation of a repaired asset from the loss it leaves behind.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/14-infrastructure-and-automation.e2e.ts` · 10 expected · 4 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Due-day and failure state per asset kind are visible with the field or livestock work… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/affects\|blocks\|no dependent/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--be41f-r-livestock-work-they-gate-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--be41f-r-livestock-work-they-gate-/error-context.md) |
| Drainage blockage is shown with the downstream fields and structures | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--e2ccf-ream-fields-and-structures-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--e2ccf-ream-fields-and-structures-/error-context.md) |
| Fence failure reaches livestock escape and predation through the asset state | gap holds | gap: the fence is one asset row - gates live on Security and predation on Animals with no shared asset state, so no escape or predation consequence is carried from its failure (report; F1: predationRisk never reads failedInfrastructureKinds or the perimeter_fence structure) [assertion: Error: expect(locator).toBeVisible() failed] |
| Power load versus backup capacity is shown before and during an outage | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/within backup\|backup capacity/i).first() · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--62f2d-efore-and-during-an-outage-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--62f2d-efore-and-during-an-outage-/error-context.md) |
| Sensor readings carry a noise band and drift age, and any decision made on them says so | gap holds | gap: sensor rows show a confidence percentage, last read and expiry, but no noise band text, no drift age since calibration and no list of the decisions that used them (report; F4: the drift notice names an unregistered recalibrate_sensor tool, so the 3,500c recovery is unreachable) [assertion: Error: expect(locator).toBeVisible() failed] |
| Automation service and annual maintenance post once and clear only the condition alert | gap holds | gap: automation service is only a service-queue table - there is no "service this control" deal with its condition gain and what resumes, so clearing the condition alert versus resolving the job is never distinguished (report; gate 9 proves annual maintenance posts once per asset-year and Night wear once per asset per Night) [assertion: Error: expect(locator).toBeVisible() failed] |
| Repairs, maintenance, energy and liability entries reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--a1bf6-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-013/consequences-equipment-14--a1bf6-concile-once-in-the-ledger-/error-context.md) |
| No raw asset kind, automation id or JSON appears on a player surface; each asset is… | gap holds | gap: asset rows lead with raw mono ids beside the kind badge; no disclosure separates the id from the kind name [assertion: Error: expect(locator).toBeVisible() failed] |
| Sensor kind, outage cause and energy site kind come from bounded pickers with defaults;… | gap holds | gap: no sensor-kind, outage-cause or energy-site picker exists - the desk lists records instead of offering a bounded choice with a default (report; F4: sensor recovery names a tool that is not registered) [assertion: Error: expect(locator).toBeVisible() failed] |
| The repair dialog shows the deal (cost, condition gain, dependent work resumed, cash… | gap holds | gap: the asset row offers a repair only when an enabling tool is available and never shows parts, downtime, expected condition gain or the dependent work resumed, and no repair receipt is kept (report; gate 7 prices repair_infrastructure_asset and repair_structure, and the asset stays failed until the paid clear) [assertion: Error: expect(locator).toBeVisible() failed] |
| The repair dialog is 360 px overflow-free and axe serious/critical clean, and due,… | gap holds | gap: there is no repair dialog to test, and sensor drift is not stated in words anywhere, so a drifted state cannot be read without its bar (report; F4: drift can only be cleared by an unregistered tool) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Due-day and failure state per asset kind are visible with the field or livestock work…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/affects|blocks|no dependent/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Drainage blockage is shown with the downstream fields and structures` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Drainage', { exact: true }) resolved to 2 elements:.
- **New truth** - `Power load versus backup capacity is shown before and during an outage` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText(/within backup|backup capacity/i).first() · Expected: visible · Timeout: 20000ms.
- **New truth** - `Repairs, maintenance, energy and liability entries reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.



### Notes

- `getByText(/affects|blocks|no dependent/i)` was not found in 20000ms; the Infrastructure watch rows read e.g. `Machine chisel_plow_12ft degraded condition 60% due day not published Field access`, with no affects/blocks wording.
- Strict-mode ambiguity: `getByText('Drainage', { exact: true })` matched 2 elements (the Field conditions `<dt>Drainage</dt>` and the card title `<div>Drainage</div>`).
- `getByText(/within backup|backup capacity/i)` was not found in 20000ms; the Power & backup panel says "Power assets are reported but no backup generator or transfer switch is, so an outage has nothing to fall back on." and "No backup, standby or transfer-switch assets reported."
- Strict-mode ambiguity: `getByText('Year boundary')` matched 2 elements (the heading and the "No carryover is reported yet…" paragraph).
<!-- test-run-evidence:end -->

## What the prompt asks for

- The baseline: ditch, culvert, lane, field entrance, fence, gate, well, pump and generator with condition, due day and failure stamps; automation install state and power load; sensor noise and outage; energy sites; compliance standing.
- Named limits: due-day cycles per kind, `AUTOMATION_POWER_KW` per control, generator backup capacity, sensor noise multipliers, maximum outage days.
- First effects: blocked drainage, an uninteractable field, a fence gap, a pump down, a generator that will not transfer, a drifted soil-moisture reading.
- Compounding and spread: decay, overdue debt, flood loss, escape and predation, trafficability loss, cascading outage cost, drift error and energy shortfall.
- Year-boundary memory: condition, failed and overdue stamps, blockage, escape liability, drift, outage debt.
- First warnings with cause, ids, deadline and action: due notice, failed asset, drainage alert, predation alert, automation condition alert, low generator reserve.
- Recovery once and bounded: inspect, repair, clear the outlet, service the generator, service a control, replace or recalibrate a sensor, build or retire an energy site.
- Buyer and ledger consequences: failed assets and unsafe dependent output discounted or refused; one reconciliation of repairs, annual maintenance, energy settlement, liabilities and NAV.
- Guided surfaces: Infrastructure desk, drainage card, fence and predation card, Automation panel, Sensors panel, Power and energy panel, alert inbox.
- Manual asset/kind/sensor/automation pickers; AI cockpit with the asset call, condition and state deltas, and refused actions with their code.
- Accessibility: keyboard path, icon-plus-text due/failed/blocked/drifted/shed, %/kW/mm/days/$, reduced motion, tooltips, 360 px and axe-clean repair dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Asset list by kind with condition, service state, affects and due day | yes | partial | no | `Infrastructure watch` (`water-desk.tsx:1981-2100`); `assetWatchRows` (`water-plan.ts:1208-1250`); `AssetWatchDeskView` (`protocol.ts:1990-1998`) |
| Blocked field access named with its asset | yes | partial | no | Blocked banner (`water-desk.tsx:1987-2020`); `blockedAccessRows` (`water-plan.ts:1256-1263`) |
| Drainage flow, retention and blocked outlet | yes | partial | no | Drainage card (`water-desk.tsx:1772-1930`); retention basis (`:1825-1880`); `drainageFacts` (`:351-357`) |
| Fence, gates and perimeter | partial | partial | no | Gate access (`security-desk.tsx:589-640`); perimeter (`protocol.ts:2192-2198`) |
| Predation risk and control | partial | partial | no | Per-herd predation (`animals-desk.tsx:1332-1362`); wildlife chips (`field-desk.tsx:1530-1560`) |
| Automation assets with condition, load and rule | yes | partial | no | Automation card (`equipment-desk.tsx:2006-2135`); `AutomationDeskView` (`protocol.ts:2043-2070`) |
| Rule binding, catalogue and plain summaries | yes | partial | no | Rule drawer (`equipment-desk.tsx:2079-2130`); catalogue (`:2281-2320`); `ruleSummary` (`automation-plan.ts:728-734`) |
| Power load versus backup and paused automation | yes | partial | no | `PowerSeamBlock` (`power-panel.tsx:173-249`); `PowerSeamReadout` (`power-plan.ts:66-83`) |
| Load-shed plan with ordered groups | no | no | no | Only the post-hoc paused list (`power-panel.tsx:231-249`) |
| Nightly log of what ran, failed or was skipped | yes | partial | partial | `automationLogEntries` (`automation-plan.ts:379-419`); card (`equipment-desk.tsx:2414-2470`) |
| Sensor list with last read, coverage, noise and expiry | yes | partial | no | `sensorRows` (`sensor-plan.ts:57-160`); field sensors (`field-desk.tsx:1591-1620`); coverage (`info-desk.tsx:1147-1170`) |
| Sensor read bands and forecast skill | yes | partial | no | `readBands` (`sensor-plan.ts:444-490`); `forecastSkill` (`:547-585`) |
| Sensor drift attributed to a decision | partial | no | no | `adviceSourceRows` (`sensor-plan.ts:260-284`); no per-decision attribution |
| Energy sites with contract and decommission liability | yes | partial | no | Energy & export (`water-desk.tsx:1282-1420`); `energySiteRows` (`water-plan.ts:1287-1335`) |
| Repair/service deal and receipt | partial | partial | partial | Generic action dialog (`action-dialog.tsx:400-520`, `:883-1010`) |
| Year-boundary infrastructure record | no | no | no | No panel reads the failure history at the boundary |

Legend: yes = surfaced and reachable; partial = some of it is shown or only in one mode; no = not surfaced in that mode.

## Gaps

- There is no Infrastructure desk: the office tabs route infrastructure work to Water & Energy, Equipment, Security, Fields and Info (`office-dialog.tsx:65-230`; `DESKS` at `:254-290`), so no single place leads from an asset to its downstream fields, livestock and automation.
- The asset watch row offers a repair only when `enablingTool` resolves to an available action; otherwise it says repair is unavailable in this phase (`water-desk.tsx:2013-2020`). It never shows the parts, downtime or expected condition gain the prompt asks for.
- The automation card exposes per-control power draw (`protocol.ts:2011`, `automation-plan.ts:505-673`) but not "what this control does when power is short"; the paused list appears only after the fact (`power-panel.tsx:231-249`), with no shed-load control.
- Automation service and annual maintenance are only a service queue table (`equipment-desk.tsx:2757-2805`); there is no "service this control" deal with the condition gain and what resumes.
- Sensor rows carry last read, noise multiplier and expiry (`sensor-plan.ts:57-160`), but there is no drift age since calibration and no list of decisions that used a reading; `adviceSourceRows` (`:260-284`) only lists sources.
- Fence failure does not visibly reach livestock escape and predation: gates live on Security (`security-desk.tsx:589-640`) and predation on Animals (`animals-desk.tsx:1332-1362`), with no shared asset state between them.
- The drainage card lists per-field drainage facts and retention (`water-desk.tsx:1772-1930`), but not the downstream fields and structures a blocked ditch or culvert would flood.
- `pausedAutomation` badges carry asset id, kind and load (`power-panel.tsx:237-248`) but do not link to the control or its service action.
- A repair is treated as recovery: the asset's condition clears, but the crop or livestock loss that already posted is not kept visibly separate in the same surface.
- There is no year-boundary infrastructure panel for condition, failed stamps, blockage, escape liability, drift or outage debt.
- Energy sites can be converted or built (`action-catalog.ts:1257-1281`) but there is no guided retire path on the desk; the decommission liability is shown as a number only (`water-desk.tsx:1349-1355`).

## Proposed UX

- One Infrastructure desk with three stacked cards: "Assets" (grouped by kind, each row: kind in words, id in a disclosure, condition ring, due/overdue, service state, affects chips, one Repair verb), "Automation" (controls with rule, load and last run), and "Sensors" (installed, drift, band).
- Put a per-day priority strip at the top: one "today's most costly clock" line (overdue ditch, failed pump, drifted sensor, automation past due) with the action inline, so the desk shows one priority rather than every clock (`water-desk.tsx:1981-2100` already has the data).
- Repair/service dialog: asset summary, parts and labour, downtime, expected condition gain, dependent work resumed, cash before → after, Confirm, then a receipt that keeps "asset repaired" and "output loss remains" as two separate lines (`action-dialog.tsx:883-1010` is the receipt shell to extend).
- Power panel: add a load budget bar and a "Shed load" control with named groups in a stated order; show what will stop before the button is pressed, then the paused chips after.
- Sensors: each row gets a drift chip (noise multiplier x calibration age), its band, and a "Used by" list linking to the decisions and advice that read it; a Recalibrate verb prefills the sensor (`recalibrate_sensor`, `machinery-repair.ts:651`).
- Fence and predation: one card that joins the gate/asset condition to the herd predation band, with a guardian/control verb, instead of two desks.
- Drainage: on a blocked ditch or culvert, list the downstream fields, structures and lanes with a flood-risk chip and a "Clear outlet" verb (`get_drainage_status`, `infrastructure.ts:959`; `repair_tile`, `:1047`).
- Automation: each control expands to "job it runs, power draw, condition vs service threshold, what it does when power is short", with Bind rule / Service / Sell verbs (`set_automation`, `operations.ts:388`; `service_automation`, `:788`).
- Energy: a site row with generation profile, contract status, decommission liability and a guarded "Retire" verb.
- Keep the detail one layer down: the desk lists assets; the dossier is a drawer.

## Data and server needs

- `InfrastructureDeskView` already carries `assetWatch`, `machines`, `structures`, `gates`, `perimeter`, `power`, `binDustRisk`, `winterisation`, `automation` and `derived` (`protocol.ts:2158-2242`); the desk can be assembled from it without engine changes.
- `AssetWatchDeskView` has `serviceState`, `affects`, `enablingTool` and `pausedWorkOrderIds` (`protocol.ts:1990-1998`); grouping by `affects` is a UI join.
- `AutomationDeskView` has `assets`, `rules`, `ruleKinds`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour` and `lastNight` (`protocol.ts:2043-2070`); the load budget is already a published comparison.
- Sensor drift age is not published: `sensorRows` has `noiseMultiplier`, `lastRead` and expiry (`sensor-plan.ts:57-160`), so a calibration date must be added to the sensor projection before drift age can be shown honestly.
- Existing tools to wire: `register_infrastructure_asset` (`infrastructure.ts:137`), `inspect_infrastructure_asset` (`:263`), `repair_infrastructure_asset` (`:303`), `get_infrastructure_status` (`:420`), `get_structure_status` (`:477`), `get_bin_safety_status` (`:510`), `get_winterisation_status` (`:595`), `repair_burst_pipe` (`:655`), `refuel_generator` (`:759`), `protect_flood_assets` (`:847`), `get_drainage_status` (`:959`), `repair_tile` (`:1047`); `get_automation_status` (`operations.ts:846`), `get_power_status` (`:944`), `buy_sensor` (`info-economy.ts:274`), `get_sensors` (`:429`), `recalibrate_sensor` (`machinery-repair.ts:651`).
- Elysia/protocol: a `SensorDriftView` and a `DownstreamImpactView` (asset → fields, herds, automation) would let the desk show drift and spread without client-side inference.

## Accessibility

- Keyboard path: Infrastructure desk → kind filter → asset row → action → confirm → receipt; asset rows are list items with buttons (`water-desk.tsx:2037-2100`) and the kind filter is a select (`records-dialog.tsx:60-68` is the pattern).
- Due, failed, blocked, drifted and shed states are icon plus words with numbers (`water-desk.tsx:2049-2075`; `power-panel.tsx:160-171`), so a condition bar's fill is never the only signal.
- Units are always shown: %, kW, mm, days and $ (`power-panel.tsx:173-194`; `water-desk.tsx:2050-2075`).
- Reduced motion: the asset list updates in place and an outage banner must not pulse; the current components have no animation, so the fallback is the default.
- 360 px: the automation table and the power asset table are the overflow risks (`equipment-desk.tsx:2136-2170`; `power-panel.tsx:394-431`); stack them into rows at narrow widths.
- The repair dialog must keep focus on open and return it to the asset row on close; the generic dialog already traps and restores focus (`action-dialog.tsx:217-230`).

## Player mental model and learnability

- **Prerequisites:** infrastructure needs upkeep; a failure can spread; automation depends on power; a sensor can be wrong.
- **Likely misconception:** "if the asset is repaired, the problem is over." The desk must keep the downstream loss visible and separate from the asset condition (`water-desk.tsx:2001-2020` names the block; the loss is elsewhere).
- **First success:** clearing a blocked ditch before a storm and watching the flood-risk chips fall (`water-desk.tsx:1772-1930`).
- **Teaching order:** inspect and due day → clear and repair → spread to fields and livestock → power and automation → sensors and drift → energy and decommission.
- **Safe practice:** practice mode; inspections are free; repairs are quoted; a load-shed plan can be rehearsed before an outage.

## Usability risks

- **A due notice is dismissed because nothing has failed yet** - prevention: show overdue days and the consequence that follows, not just a badge (`water-desk.tsx:2062-2075`); recovery: inspect and repair.
- **A sensor is trusted because it reports a number** - prevention: each reading carries its band and drift age and advice marks when it used a sensor (`sensor-plan.ts:444-490`); recovery: recalibrate.
- **An automation is believed covered during an outage** - prevention: compare load to backup before the outage (`power-panel.tsx:195-202`); recovery: shed load in a stated order.
- **A repair is believed to restore the crop or livestock loss** - prevention: journal shows asset recovery separately from output loss; recovery: the loss stays in the year record.
- **An asset row is disabled with no reason a player can act on** - prevention: state the reason in text and keep the enabling action beside it (`water-desk.tsx:2013-2020`); recovery: the asset stays selected.
- **A missing sensor reading is read as a real number** - prevention: "not published - sensor down" with the last reading and age (`field-desk.tsx:1600-1608`); recovery: the decisions that used it are marked and recalibration replaces it.

## Emotional experience and pacing

- **Before:** the calm of a maintained farm with a faint awareness of many clocks.
- **During:** competent, methodical work - inspect, clear, repair, service.
- **After:** relief when a cascade is prevented; a sober check when it was not.
- **Peak and ending:** the peak is a storm survived because a ditch was cleared and a generator transferred; the ending is the year-boundary infrastructure record. Remove overwhelm: one priority per day, not every clock at once.

## Juice and feedback moments

- **Drainage cleared** (level 2): the flow indicator opens and the flood-risk chips drop field by field; reduced motion: final chips; sound: a water rush, opt-in.
- **Generator transfers** (level 3, milestone): the power panel flips to backup and the automation chips relight in order; reduced motion: final chips; sound: a relay thunk and engine catch, opt-in.
- **Sensor recalibrated** (level 2): the band narrows and the drift chip resets; reduced motion: final band; sound: a soft beep, opt-in.
- **Automation service** (level 1): the condition ring fills to the serviced value and the due badge clears; no sound.

## Open questions

- How many infrastructure assets can a student track before the desk becomes noise?
- Should automation be a power budget the player tunes, or a set of on/off switches?
- How honest should a sensor be about its own error - always, or only after drift is discovered?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Due-day and failure state per asset kind are visible with the field or livestock work they gate.
- [ ] Drainage blockage is shown with the downstream fields and structures.
- [ ] Fence failure reaches livestock escape and predation through the asset state.
- [ ] Power load versus backup capacity is shown before and during an outage.
- [ ] Sensor readings carry a noise band and drift age, and any decision made on them says so.
- [ ] Automation service and annual maintenance post once and clear only the condition alert.
- [ ] Repairs, maintenance, energy and liability entries reconcile once in the ledger.
- [ ] No raw asset kind, automation id or JSON appears on a player surface; each asset is named by kind in words with its id only in a disclosure.
- [ ] Sensor kind, outage cause and energy site kind come from bounded pickers with defaults; an unpublished value reads "not published", not 0.
- [ ] The repair dialog shows the deal before Confirm and ends in a receipt with "Do another".
- [ ] The repair dialog is 360 px overflow-free and axe serious/critical clean, and due, failed and drifted states read without the condition bar.

## Core dependencies (out of scope)

- Condition decay, service factors, drainage effects, predation, power, automation effects, sensor drift and energy generation are engine models; the UI displays them.
- Due days, asset kinds, maintenance charges, decommission liability and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
