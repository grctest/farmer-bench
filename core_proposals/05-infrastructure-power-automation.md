# Core proposal 05 - Infrastructure, power, water, storage, sensors and automation

> Theme: the farm's fixed assets and services. Modules: `storage-logistics`, `power-system`,
> `infrastructure-assets`, `water-rights`, `manure-management`, `info-sensors`, `automation`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 83 clusters.

## 1. Why this theme

These reports describe things that exist physically and are already partly observed, but whose
*service state* is not aggregated: a ditch's condition gates drainage and field access; a
generator's reserve gates automation; a pump gates irrigation orders; a gate's condition raises
theft. Individually each is small; together they are the "why did my work order pause" layer of
the game. The recurring request is an **asset list** the UI can watch - the triage kept six
separate bullets asking for exactly that (B475, B479, B483, B487, B491, B495; these are in the
projection bucket and are cross-referenced here because the engine-side watch list in P-05-1
must satisfy them).

## 2. Where this sits today

- `observation.infrastructure` already carries machines (cold-start risk, lay-up, freezing,
  mud hours, condition, grounded/available), structures (condition, resale, storm damage,
  flood protection, cause), power (grid up, cause, outage days, generator fuel), bin-dust risk
  and winterisation (`engine/observe.ts`).
- `desks.infrastructure` is a bounded pass-through of that record, and the water desk and
  irrigation wizard already read it.
- Power is a real system (`engine/power-system.ts`): grid events, generator behavior, fuel
  burn, transfer.
- Water rights, source selection, feasibility gates and pivot uniformity live in
  `engine/water-operations.ts` and `engine/water-rights.ts`.
- Manure storage, setbacks, winter-spread dates and nutrient effects are engine rules.
- Sensors and advice have accuracy/bias draws, and the advice journal exists.

## 3. Proposals

### P-05-1 One asset watch list instead of six ad-hoc reads `[exposure]`

**Backlog items:** B475, B479, B483, B487, B491, B495, B484, B486, B494, B497, B474, B478,
B482.

**Today:** the observation has separate machine/structure arrays; the UI cannot watch "all
assets that gate work" in one place, and work-order pause/resume on access must be engine state,
not a UI trick (B484).

**Change:** project a unified bounded array:

```text
AssetWatchView[{ assetId, kind: 'machine'|'structure'|'pump'|'gate'|'lane'|'entrance'|'ditch',
  condition, serviceState: 'ok'|'degraded'|'blocked', affects: ['field_access','drainage',
  'irrigation','theft'], enablingTool, pausedWorkOrderIds }]
```

It is built from the same engine records that gate the work orders, never recomputed. The
infrastructure desk renders it as a list with condition bars and a link to each enabling tool.

**Acceptance:** the `affects` list for each asset matches the engine's own gating in a test; the
paused work-order ids are the persisted ones.

### P-05-2 Power continuity with generator reserve `[state]`

**Backlog items:** B006 (3 reports), B068, B072, B079, B080, B088, B089, B092, B281, B283.

**Today:** power is observed (grid up, outage days, generator fuel) and the equipment desk shows
a power summary. Metered kWh cannot be invented by the meter (B283).

**Change:** project generator reserve in hours for the current load (engine load calculation,
B090), and show which automation is paused by the outage. Keep the once-per-year revenue guard
in the settlement path.

**Acceptance:** reserve hours equal load-division of fuel in a test; a metered export is zero unless a site settlement exists.

### P-05-3 Water service status `[exposure]`

**Backlog items:** B498, B742, B746, B751, B759, B762, B747, B582, B743, B765.

**Today:** water rights, source ordering, expiry arithmetic, feasibility gate order and pivot
uniformity are engine logic; the UI maps rejection codes to sentences.

**Change:** project a `waterService` block: `{sourceId, kind, flowPerHour, tariffCentsPerUnit,
reliabilityPct, curtailment, status, nextRejectionCode?}` and render it on the water desk. The
budget view stays read-only and comes from engine state.

**Acceptance:** every rejection code has a sentence; the displayed flow is the engine's, not a
UI sum.

### P-05-4 Storage: what blocks intake, and what the model assumes `[exposure]`

**Backlog items:** B015, B134, B186, B227, B232, B238, B244, B318, B378, B395.

**Today:** storage and spoilage models are engine-side; silo heating currently assumes a fixed
25 °C (B395); whether full storage blocks only bale intake or also mowing/raking is
engine-dependent (B378).

**Change:** label the heating estimate as an estimate with its assumed temperature; project the
actual intake block rule; keep configure-before-bind refusal structured with the enabling tool
(B015, 2 reports).

**Acceptance:** the UI shows the assumption label; the block rule matches the engine in a test.

### P-05-5 Manure and nutrient application rules displayed, never duplicated `[exposure]`

**Backlog items:** B606, B611, B612, B614, B619, B621, B622, B626, B1081.

**Today:** setbacks, winter dates, nutrient effects and the required-plan determination are
engine/server rules.

**Change:** show setbacks, dates and nutrient effects in the spread wizard from engine values;
show the plan-required determination as a reason. Expose the facility read when it exists;
until then the barn card is honest about being the only view (B612).

**Acceptance:** the wizard never computes its own setback; the plan requirement is a server answer.

### P-05-6 Sensor confidence and advice tracking `[exposure]`

**Backlog items:** B184, B187, B197, B200, B726, B752, B768, B776, B890.

**Today:** sensor noise, advice accuracy/bias and forecast submission limits are engine
behavior; the advice journal exists but its outcome correlation is not shown.

**Change:** each advice entry shows its source, confidence, age and outcome-to-date (was the
forecast right?). Multi-season projections are labelled as forecasts. The UI lists which
downstream decisions cite a station.

**Acceptance:** the advice journal renders resolved outcomes from engine records; no UI-computed accuracy.

### P-05-7 Automation rules are engine assets `[exposure]`

**Backlog items:** B090, B091, B093, B513, B724, B812.

**Today:** automation asset loads, theft deterrence and condition decay are engine-side; the
camera's Night effect is notice-only.

**Change:** if automation rules are engine assets, project them read-only; the UI never invents
a rule. Keep the camera's notice-only effect labelled so nobody expects a direct theft reduction.
Sensor resale/reassignment is exposed only if the engine supports it.

**Acceptance:** the rule list shown equals the engine's asset rules in a test.

## 4. Full item inventory

All 83 items.

## 5. Cross-theme dependencies

- Asset conditions feed machinery repair (theme 03) and settlement/NAV (theme 01).
- Water gates interact with crop irrigation (theme 02).
- Storage lots feed sales and drying (themes 01/02).
- Power outages interact with automation and livestock ventilation (theme 04).

## 6. Risks

| Risk | Mitigation |
|---|---|
| Asset watch list duplicates engine gating logic | Build it from the same records the gates read |
| Water status becomes a second authority | Read engine fields only; no UI sums |
| Manure dates drift from the engine | Render engine values; test one season boundary |

## 7. Owner questions

1. Should the heating model keep the fixed 25 °C assumption or read real temperature? (Proposal:
   read real temperature when available; label estimate until then.)
2. Should full storage block mowing/raking? (Proposal: whatever the engine does - just show it.)
3. Should sensors be resellable? (Proposal: only if the engine already supports it.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B006 | power-system | rules-model | medium | 3 (automation-03-auto-scraper, automation-06-grain-dryer-controller +1) | Power comes from the power system. |
| B015 | storage-logistics | tool-contract | medium | 2 (equipment-40-skid-loader-blade, equipment-41-skid-loader-forks) | Configure-before-bind refusal is a core workflow dependency. |
| B090 | automation | rules-model | medium | 1 (automation-08-generator-auto-transfer) | Load calculations come from the automation asset loads. |
| B091 | automation | rules-model | low | 1 (automation-09-security-camera) | Theft-event generation, the final deterrence clamp and condition-decay arithmetic are engine-owned; the UI can only present the disclosed factor and history. |
| B093 | automation | rules-model | low | 1 (automation-09-security-camera) | The camera's Night effect is notice-only; making the camera directly reduce theft would be an engine change. |
| B513 | automation | rules-model | medium | 1 (infra-12-controlled-drainage-outlet) | If automation rules are engine assets, exposing them is part of the automation feature; the UI must not invent a rule the engine cannot run. |
| B724 | automation | rules-model | medium | 1 (sensor-01-soil-moisture-probe) | Whether a sensor can be resold or reassigned is a core capability; the UI exposes it only if it exists. |
| B812 | automation | rules-model | high | 1 (workers-07-milker) | The robotic milker's internal automation effects are engine-side; the UX shows status and schedule only. |
| B184 | info-sensors | rules-model | medium | 1 (contractors-22-equipment-dealer) | The advice accuracy/bias draw and the conflict representation. |
| B187 | info-sensors | rules-model | medium | 1 (contractors-23-market-analyst) | The accuracy/bias draw and the quality of the generated forecast. |
| B197 | info-sensors | rules-model | medium | 1 (contractors-25-neighbour-coffee) | The advice journal's outcome correlation. |
| B200 | info-sensors | rules-model | medium | 1 (contractors-26-extension-bulletin) | The advice journal's outcome tracking. |
| B726 | info-sensors | rules-model | low | 1 (sensor-02-farm-weather-station) | The exact effect of the station on each downstream decision is a core rule; the UI shows which decisions cite it. |
| B752 | info-sensors | rules-model | high | 1 (water-04-irrigation-window-and-energy) | Sensor noise and advice generation are engine behaviour; the UI only shows confidence. |
| B768 | info-sensors | rules-model | high | 1 (weed-01-weed-seedbank) | The multi-season projection is engine advice; the UI renders it as a forecast. |
| B776 | info-sensors | rules-model | medium | 1 (weed-03-weed-resistance) | The cross-season projection is engine advice. |
| B890 | info-sensors | rules-model | medium | 1 (07-price-forecast-farmer) | Forecast submission limits and retention (`FORECAST_SUBMISSION_LIMIT`). |
| B474 | infrastructure-assets | rules-model | low | 1 (infra-01-ditch) | The service effect from ditch condition to drainage and field access is engine-owned. |
| B478 | infrastructure-assets | rules-model | low | 1 (infra-02-culvert) | The service effects on lane access and drainage are engine-owned. |
| B482 | infrastructure-assets | rules-model | low | 1 (infra-03-lane) | Field-access blocking from lane condition is engine-owned. |
| B484 | infrastructure-assets | scheduler-night | low | 1 (infra-03-lane) | Work-order pause and resume on access must be engine state, not a UI trick. |
| B486 | infrastructure-assets | scheduler-night | low | 1 (infra-04-field-entrance) | Per-field work-order gating from entrance condition is engine-owned. |
| B494 | infrastructure-assets | rules-model | low | 1 (infra-06-gate) | Access gating and theft uplift from gate condition are engine-owned. |
| B497 | infrastructure-assets | rules-model | low | 1 (infra-07-pump) | Pump-dependent order gating before and after dispatch is engine-owned. |
| B505 | infrastructure-assets | rules-model | low | 1 (infra-10-farm-security-controls) | Control pricing, coverage, caps and the deterrence formula are engine-owned. |
| B507 | infrastructure-assets | persistence-lineage | low | 1 (infra-10-farm-security-controls) | Patrol recency and alarm outcomes need persisted state. |
| B508 | infrastructure-assets | tool-contract | low | 1 (infra-10-farm-security-controls) | Duplicate-install refusal and the deterrence cap are engine rules. |
| B512 | infrastructure-assets | rules-model | low | 1 (infra-12-controlled-drainage-outlet) | Tile design (spacing, depth, cost per acre) belongs to the tile drainage feature. |
| B1081 | manure-management | rules-model | medium | 1 (60-flower-cull-compost-farmer) | Compost nutrient content and field application limits come from the soil systems. |
| B606 | manure-management | rules-model | low | 1 (manure-01-manure-pit) | Setback distances, winter-spread dates and nutrient effects are engine rules; the UI displays them. |
| B611 | manure-management | rules-model | low | 1 (manure-02-manure-lagoon) | Setback distances, winter dates and nutrient effects are engine rules. |
| B612 | manure-management | rules-model | low | 1 (manure-02-manure-lagoon) | A field-scout facility read is not exposed today; the UI shows the barn card until it is. |
| B614 | manure-management | rules-model | low | 1 (manure-03-manure-stockpile) | Setback, winter-spread and nutrient rules are engine; the UI displays them. |
| B619 | manure-management | rules-model | low | 1 (manure-04-compost-windrow) | Nutrient effect on soil and setback rules are engine; the UI displays them. |
| B621 | manure-management | rules-model | low | 1 (manure-05-manure-management-plan) | Whether the plan is required or the farm is exempt is a server-side determination. |
| B622 | manure-management | scheduler-night | low | 1 (manure-05-manure-management-plan) | The Night posting of fees and penalties is server-side; the UI displays the settled figures. |
| B626 | manure-management | rules-model | low | 1 (manure-06-waste-duty) | Whether disposal compounding applies under a ruleset is engine configuration. |
| B068 | power-system | rules-model | high | 1 (automation-01-auto-feeder) | Grid outage and generator behavior come from the power system. |
| B072 | power-system | rules-model | high | 1 (automation-02-robotic-milker) | Generator and grid behavior come from the power system. |
| B079 | power-system | rules-model | high | 1 (automation-04-ventilation-controller) | Power and generator behavior come from the power system. |
| B080 | power-system | rules-model | medium | 1 (automation-05-irrigation-controller) | Uniformity gain, condition decay, power gating and the timer's exact behavior are engine rules. |
| B088 | power-system | rules-model | high | 1 (automation-08-generator-auto-transfer) | Fuel burn, generator output, power gating and transfer behavior are engine rules. |
| B089 | power-system | rules-model | high | 1 (automation-08-generator-auto-transfer) | Grid outage events come from the environmental/storm system. |
| B092 | power-system | rules-model | high | 1 (automation-09-security-camera) | Power availability and generator reserve are engine-owned; the UI reads and explains them rather than recomputing them. |
| B1054 | power-system | rules-model | high | 1 (54-net-metering-farmer) | Outage frequency, generator fuel cost and power-gating rules come from the power/utilities engine. |
| B1056 | power-system | rules-model | medium | 1 (54-net-metering-farmer) | Automation power dependencies come from the automation systems. |
| B1060 | power-system | rules-model | medium | 1 (55-biogas-revenue-farmer) | Power availability comes from the power system. |
| B281 | power-system | rules-model | low | 1 (energy-03-biogas-digester) | Flat revenue cadence and the once-per-year guard are engine rules the UI displays. |
| B283 | power-system | settlement-nav | medium | 1 (energy-04-power-export-meter) | Metered kWh must flow from a real site settlement; the meter cannot invent power. |
| B285 | power-system | settlement-nav | high | 1 (energy-04-power-export-meter) | Grid outage gating and lien-release rules are engine-side gates the UI can only surface. |
| B499 | power-system | rules-model | medium | 1 (infra-07-pump) | Power availability and its interaction with the pump come from the power seam. |
| B501 | power-system | rules-model | high | 1 (infra-08-generator) | The bridge between the generator infrastructure asset and power availability is engine-owned. |
| B509 | power-system | rules-model | medium | 1 (infra-10-farm-security-controls) | Camera servicing and power come from the automation and power seams. |
| B134 | storage-logistics | rules-model | high | 1 (contractors-06-custom-trucking) | Full truck routing, distance-based freight, axle-weight physics and CDL/exemption enforcement are engine-owned. This prompt requires their outcomes to be surfaced, not reimplemented. |
| B186 | storage-logistics | scheduler-night | medium | 1 (contractors-22-equipment-dealer) | Scheduler work-order binding and delivery. |
| B227 | storage-logistics | rules-model | medium | 1 (crops-07-sunflower) | The pound-based oilseed profile and self-heating storage model. |
| B232 | storage-logistics | rules-model | medium | 1 (crops-08-canola) | The small-seed storage self-heating model. |
| B238 | storage-logistics | rules-model | medium | 1 (crops-10-dry-bean) | The drying, heat-damage and storage-rot models. |
| B244 | storage-logistics | rules-model | medium | 1 (crops-11-barley) | The storage and spoilage model. |
| B318 | storage-logistics | scheduler-night | medium | 1 (equipment-09-skid-loader) | Construct work-order binding and attachment effects are engine mechanics. |
| B378 | storage-logistics | rules-model | medium | 1 (equipment-27-forage-cutter) | Whether full storage blocks only bale intake or also mowing/raking is engine-dependent; the UI reflects the actual rule rather than promising a block the simulation does not enforce. |
| B395 | storage-logistics | rules-model | medium | 1 (equipment-33-grain-bin-and-silo) | Silo heating currently uses a fixed 25 °C assumption; the UI must show the value it receives and label it an estimate. |
| B397 | storage-logistics | rules-model | medium | 1 (equipment-33-grain-bin-and-silo) | Bin-entry safety enforcement is engine-side; the UI can present gates but cannot invent them. |
| B415 | storage-logistics | tool-contract | medium | 1 (equipment-39-skid-loader-bucket) | Configure-before-bind may currently be refused; that is a core workflow dependency. |
| B603 | storage-logistics | settlement-nav | medium | 1 (logistics-01-feed-mill-receiver) | Freight rates, drying charges and settlement math are server-side. |
| B604 | storage-logistics | rules-model | medium | 1 (logistics-01-feed-mill-receiver) | The canonical destination key that stops bookings splitting across aliases is engine plumbing; the UI needs one honest row per real receiver. |
| B718 | storage-logistics | rules-model | high | 1 (seams-09-collateral-lien-rating-solvency) | Warehouse receipts and commodity pricing belong to the storage and market systems; the lender reads them. |
| B789 | storage-logistics | settlement-nav | medium | 1 (wildlife-04-vole) | Storage-loss modelling is engine settlement. |
| B822 | storage-logistics | rules-model | medium | 1 (workers-11-neighbour-farmer) | Standing deltas, complaint magnitudes, drift risk, NPC behavior and elevator slot allocation are engine rules. The UX presents them. |
| B864 | storage-logistics | rules-model | medium | 1 (01-seasonal-price-path-farmer) | Storage cost, shrink and spoilage models that feed the projector. |
| B913 | storage-logistics | settlement-nav | medium | 1 (13-grain-grade-haircut-farmer) | The elevator settlement ticket and discount schedule data. |
| B918 | storage-logistics | settlement-nav | medium | 1 (14-moisture-shrink-drying-farmer) | Elevator shrink and drying fee calculation in settlement. |
| B934 | storage-logistics | rules-model | medium | 1 (18-milk-components-scc-farmer) | Block processing economics and storage. |
| B976 | storage-logistics | rules-model | high | 1 (32-delivery-enforcement-farmer) | Freight, queue and ticket math belong to the elevator and logistics systems. |
| B582 | water-rights | rules-model | medium | 1 (land-04-irrigated-120) | The setback and water permit rules around the pivot are engine and community rules. |
| B742 | water-rights | rules-model | low | 1 (water-02-river-surface-right) | Source-selection ordering (cost, reliability, id) is engine logic; the UI only explains the outcome. |
| B743 | water-rights | rules-model | low | 1 (water-02-river-surface-right) | Setback distances and burst events are engine rules. |
| B746 | water-rights | rules-model | low | 1 (water-03-water-right-acquisition) | Expiry arithmetic and the year boundary are engine rules. |
| B747 | water-rights | rules-model | low | 1 (water-03-water-right-acquisition) | Feasibility gate order and rejection codes are engine rules; the UI maps them to sentences. |
| B751 | water-rights | rules-model | high | 1 (water-04-irrigation-window-and-energy) | Pivot uniformity math and variable-irrigation factors are engine rules. |
| B759 | water-rights | rules-model | medium | 1 (water-06-tile-drainage-system) | The soil-water interaction between drainage and irrigation is engine math. |
| B762 | water-rights | rules-model | low | 1 (water-07-pivot-irrigation-field-seam) | Feasibility gate order and rejection codes are engine rules. |
| B765 | water-rights | rules-model | low | 1 (water-07-pivot-irrigation-field-seam) | The budget view's data is engine state; the UI only presents it read-only. |
