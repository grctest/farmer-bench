# Infrastructure and automation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/14-infrastructure-and-automation.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - automation controllers, drainage assets, sensors and a power panel already exist as fragments in the Equipment, Water and Info desks, but there is no Infrastructure desk, no unified due-day gating list, no fence or predation card, no load-versus-backup plan and no sensor-drift disclosure on the advice that used a reading.

## What the prompt asks for

- The baseline: infrastructure asset ids and kinds (`ditch`, `culvert`, `lane`, `field_entrance`, `fence`, `gate`, `well`, `pump`, `generator`) with condition, due day and failure stamps; automation assets with install state and power load; sensor noise and outage state; energy sites; compliance standing.
- The named limits: due-day cycles per kind, `AUTOMATION_POWER_KW` per control, generator backup capacity, sensor noise multipliers and maximum outage days.
- First effects: blocked drainage, a field that becomes uninteractable, a fence gap, a pump down, a generator that will not transfer, a drifted soil-moisture reading.
- Compounding: condition decay, overdue debt, flood loss, escape and predation risk, trafficability loss, cascading outage cost, drift error and energy shortfall, found again after the year boundary.
- The spread: a blocked culvert floods fields and structures, a pump failure stops irrigation and milking, an overloaded backup sheds automation, drift corrupts irrigation and advice.
- First warnings with cause, ids, deadline and action: due notice, failed asset, drainage alert, predation alert, automation condition alert, low generator reserve.
- Recovery at a real cost: inspect, repair, clear the outlet, service the generator, service a control, replace a sensor, build or retire an energy site - once and bounded.
- Buyer consequences for failed assets and unsafe dependent output; one reconciliation of repairs, annual maintenance, energy settlement, liabilities and NAV.
- Guided surfaces: Infrastructure desk by kind, drainage status, fence and predation card, Automation panel, Sensors panel, Power and energy panel, alert inbox.
- Manual infrastructure, automation and advanced-systems groups with asset, kind, sensor and automation pickers.
- AI cockpit: the asset or automation call, condition and state deltas, and any refused action with its code.
- Accessibility and learnability: icon-plus-text due/failed/blocked/drifted/shed, condition %, kW, sensor error mm, days and $, reduced motion, plain-language tooltips, and the "repair does not restore the loss" lesson.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Infrastructure assets by kind with condition, due day and failed flag | partial | partial | partial | drainage assets in `water-desk.tsx:1143-1214`; `assetWatch` is projected (`observe-views.ts:2253`) but unread |
| The field or livestock work each asset gates | no | partial | partial | engine `infrastructureBlocksField` (`infrastructure-assets.ts:1249`) and alert prefixes (`observe-views.ts:2015`) have no dashboard surface |
| Drainage status with downstream fields and structures | partial | partial | partial | `water-desk.tsx:1143-1214` lists records and assets; no downstream list |
| Fence and predation card | no | no | no | `predation.ts` is engine-only |
| Automation controls with power, condition and service | partial | partial | partial | `equipment-desk.tsx:1334-1438`; `automation-plan.ts:193-237` |
| Automation load versus backup | no | no | no | `installedAutomationLoadKw` / `generatorReserveHours` unread (`observe-views.ts:2307-2308`) |
| What automation ran, failed or skipped overnight | no | no | no | `automation.ts` nightly rules have no report surface |
| Sensors with last reading and coverage | partial | partial | partial | `info-desk.tsx:471-570`; `sensor-plan.ts:69-141` |
| Sensor noise band, drift age and decisions that used it | partial | no | no | calibration hint group (`info-desk.tsx:46`); water sensor confidence (`water-plan.ts:770-817`) |
| Power generation, load, backup and outage | partial | partial | no | `power-panel.tsx:112-285`; no outage state or load budget |
| Energy sites, contracts and decommission liability | no | no | no | generic `energy`/`digester` actions (`action-catalog.ts:842-864`) |
| Compliance standing | partial | partial | no | certification desk, not in the infrastructure context (`office-dialog.tsx:176-186`) |
| Due notices with their consequence | partial | partial | partial | office deadlines (`office-dialog.tsx:629-655`); no asset consequence |
| Empty state that teaches registration | no | no | no | no Infrastructure desk exists |
| Manual pickers for infrastructure work | partial | partial | no | actions come from the tool index; the catalog has no infrastructure action (`action-catalog.ts`) |
| AI refused action with its code | no | no | partial | log and timeline only (`AIScreen.tsx:160-222`) |

Legend: yes = the surface shows it with real values today; partial = only some values, a generic list or a raw record; no = absent. Evidence cites the current dashboard module and line.

## Gaps

- There is no Infrastructure desk. The Water & Energy tab mixes water, drainage, fence, power and pump records (`office-dialog.tsx:122-126`), automation lives in Equipment (`equipment-desk.tsx:1334-1438`), and sensors live in Info (`info-desk.tsx:471-570`). No screen answers "what infrastructure do I have and what is overdue?"
- The engine publishes a unified `assetWatch` list precisely so an asset that gates work is visible (`observe-views.ts:2253`; typed at `observe.ts:2627-2633`), but nothing reads it. The field-blocked and pump-dependent consequences are only in engine alerts and codes (`infrastructure-assets.ts:1249`, `2834`).
- Drainage is a list of records and assets. It shows condition and a failed badge (`water-desk.tsx:1143-1214`) but not the blocked outlet's downstream fields and structures, retained water or the work that stops.
- No fence or predation card: enclosure capacity, condition, predation-risk band and installed guardian are absent even though `predation.ts` models them.
- Automation is per-asset rows plus a rule drawer (`equipment-desk.tsx:1344-1436`). There is no power budget, no "what pauses during an outage", and no report of what the nightly rules did. The engine publishes load, reserve hours and the paused list (`observe-views.ts:2307-2313`; `automation-assets.ts:286-330`).
- Sensors show coverage, subscriptions, forecasts and trials (`info-desk.tsx:232-245`), but each reading lacks its noise band and drift age, and no advice says "this used a drifted reading". The water desk has a separate sensor-confidence gauge (`water-plan.ts:770-817`), so two sensor stories exist in two places.
- No energy-site panel and no decommission-liability card; `build energy site` and `build digester` are generic catalog buttons (`action-catalog.ts:842-864`).
- No compliance standing in the infrastructure context; the certification desk is a separate tab (`office-dialog.tsx:176-186`).
- Due notices are plain deadline lines in the office overview (`office-dialog.tsx:629-655`), not attached to the asset, its consequence or an `Inspect` action.
- No guided infrastructure actions at all: `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_tile`, `fence_check`, `get_infrastructure_status` exist only as tools (`tools/registry/infrastructure.ts:136-1002`; `tools/registry/housing.ts:1120`).

## Proposed UX

- Add an **Infrastructure** tab to the Farm Office, next to Water & Energy, with one priority strip and five sections: **Due & failed**, **Assets by kind**, **Automation**, **Sensors**, **Energy**.
- **Priority strip:** `3 due · 1 failed · pump P-2 is down` with the single most urgent item and its consequence (`irrigation, stock water and milking paused`), one `Inspect` button. This is the "one priority per day" rule from the prompt.
- **Asset row:** kind icon plus kind, id, condition bar with threshold mark, `due day 214 · 6 days overdue` or `failed` chip, and a `Gates:` line linking the fields, livestock or automation that depend on it (`Gates: F-003 field work; pump -> irrigation, milking`). Buttons `Inspect` (free), `Repair` (quote preview), `Clear outlet` for drainage.
- **Drainage card:** ditch and culvert flow, `blocked` flag, retained water, and the downstream fields and structures as chips; `Clear outlet` with cost and the flood exposure it lowers.
- **Fence card:** enclosure head capacity, condition, predation-risk band, guardian installed, `Repair fence` and `Install predator control`.
- **Automation panel:** each control with the job it runs, `kW`, condition against the service threshold, and its state (`running`, `paused: no backup`, `service due`); a stacked `automation load vs backup` bar; a `What pauses in an outage` list (the engine is skip-all, `power-system.ts:762-796`); a `Last night` line naming jobs that ran, failed or were skipped.
- **Sensors panel:** sensor id, field, last reading with `min-max` noise band, `drift 14 d since calibration`, and `Used by: irrigation advice 2 d ago`. `Recalibrate` and `Buy sensor` actions.
- **Energy panel:** sites by kind with generation profile, contract status and decommission liability; `Build` and `Retire` with previews.
- **Primary flow:** due notice -> asset row -> `Inspect` (free, reads condition and failure) -> `Repair` quote -> confirm -> condition settles and the gated work resumes -> journal. A separate `Review` step keeps the crop or livestock loss visible after the asset is repaired.
- Progressive disclosure: the priority strip and the failed assets first; the full kind list, sensors and energy one layer down.

## Data and server needs

- Add a typed `InfrastructureDeskView` to `DeskViews` (`protocol.ts:931-962`) from the existing `infrastructure` observation (`observe.ts:2627-2679`; `observe-views.ts:2240-2352`): `assetWatch`, `structures`, `power`, `binDustRisk`, `winterisation`.
- Publish per-asset gating ids from `infrastructureBlocksField` / `pumpDependentOrdersGate` (`infrastructure-assets.ts:1249`, `2692-2754`) and the `enablingTool` already carried on `assetWatch` rows.
- Surface automation state: `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation` (`observe-views.ts:2307-2313`), plus last-night job outcomes from `automation.ts`.
- Surface sensor noise band and drift age from `info-sensors.ts`/`sensor-plan.ts`, and tag any advice row that used a drifted reading.
- Add guided catalog actions for `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_tile`, `fence_check` and `get_infrastructure_status` (`tools/registry/infrastructure.ts:136-1002`; `tools/registry/housing.ts:1120`), each with an asset picker.
- Add `PUMP_DEPENDENT_ORDER_BLOCKED`, `DRAINAGE_RUNOFF_PERSISTED` and the failed-asset codes to `CODE_TEXT` (`language.ts:3-30`).
- Keep the existing redaction; asset and sensor ids are not seed-bearing.

## Accessibility

- Keyboard path: Infrastructure tab -> priority item or kind -> asset row -> action -> confirm; focus returns to the asset row after a repair.
- Due, failed, blocked, drifted and shed are icon plus text plus number; no red-only encoding.
- Units: condition %, kW, mm sensor error, days and $ with tabular figures.
- Reduced motion: the asset list updates in place and the outage banner does not pulse.
- Tooltips for drainage, retention, drift, load shedding and decommission; none of these terms is in `glossary.ts` today.

## Player mental model and learnability

- **Prerequisites:** infrastructure needs upkeep; a failure can spread; automation depends on power; sensors can be wrong.
- **Likely misconception:** "if the asset is repaired, the problem is over." The desk keeps the downstream loss separate from the asset condition, so repair never reads as full recovery.
- **First success:** clearing a blocked ditch before a storm and seeing the flood-risk chips drop field by field.
- **Teaching order:** inspect and due day -> clear and repair -> spread to fields and livestock -> power and automation -> sensors and drift -> energy and decommission.
- **Safe practice:** practice mode; inspections are free; repairs are quoted; a load-shed or outage plan can be rehearsed.

## Usability risks

- **A due notice is dismissed because nothing has failed yet** - prevention: the row shows overdue days and the consequence that would follow, not just a badge; recovery: inspect and repair.
- **A sensor is trusted because it reports a number** - prevention: each reading carries its noise band and drift age, and advice marks when it used a sensor; recovery: recalibrate.
- **An automation is believed covered during an outage** - prevention: the power bar compares load to backup before the outage; recovery: the paused list names what stopped.
- **A repair is believed to restore the crop or livestock loss** - prevention: the journal shows asset recovery separately from output loss; recovery: the loss stays in the record for the year.

## Emotional experience and pacing

- **Before:** the calm of a maintained farm, with a faint awareness of many clocks.
- **During:** competent, methodical work - inspect, clear, repair, service.
- **After:** relief when a cascade is prevented; a sober check when it was not.
- **Peak and ending:** the peak is a storm survived because a ditch was cleared and a generator transferred; the ending is the year-boundary infrastructure record. Remove overwhelm: show one priority per day, not every clock at once.

## Juice and feedback moments

- **Drainage cleared** (level 2): the flow indicator opens and the flood-risk chips drop field by field; reduced motion: final chips; sound: a water rush, opt-in.
- **Generator transfers** (level 3, a milestone): the power panel flips to backup and the automation chips relight in order; reduced motion: final chips; sound: a relay thunk and engine catch, opt-in.
- **Sensor recalibrated** (level 2): the noise band narrows and the drift age resets; reduced motion: final band; sound: a soft beep, opt-in.
- **Due notice** (level 1): a quiet row with the overdue days; no animation and no sound until it fails.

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

## Core dependencies (out of scope)

- Condition decay, service factors, drainage effects, predation, power, automation effects, sensor drift and energy generation are engine models; the UI displays them.
- Due days, asset kinds, maintenance charges, decommission liability and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no Infrastructure desk. The Water & Energy tab mixes water, drainage, fence, power and pump records (`office-dialog.tsx:122-126`), automation lives in Equipment (`equipment-desk.tsx:1334-1438`), and sensors live in Info (`info-desk.tsx:471-570`). No screen answers "what infrastructure do I have and what is overdue?"
  - The engine publishes a unified `assetWatch` list precisely so an asset that gates work is visible (`observe-views.ts:2253`; typed at `observe.ts:2627-2633`), but nothing reads it. The field-blocked and pump-dependent consequences are only in engine alerts and codes (`infrastructure-assets.ts:1249`, `2834`).
  - Drainage is a list of records and assets. It shows condition and a failed badge (`water-desk.tsx:1143-1214`) but not the blocked outlet's downstream fields and structures, retained water or the work that stops.
  - No fence or predation card: enclosure capacity, condition, predation-risk band and installed guardian are absent even though `predation.ts` models them.
  - Automation is per-asset rows plus a rule drawer (`equipment-desk.tsx:1344-1436`). There is no power budget, no "what pauses during an outage", and no report of what the nightly rules did. The engine publishes load, reserve hours and the paused list (`observe-views.ts:2307-2313`; `automation-assets.ts:286-330`).
  - Sensors show coverage, subscriptions, forecasts and trials (`info-desk.tsx:232-245`), but each reading lacks its noise band and drift age, and no advice says "this used a drifted reading". The water desk has a separate sensor-confidence gauge (`water-plan.ts:770-817`), so two sensor stories exist in two places.
  - No energy-site panel and no decommission-liability card; `build energy site` and `build digester` are generic catalog buttons (`action-catalog.ts:842-864`).
  - No compliance standing in the infrastructure context; the certification desk is a separate tab (`office-dialog.tsx:176-186`).
  - Due notices are plain deadline lines in the office overview (`office-dialog.tsx:629-655`), not attached to the asset, its consequence or an `Inspect` action.
  - No guided infrastructure actions at all: `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `repair_tile`, `fence_check`, `get_infrastructure_status` exist only as tools (`tools/registry/infrastructure.ts:136-1002`; `tools/registry/housing.ts:1120`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
