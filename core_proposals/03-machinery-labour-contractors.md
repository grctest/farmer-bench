# Core proposal 03 - Machinery, labour and contractors

> Theme: who does the work, with what, and at what pace. Modules: `machinery`, `labour-system`,
> `contractor-capacity`, `machinery-repair`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 90 clusters.

## 1. Why this theme

Equipment and worker reports are the densest cluster in the whole set, and the repeated
core-dependency sentence is: *wear, fuel, service and breakdown are engine mechanics; the UI
only shows them*. The machinery work this session already projected the full machine record
(fuel %, calibration, service, lease, parts) to the equipment desk. What remains is mostly
about **pacing and fairness**: field pace governed by the implement, the real economics of
repair and auction, crew pools, and resume-after-repair state that must not be a browser
assumption.

## 2. Where this sits today

- Machine state (`engine/state/land-state.ts#MachineState`) is rich and now fully projected
  (`protocol.ts#MachineView`).
- Work orders bind machine and operator through the scheduler
  (`engine/scheduler/work-orders.ts`), and `activate_work_order` enforces the binding.
- Repair is time-based with yard/dealer vendors and parts/workshop state
  (`engine/machinery-system.ts`, `engine/machinery-repair.ts`).
- Worker state covers skill, wage, fatigue, morale, certifications, injury and illness
  (`TurnContext.workers`).
- Contractor capacity is a shared NPC/player pool with weekly quotes
  (`desks.contractor`).

## 3. Proposals

### P-03-1 Implement-governed field pace is explained, not just applied `[exposure]`

**Backlog items:** B290, B298, B303, B252, B257, B322, B360.

**Today:** the engine makes field pace implement-governed rather than tractor-governed, and
crop-scoped machine enforcement exists. The UI shows capacity numbers but not why.

**Change:** the equipment desk's machine card shows the governing constraint for the current
job (`implement`, `tractor`, `crop-scope`, `fuel-buffer`) with the limiting value. A roller
setting appears only if the engine models it (B360); the pump's fuel-buffer behavior must come
from the engine, never be invented (B322).

**Acceptance:** each constraint label is produced by the engine's own capacity resolution in a
test; no setting is rendered that the engine does not model.

### P-03-2 Repair, downtime and auction economics from one quote authority `[state]`

**Backlog items:** B001 (11 reports), B013, B328, B336, B343, B324, B572, B739, B014.

**Today:** repair quotes, downtime, auction fees and depreciation are engine numbers, but
reports repeatedly ask for them to be reconciled in the UI and for the resume list after repair.

**Change:**

1. Project a repair quote record (`{machineId, partsCents, labourCents, days, vendor,
   resumeWorkOrderIds}`) from the engine's quote function.
2. Show the four-line cost reconciliation (parts, labour, downtime cost, resale delta) in the
   receipt.
3. Resume-on-repair becomes engine state: the paused work-order ids are persisted with the
   repair job, not inferred by the browser (B489).

**Acceptance:** repairing a machine resumes exactly the persisted orders; the quote shown before the repair equals the ledger posting after it.

**Risks:** auction economics touch cash and NAV; golden-run comparison.

### P-03-3 Per-attachment economics: evidence or nothing `[exposure]`

**Backlog items:** B016 (2 reports).

**Today:** the economic claim of an attachment (does it pay for itself?) is not yet evidenced.

**Change:** the equipment desk shows actual per-attachment utilization (hours, acres, revenue attributed) and deliberately makes no payback promise until the engine proves one.

**Acceptance:** no "pays for itself" copy exists without a settlement-backed calculation.

### P-03-4 Crew pools and labour-hour truth `[state]`

**Backlog items:** B073, B045, B126, B130, B145, B161, B190, B193, B196, B199, B597, B451,
B679, B829.

**Today:** labour-hour valuation is the worker system's truth; whether a booked crew completes
automatically or through a scheduled order is a scheduler decision; owner-hours accounting and
lag delivery exist.

**Change:** document and expose the crew pool configuration (drilling and planting share or
split), the scheduler's work-window gating, and owner-hours accounting. The flower enterprise's
per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as
real postings (B451) - the flower budget card already reads the result. Haul-crew hires get no
invented gameplay effect (B126).

**Acceptance:** a booked crew's completion path is deterministic and shown; labour costs for a
flower cut appear in the enterprise ledger; no UI claims an effect the engine does not model.

### P-03-5 Payroll, safety and welfare remain engine math `[exposure]`

**Backlog items:** B802, B803, B805, B835, B838, B840, B842.

**Today:** payroll penalties, workers' comp, welfare scoring, attendance, injury rolls,
night-fatigue recovery, safety gates, drift risk and standing deltas are engine rules.

**Change:** no new math. The people desk shows totals plus plain-language reasons only (already
the pattern), and every standing delta links to the incident that caused it.

**Acceptance:** each displayed reason maps to an engine record; no UI-computed rate exists.

### P-03-6 Contractor and consultant rules stated honestly `[exposure]`

**Backlog items:** B129, B140, B143, B151, B154, B158, B162, B166, B189, B194.

**Today:** contractor agronomy, settlement support for advanced instruments, conflict-of-interest
handling and subscription settlement are engine-owned or core design questions.

**Change:** state what is not modelled (e.g. tile drainage design, HTA settlement where absent)
on the contractor desk, and for conflicts of interest surface a strong nudge to a second opinion without inventing a rule.

**Acceptance:** every "not modelled" note matches an engine gap test; the nudge never blocks a valid action.

## 4. Full item inventory

All 90 items, ordered by report count.

## 5. Cross-theme dependencies

- Auction and lien settlement (theme 01).
- Machine fuel and drying equipment (themes 02 and 05).
- Worker standing and compliance (theme 07).
- Work orders bind to storage/haul paths (theme 05).

## 6. Risks

| Risk | Mitigation |
|---|---|
| Repair resume state diverges between browser and engine | Persist the resume list with the repair job; test save/load |
| Pace constraint labels drift from the engine | Labels produced by the same capacity resolution |
| Auction economics change cash/NAV | Golden run before/after |

## 7. Owner questions

1. Should drilling and planting share one crew pool? (Proposal: whatever the configured pool is,
   just document it; no change.)
2. Does a haul-crew hire have any gameplay effect beyond cost and standing? (Proposal: no, and
   the UI says so.)
3. Should consultant conflicts force a second opinion? (Proposal: strong nudge, never a block.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B001 | machinery-repair | rules-model | high | 11 (equipment-17-chisel-plow-12ft, equipment-18-field-cultivator-15ft +9) | Repair quotes, downtime and auction economics are engine numbers. |
| B014 | machinery | rules-model | medium | 2 (equipment-40-skid-loader-blade, equipment-41-skid-loader-forks) | Construction/wear math is engine-side. |
| B016 | machinery | rules-model | low | 2 (equipment-40-skid-loader-blade, equipment-41-skid-loader-forks) | Per-attachment economics are not yet evidenced; show actuals, not promises. |
| B013 | machinery-repair | rules-model | high | 2 (equipment-12-milking-parlor, equipment-14-planter-8row) | Repair quotes, downtime, auction fees and depreciation are engine economics. |
| B129 | contractor-capacity | tool-contract | low | 1 (contractors-04-tile-drainage-installer) | Tile spacing, depth and engineering choices would need core design work; the player buys a service, not a drainage design tool. |
| B140 | contractor-capacity | rules-model | low | 1 (contractors-08-custom-planting) | Stand establishment, emergence, population and depth quality are engine-owned. The UX shows their outcome; it does not redesign them. |
| B143 | contractor-capacity | rules-model | low | 1 (contractors-09-custom-drilling) | Drilling-versus-planting agronomy, emergence and residue handling are engine-owned; the UI translates their outcomes. |
| B151 | contractor-capacity | rules-model | low | 1 (contractors-11-crop-consultant-agronomist) | Whether the consultant's conflict should force a second opinion is a core rule question; the UX can strongly nudge but cannot change the rule. |
| B154 | contractor-capacity | rules-model | low | 1 (contractors-12-nutritionist) | Whether the conflict should force a second opinion is a core rule; the UX can only surface and encourage it. |
| B158 | contractor-capacity | tool-contract | low | 1 (contractors-14-lawyer) | The full contract/legal model, dispute adjudication and negotiation mechanics are engine-owned; the UX surfaces their state and gates. |
| B162 | contractor-capacity | rules-model | low | 1 (contractors-15-union-representative) | Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them. |
| B166 | contractor-capacity | tool-contract | low | 1 (contractors-16-beekeeper-pollination-contract) | Whether standing with the apiary should change contract terms is a core rule; the UX only reports the relationship honestly. |
| B189 | contractor-capacity | settlement-nav | low | 1 (contractors-23-market-analyst) | Settlement support for advanced instruments (HTA/options) where not modeled. |
| B190 | contractor-capacity | scheduler-night | low | 1 (contractors-23-market-analyst) | Owner-hours accounting and the scheduler's night delivery. |
| B193 | contractor-capacity | scheduler-night | low | 1 (contractors-24-paid-weather-service) | The work-window gating rules in the scheduler. |
| B194 | contractor-capacity | settlement-nav | low | 1 (contractors-24-paid-weather-service) | Subscription settlement and the freshness clock. |
| B196 | contractor-capacity | rules-model | low | 1 (contractors-25-neighbour-coffee) | Owner-hours accounting and one-day lag delivery. |
| B199 | contractor-capacity | rules-model | low | 1 (contractors-26-extension-bulletin) | Owner-hours accounting and three-day lag delivery. |
| B045 | labour-system | tool-contract | high | 1 (animals-05-sheep) | Shearing labour availability is a worker/contractor system detail. |
| B073 | labour-system | rules-model | high | 1 (automation-02-robotic-milker) | Labour-hour valuation is the worker system's truth. |
| B1105 | labour-system | rules-model | medium | 1 (66-agritourism-season-revenue-farmer) | Owner-hour conflict resolution comes from the labour system. |
| B126 | labour-system | rules-model | medium | 1 (contractors-03-custom-hauling) | Whether a haul crew hire has any gameplay effect beyond cost and standing is a core design question; the UI must not invent an effect. |
| B130 | labour-system | scheduler-night | medium | 1 (contractors-04-tile-drainage-installer) | Whether a booked crew completes automatically or through a scheduled work order is a scheduler decision. |
| B145 | labour-system | rules-model | medium | 1 (contractors-09-custom-drilling) | Whether drilling and planting share one crew pool or two is a simulation design question; the UX reflects the configured pool. |
| B161 | labour-system | rules-model | medium | 1 (contractors-15-union-representative) | The full labour system, retention model and how advice affects decisions are engine-owned; the UX surfaces the numbers that exist. |
| B410 | labour-system | rules-model | medium | 1 (equipment-37-fuel-tank-and-water-system) | Whether trough heating consumes energy or labour is decided by the engine; the UI shows the cost it receives. |
| B451 | labour-system | settlement-nav | medium | 1 (finance-08-flower-enterprise-budget) | Per-cut labour, cutter hire, cooler nights and packing costs must reach the enterprise ledger as real postings. |
| B597 | labour-system | scheduler-night | medium | 1 (land-09-flower-field-zones) | Whether a flower cut binds a cutter and crew through the scheduler is engine work. |
| B679 | labour-system | settlement-nav | medium | 1 (processing-07-flower-grading-line) | Labour/energy/packaging cost model, NAV/resale and the florist buyer outlet. |
| B802 | labour-system | rules-model | medium | 1 (workers-04-field-worker) | The exact lab latency draw, ramp extension in peak seasons, field skill floor and fatigue formula live in the engine. The UX displays and explains them; it does not recompute them. |
| B803 | labour-system | rules-model | medium | 1 (workers-04-field-worker) | Payroll penalties and workers' compensation math are engine-side. Show totals and plain-language reasons only. |
| B805 | labour-system | rules-model | medium | 1 (workers-05-livestock-worker) | Welfare scoring math, attendance probabilities, injury rolls and night-fatigue recovery live in the engine. The UX shows the states and explains them. |
| B829 | labour-system | settlement-nav | low | 1 (workers-13-cooperative-representative) | Equity valuation, call sizing and timing, patronage rate, penalties, haircut and settlement are engine rules. The UX displays them. |
| B835 | labour-system | rules-model | low | 1 (workers-15-food-bank) | Safety gate rules, standing deltas, intake caps and phases, distance limits and replay protection are engine rules. The UX presents them. |
| B838 | labour-system | rules-model | low | 1 (workers-16-neighbour-orchard) | Drift risk, buffer enforcement, standing deltas and pollinator interactions are engine rules. The UX shows them. |
| B840 | labour-system | rules-model | low | 1 (workers-17-neighbour-creek) | Setback distances, runoff and drift risk, standing deltas, water-right limits and curtailment are engine rules. The UX shows them. |
| B842 | labour-system | rules-model | low | 1 (workers-18-neighbour-town) | Standing deltas, donation eligibility, distance limits, intake and cash-gift accounting are engine rules. The UX presents them. |
| B844 | labour-system | rules-model | low | 1 (workers-18-neighbour-town) | No social or home-life simulation is intended. |
| B847 | labour-system | rules-model | low | 1 (workers-19-landlord-hansen) | No social or home-life relationship with the lessor is simulated. |
| B848 | labour-system | rules-model | low | 1 (workers-20-processor) | Payout pricing, welfare standing effects, spoilage timers, pickup scheduling and clawbacks are engine rules. The UX presents them. |
| B858 | labour-system | rules-model | low | 1 (workers-22-input-supplier) | If standing is not published as a read model, the card must show a generic supplier and say so honestly. |
| B860 | labour-system | scheduler-night | high | 1 (workers-23-flower-cutting-crew) | Per-cut crew booking tied to a specific cut work order is a scheduler guarantee; where it is missing, the UI must show a generic labour line rather than invent hours. |
| B1031 | machinery | scheduler-night | medium | 1 (48-used-equipment-sale-farmer) | Work-order binding and machine state come from the machinery/work-order system. |
| B1036 | machinery | scheduler-night | medium | 1 (49-machinery-auction-farmer) | Work-order binding comes from the machinery system. |
| B1039 | machinery | scheduler-night | medium | 1 (50-machine-age-condition-farmer) | Hours accrual depends on work-order recording in the machinery system. |
| B1041 | machinery | rules-model | medium | 1 (50-machine-age-condition-farmer) | Breakdown reliability modelling, if added, is engine work beyond this UX. |
| B252 | machinery | rules-model | medium | 1 (crops-13-sugar-beet) | Crop-scoped machine enforcement. |
| B257 | machinery | rules-model | medium | 1 (crops-14-alfalfa) | A distinct forage-cutter machine scope is a core guarantee, not a UI choice. |
| B288 | machinery | rules-model | high | 1 (equipment-01-utility-tractor-75) | Wear, breakdown hazard, fuel burn and service intervals are engine mechanics; the UI only shows them. |
| B290 | machinery | rules-model | high | 1 (equipment-01-utility-tractor-75) | Field-work pace being implement-governed rather than tractor-governed is a core simulation detail the UI can only reflect. |
| B292 | machinery | rules-model | high | 1 (equipment-02-row-crop-tractor-150) | Wear, fuel, service and breakdown are engine mechanics. |
| B296 | machinery | rules-model | high | 1 (equipment-03-row-crop-tractor-300) | Wear, fuel burn, service and breakdown are engine mechanics. |
| B298 | machinery | rules-model | medium | 1 (equipment-03-row-crop-tractor-300) | Field pace being implement-governed is a core simulation detail. |
| B303 | machinery | rules-model | medium | 1 (equipment-05-combine-class7) | Header crop scope, settings windows and loss math must be engine-exposed to be shown. |
| B312 | machinery | rules-model | low | 1 (equipment-07-grain-truck-25t) | Distance-based fuel accounting details and the default payload weight per bushel are core mechanics. |
| B315 | machinery | rules-model | low | 1 (equipment-08-second-grain-truck) | The economic claim of parallelisation is a simulation outcome, not something the UI can manufacture. |
| B316 | machinery | rules-model | low | 1 (equipment-08-second-grain-truck) | Distance fuel accounting and default bushel weights are core mechanics. |
| B322 | machinery | rules-model | low | 1 (equipment-10-irrigation-pivot) | Whether the pump consumes fuel from a buffer, and any yard-tank reserve behaviour, must come from the engine; do not invent a fuel gauge the simulation cannot honour. |
| B324 | machinery | rules-model | low | 1 (equipment-10-irrigation-pivot) | Auction commission, transport fees and depreciation floors are engine economics; the UI displays the final numbers. |
| B358 | machinery | rules-model | low | 1 (equipment-21-roller) | The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned. |
| B360 | machinery | rules-model | low | 1 (equipment-21-roller) | Any roller-specific setting (ballast, speed) should appear only if the engine models it. |
| B363 | machinery | rules-model | low | 1 (equipment-23-stone-picker) | The exact stone load, crop tolerance, dockage and fuel math are engine-owned. |
| B365 | machinery | rules-model | low | 1 (equipment-23-stone-picker) | The below-ceiling gate depends on a defined stone load; if the field has no stone data, the UI says "no stone survey" rather than implying a clean field. |
| B372 | machinery | persistence-lineage | low | 1 (equipment-25-mechanical-weeder) | Whether herbicide-resistance state is persisted is engine-dependent; the UI may show the strategic framing but must not claim a resistance change the simulation does not record. |
| B374 | machinery | tool-contract | low | 1 (equipment-26-row-hoe) | Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI warns rather than claiming a hard block it cannot guarantee. |
| B375 | machinery | persistence-lineage | low | 1 (equipment-26-row-hoe) | Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record. |
| B385 | machinery | rules-model | low | 1 (equipment-30-beet-defoliator-lifter) | Sugar percentage, tare and clamp quality math live in the engine. |
| B386 | machinery | tool-contract | low | 1 (equipment-30-beet-defoliator-lifter) | Whether a missing co-op contract is a hard gate or only a fallback is a core rule question; the UI must show exactly what the engine does. |
| B388 | machinery | rules-model | medium | 1 (equipment-31-grain-header-20ft) | Header loss, settings windows and mismatch penalties are engine math; the UI displays them. |
| B391 | machinery | rules-model | medium | 1 (equipment-32-corn-header-8row) | Header loss, mismatch and test-weight math live in the engine. |
| B394 | machinery | rules-model | low | 1 (equipment-33-grain-bin-and-silo) | Spoilage, shrink, heating and mycotoxin math live in the engine. |
| B396 | machinery | rules-model | low | 1 (equipment-33-grain-bin-and-silo) | Published resale anchors may differ from cash realisation at actual condition; the UI must show both clearly. |
| B402 | machinery | rules-model | high | 1 (equipment-35-grain-dryer) | Dryer wear and breakdown may not run on the Night tick; the UI can only display faults the engine produces. |
| B406 | machinery | rules-model | medium | 1 (equipment-36-barn-and-machine-shed) | The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give. |
| B413 | machinery | rules-model | low | 1 (equipment-38-greenhouse) | Energy/water consumption rules and protected-structure damage are engine-side. |
| B414 | machinery | rules-model | medium | 1 (equipment-39-skid-loader-bucket) | Construction condition gain and wear math live in the engine. |
| B416 | machinery | rules-model | low | 1 (equipment-39-skid-loader-bucket) | The economics of each attachment are not yet evidenced; the UI should show actual costs and returns rather than promised ones. |
| B496 | machinery | rules-model | medium | 1 (infra-06-gate) | Theft-night loss and its deterrence breakdown must be readable. |
| B696 | machinery | rules-model | medium | 1 (program-06-feed-disaster-aid) | Insurance and other recovery overlap is settled by the finance/insurance systems; the UI shows the combined outcome but does not decide it. |
| B699 | machinery | rules-model | medium | 1 (program-07-grazing-disaster-aid) | Insurance overlap is settled by the insurance system; the UI reports the combined outcome but does not decide it. |
| B761 | machinery | rules-model | medium | 1 (water-06-tile-drainage-system) | The trafficability effect on machine work is engine rules; the UI reads the resulting status. |
| B809 | machinery | tool-contract | medium | 1 (workers-06-logistics-driver) | Contractor pool sizing and regional rates are engine-side; the planner only shows the quote and availability the engine publishes. |
| B824 | machinery | rules-model | medium | 1 (workers-11-neighbour-farmer) | A durable lend/borrow obligation (machine leaves, returns, late penalty) needs an engine record if it is not already modelled; the UX only displays it. |
| B947 | machinery | rules-model | high | 1 (22-stone-bruise-rock-ingestion-farmer) | Machine wear and downtime scheduling are machinery-system rules; the UI only presents them. |
| B328 | machinery-repair | rules-model | high | 1 (equipment-11-tmr-mixer) | Diesel pricing, maintenance cost, repair downtime and auction economics are engine numbers; the UI displays the final amounts. |
| B336 | machinery-repair | rules-model | medium | 1 (equipment-13-bulk-milk-tank) | Auction fees, depreciation and repair quotes are engine economics. |
| B343 | machinery-repair | tool-contract | high | 1 (equipment-15-planter-16row) | Repair quotes, downtime, contractor rates and auction economics are engine numbers. |
| B489 | machinery-repair | rules-model | medium | 1 (infra-04-field-entrance) | Resume-on-repair must be engine state, not a browser assumption. |
| B572 | machinery-repair | rules-model | medium | 1 (land-02-river-bottom-80) | Whether tile blowouts occur by probability and how repair cost is set are engine rules. |
| B739 | machinery-repair | rules-model | medium | 1 (water-01-domestic-well) | Burst occurrence, repair window and setback distances are engine rules. |
