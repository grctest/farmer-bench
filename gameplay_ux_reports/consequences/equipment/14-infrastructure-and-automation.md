# Infrastructure and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/14-infrastructure-and-automation.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a clear read/act asymmetry. The read side is substantial: `automationStatusSlice` publishes condition, service-due flags, service cost/day and kW (`automation-plan.ts:423-560`), `sensorRows` publishes noise multipliers (`sensor-plan.ts:84-156`), the Water & Energy desk shows infrastructure assets, drainage and sensor confidence (`water-desk.tsx:419-510,1715-1727,1911-1934`), and the power panel reads the authoritative power seam (`power-panel.tsx:144-223`). The act side is thin: the action catalog has `repair_machine` but no inspect/clear-drainage/repair-fence/service-automation/recalibrate-sensor verbs (`action-catalog.ts:765`). The notable new finding is this asymmetry — the dashboard can tell you exactly which asset is overdue and what it gates, but offers no curated way to fix most of them, so the prompt's core loop stalls at "notice".

## What the prompt asks for

- Baseline: ditch, culvert, lane, field entrance, fence, gate, well, pump and generator with condition, due day and failure stamps; automation install state and power load; sensor noise/outage; energy sites; compliance standing.
- Limits: due-day cycles per kind, `AUTOMATION_POWER_KW` per control, generator backup capacity, sensor noise multipliers and maximum outage days.
- First effect: blocked drainage, an uninteractable field, a fence gap, a pump down, a failed transfer or a drifted soil-moisture reading.
- Compound: condition decay, overdue debt, flood loss, escape/predation risk, trafficability loss, cascading outage cost, drift error and energy shortfall.
- Spread: a blocked culvert floods fields and structures, a pump failure stops irrigation and milking, overloaded backup sheds automation, drift corrupts irrigation and advice.
- Persistence: condition, failed/overdue stamps, blockage, escape liability, drift and outage debt after the year boundary.
- First-warning surfaces: due notice, failed asset, drainage alert, predation alert, automation condition alert and low generator reserve — cause, ids, deadline, action.
- Recovery once and bounded: inspect, repair, clear the outlet, service the generator/control, replace/recalibrate a sensor, build/retire an energy site.
- Buyer parity: failed assets and unsafe dependent output discounted or refused; no caller label launders them.
- Deal before commitment: cost, parts, downtime, expected condition gain and the dependent work that resumes; unknown values "not published", never 0.
- In-dialog receipt with settled condition, failure stamp cleared or kept, field/livestock state and power state; a 360 px repair dialog that is axe clean, with due/failed/drifted states readable without the condition bar.

## Current UX support

Legend: yes = named surface; partial = generic value/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Infrastructure list by kind with condition, due day, failed flag | partial | partial | no | `src/_astro/src/components/game/water-desk.tsx:466-480,2128-2137`; `assetWatchRows` `:477`; gate condition `src/_astro/src/components/game/security-desk.tsx:593-666` |
| Drainage status with blocked flag and downstream fields | partial | partial | no | `drainageFacts` `water-desk.tsx:353`; drainage assets/records `:469-477,1911-1934` |
| Fence/gate condition and predation band | partial | partial | no | Gate condition gauges `security-desk.tsx:621-666`; fence records `water-desk.tsx:36-42` |
| Automation panel: controls, power draw, condition, service | yes | partial | no | `automationStatusSlice` `src/_astro/src/game/automation-plan.ts:423-560`; `serviceQueue` `:283`; log `automationLogEntries` `:381` |
| Sensors: last reading, noise band, drift, decisions using it | partial | partial | no | `sensorRows` `src/_astro/src/game/sensor-plan.ts:84-156`; confidence view `water-desk.tsx:20,465,1715-1727` |
| Power load vs backup, outage banner and reserve | yes | partial | no | `powerSeamReadout` `src/_astro/src/game/power-plan.ts:119`; `power-panel.tsx:144-223` |
| Curated inspect/repair/clear/service/replace actions | no | partial | no | Only `repair-machine` `src/_astro/src/game/action-catalog.ts:765`; no infrastructure verbs |
| Repair deal: cost, parts, downtime, condition gain, work resumed | no | no | no | No projected repair dialog for infrastructure; generic receipt `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| In-dialog receipt with failure stamp and dependent state | partial | yes | no | Receipt stage generic `action-dialog.tsx:1043,1129`; no infrastructure receipt branch |
| Drainage blockage reaching fields and structures | partial | partial | no | Drainage records shown `water-desk.tsx:1917-1934`; downstream gating not composed |
| Fence failure reaching livestock escape/predation | partial | partial | no | Predation copy in language; fence asset state split across desks |
| Sensor decision marked when it used drifted data | partial | partial | no | Noise multiplier published `sensor-plan.ts:129,156`; no decision card marks its source |
| Year-boundary failure/overdue history | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; no overdue carry line |
| "Not published" for missing readings | yes | partial | no | `power-panel.tsx:144-145,184-197`; `sensor-plan.ts:101-156` publishes only present fields |
| Settlement: repairs, maintenance, energy, liabilities once | partial | partial | partial | Settlement desk `src/_astro/src/components/game/office-dialog.tsx:176`; NAV on Money desk `:134` |

## Gaps

- The act side is missing. The action catalog curates `repair-machine` (`action-catalog.ts:765`) but not inspect, clear drainage, repair fence/gate, service generator/control, replace/recalibrate sensor, or build/retire energy site. A player can see an overdue asset but has no named verb to fix it through the guided flow.
- No repair deal is projected: cost, parts, downtime, expected condition gain and dependent work resumed are absent, so the prompt's "deal before commitment" cannot be shown. A disabled repair gives no text reason.
- Downstream gating is not composed: drainage records (`water-desk.tsx:1911-1934`) and gate condition (`security-desk.tsx:621-666`) are shown, but not as "this blocked culvert is holding these two fields" with a one-click clear.
- Sensor advice is not marked with its source: `sensorRows` publishes noise multiplier (`sensor-plan.ts:129,156`) and the desk shows confidence (`water-desk.tsx:1715-1727`), but no decision card says "this advice used a drifted reading".
- Automation log entries are classified delivered/no-op/power/notice (`automation-plan.ts:322-394`) but there is no "what ran / failed / skipped for lack of power" panel tied to a named asset with a service action.
- The infrastructure list is split across Water & Energy and Security desks rather than one Infrastructure desk with a kind filter (`office-dialog.tsx:158` labels the former "Water & Energy"; there is no 'infrastructure' tab in the desk map `:264-292`).
- A missing sensor reading is simply omitted from the view (`sensor-plan.ts:101-156`) rather than shown as "not published — sensor down" with its last reading and age.
- `saleFamily` routes by unit (`grain-sale-wizard.tsx:21-40`), so a decommissioned energy-site byproduct or a `kW` sale could be mislabelled at the market desk.
- Year-boundary failure/overdue history is capped by the 14-field record limit (`records.ts:167,221`).

## Proposed UX

- **Entry:** add an Infrastructure section on the Water & Energy desk — reuse `water-desk.tsx` asset lists, `security-desk.tsx` gate cards, `automationStatusSlice` and `sensorRows`; do not add a new top-level desk.
- **Infrastructure list:** group by kind with condition, due day, failed flag, the field/livestock work it gates and a text reason when an action is disabled ("failed — inspect", "no parts — 2 days"). Keep the asset selected so the next step is one click.
- **Drainage card:** ditch/culvert flow, blocked flag, retained water and the downstream fields and structures, with a Clear outlet action that previews the fields whose flood risk falls.
- **Fence/predation card:** enclosure capacity, condition, predation band and guardian/control installed; a failed fence names the escape consequence.
- **Automation panel:** each control's job, power draw, condition vs service threshold and its power-short behaviour; use `automationLogEntries` (`automation-plan.ts:381`) for "ran / failed / skipped" and a Service control with a quote.
- **Sensors panel:** installed sensors, last reading with noise band and drift age, plus a marker on any decision card that consumed a drifted reading. A missing value reads "not published — sensor down" with its last reading and age.
- **Repair/service dialog:** cost, parts, downtime, expected condition gain and dependent work resumed; "not published" for unknowns; end in a receipt with the failure stamp cleared or kept and field/livestock/power state (`action-dialog.tsx:1043,1129`).
- **Plan queue:** stage inspect → clear → repair → service generator → test transfer with each step's consequence visible (`plan-tray.tsx`).
- **Empty state:** "No infrastructure registered yet. Add a ditch, lane or fence from the Infrastructure section; each asset has a due-day service cycle."

## Data and server needs

- Curate infrastructure verbs (inspect, clear drainage, repair fence/gate, service generator/control, replace/recalibrate sensor, build/retire site) so no tool name leaks through the generic fallback (`action-catalog.ts:2693-2695`).
- Publish repair/service quotes (cost, parts, downtime, condition gain, dependent work resumed) and one-per-asset posted flags.
- Publish downstream gating links from each asset to the fields, livestock or automation it gates.
- Publish drift age and an explicit missing-reading state on the sensor view (`sensor-plan.ts:101-156`).
- Publish per-control run/fail/skip results from the automation log (`automation-plan.ts:322-394`) with the asset named.
- Redaction/privacy: maintenance charges and decommission liability are the player's own; counterparty rates are not shared.

## Accessibility

- Keyboard path: Infrastructure section → kind → asset → action → confirm; asset rows, kind filter and Confirm are 44 px targets.
- Due, failed, blocked, drifted and shed states are icon plus words with numbers ("overdue 12 days", "drift 8 mm"), never a condition bar alone.
- Condition in %, power in kW, sensor error in mm, days and $ use tabular figures with units.
- At 360 px the infrastructure list and automation panel have no horizontal overflow; axe is serious/critical clean in the repair dialog.
- Reduced motion updates the asset list in place without a pulsing outage banner (`global.css:216`); sound is opt-in (`ui-state.ts:85`).

## Player mental model and learnability

- **Prerequisites:** infrastructure needs upkeep; a failure can spread; automation depends on power; sensors can be wrong.
- **Likely misconception:** "if the asset is repaired, the problem is over." Keep the downstream loss visible and separate from asset condition, so repair does not read as full recovery.
- **First success:** clearing a blocked ditch before a storm and seeing the field flood risk fall.
- **Teaching order:** inspect and due day → clear and repair → spread to fields/livestock → power and automation → sensors and drift → energy and decommission.
- **Safe practice:** practice mode; inspections are free, repairs are quoted, and a load-shed plan can be rehearsed.

## Usability risks

- **A due notice is dismissed because nothing has failed yet** - prevention: show overdue days and the consequence that follows, not just a badge; recovery: inspect and repair.
- **A sensor is trusted because it reports a number** - prevention: carry its noise band and drift age, and mark advice that used it; recovery: recalibrate.
- **An automation is believed covered during an outage** - prevention: compare load to backup before the outage (`power-panel.tsx:203-212`); recovery: shed load in a stated order.
- **A repair is believed to restore crop/livestock loss** - prevention: show asset recovery separately from output loss in the journal; recovery: the loss stays in the record for the year.
- **An asset row is disabled (failed, blocked, no parts) with no actionable reason** - prevention: state the reason in text beside the action; recovery: keep the asset selected so the next step is one click.

## Emotional experience and pacing

- **Before:** the calm of a maintained farm, with a faint awareness of many clocks.
- **During:** competent, methodical work — inspect, clear, repair, service.
- **After:** relief when a cascade is prevented; a sober check when it was not.
- **Peak and ending:** the peak is a storm survived because a ditch was cleared and a generator transferred; the ending is the year-boundary infrastructure record. Remove overwhelm — show one priority per day, not every clock at once.

## Juice and feedback moments

- **Drainage cleared** (level 2): the flow indicator opens and flood-risk chips drop field by field; reduced motion: final chips; sound: a water rush, opt-in (`ui-state.ts:85`).
- **Generator transfers** (level 3, earned): the power panel flips to backup and automation chips relight in order; reduced motion: final chips; sound: a relay thunk and engine catch, opt-in.
- **Sensor recalibrated** (level 2): the noise band narrows and drift age resets; reduced motion: final band; sound: a soft beep, opt-in. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- How many infrastructure assets can a student track before the desk becomes noise, given the list is already split across two desks?
- Should automation be a power budget the player tunes or a set of on/off switches, given `automationStatusSlice` already reports kW?
- How honest should a sensor be about its own error — always, or only after drift is discovered?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt; where none exists, the UI says so.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Due-day and failure state per asset kind are visible with the work they gate.
- [ ] Drainage blockage is shown with the downstream fields and structures.
- [ ] Fence failure reaches livestock escape and predation through the asset state.
- [ ] Power load vs backup capacity is shown before and during an outage (`power-panel.tsx:203-212`).
- [ ] Sensor readings carry a noise band and drift age, and any decision using them says so.
- [ ] Repairs, maintenance, energy and liability entries reconcile once in the ledger.
- [ ] Sensor kind, outage cause and site kind come from bounded pickers with defaults; an unpublished value reads "not published", not 0.
- [ ] The repair dialog is 360 px overflow-free and axe serious/critical clean, and due/failed/drifted states read without the condition bar.

## Core dependencies (out of scope)

- Condition decay, service factors, drainage effects, predation, power, automation effects, sensor drift and energy generation are engine models; the UI only displays published values.
- Due days, asset kinds, maintenance charges, decommission liability and settlement are engine/catalog truth.
- Curated infrastructure verbs and repair quotes need frontend action work; until then the UI keeps an honest unavailable state rather than faking a deal (`action-catalog.ts:765`).
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
