# 11 — Shop, parts, and preventive maintenance

**Priority: P1** · Merged from: gaps_b/05 + gaps_c/06 (minus roads/snow, DOT/vehicle files, grain-watch, fuel-storage permits)

Machinery wear, breakdowns, repair quotes with parts delays, infrastructure-asset
failures, and upkeep debt all exist. Missing is the *maintenance operation* around them: a
due list across the whole asset base, a parts shelf with lead times, a shop with bounded
daily capacity, and fence/corral/handling-facility repair as real work orders. This is
frequent, delegable work that decides whether planting and harvest windows are met.

## Why it matters

A missed bearing or a flat at V6 (or at 24% corn moisture) costs more than its repair
bill — it forfeits the window priced by the planting/harvest timing curves. Making
maintenance *actionable* converts the existing failure models from background physics
into scheduling pressure the agent can win or lose.

## What exists today (do not rebuild)

- Machine wear, service intervals, breakdown hazard/rolls, repair quotes with parts delay
  and downtime (`lat.md/machinery-labor.md` §Machinery wear).
- Upkeep categories, accrual debt, deferral tradeoffs, overhead reserve hours
  (`lat.md/machinery-labor.md` §Inputs and upkeep).
- Infrastructure asset inventory (fences, gates, barns, silos, bins, wells, pumps,
  generators) with inspection due days and failure effects blocking work
  (`lat.md/land-water.md` §Farm utilities).
- Bin prep multipliers, spoilage, drying, aeration (`lat.md/crop-operations.md` §Hauling
  and storage) — bin *readiness before harvest* already exists; the excluded piece is only
  the ongoing monitoring rounds.
- Safety certifications, bin-entry confined-space gates, heat/ergonomic hazards, PPE
  (`lat.md/environmental-systems.md` §Worker safety).
- Night structure wear and inspection lottery precedents (`lat.md/finance-night.md`).

## What to build

### Preventive-maintenance program

- A maintenance seam holding bounded due-tasks per asset: interval, labor hours, cost,
  last-done day — derived from the *existing* machine service intervals and infrastructure
  inspection due days, surfaced as one agent-visible queue (`get_maintenance_due`).
- Overdue tasks raise the asset's failure hazard through the existing `breakdownHazard`
  and infrastructure-failure surfaces; completion lowers it. No second wear model — the PM
  program feeds the existing one.
- Winter lay-up / spring de-winterize as dated PM items (the lay-up notice already exists).

### Parts inventory and repair jobs

- Bounded parts stock (filters, belts, hoses, bearings, shear pins, tires) with on-hand
  counts, reorder points, vendor lead time, and expedited-shipping cost. An in-stock part
  zeroes the existing `repairPartsDelayDays`; an out-of-stock part keeps or extends it.
- `order_parts` posts purchase and delivery arrives after lead time (doc 06's shared
  latency rule — parts arrive on a truck, not instantly).
- Open repair jobs: `open_repair_job` (diagnose: owner-hours and a seeded
  misdiagnosis risk), then completion bounded by parts and shop capacity.

### Shop capacity

- A shop with bounded repair-hours per day and a tools tier. In-house repair (cheap,
  skill-capped — the assigned hand's skill from doc 04 limits which jobs are completable)
  vs dealer/mobile mechanic (expensive, backlog at peak season, but unbounded skill).
  `book_dealer_service` mirrors contractor booking with a multi-day backlog price.

### Fences, corrals, and handling facilities

- Fence/corral/chute/loading-ramp repair as work orders against the existing
  infrastructure-asset records: a failed fence blocks pasture assignment (already wired
  through `failedInfrastructureKinds`) and, with doc 05, a broken fence is also an escape
  and predation vector.
- `repair_fence` / `repair_corral` as schedulable operations with materials cost.

### Building checks

Roof/door/fan/thermostat chores per building — the structural twin of doc 05's barn
ventilation care: a failed ventilation fan discovered by a building check is a fast
poultry/dairy welfare event, not a slow surprise.

### Prevention payoff (revision addendum, doc 15 rule 25)

- Primary mechanism: **short feedback loop**. Overdue PM raises `breakdownHazard` and
  infrastructure failure within weeks; the pre-planting/pre-harvest persona puts the failure
  right against a priced window.
- Secondary: a maintenance-compliance conduct signal and a scenario with a higher hazard
  frequency so skipping maintenance is reliably punished inside a single season rather than
  only over multiple years.

## Out of scope here

Roads, lanes, bridges, snow removal (excluded); vehicle files, DOT inspections,
hours-of-service, weigh stations (excluded); grain-bin monitoring rounds/grain-watch
(excluded — spoilage math and pre-harvest bin prep remain as-is); fuel/chemical storage
permits and SPCC-style compliance events (regulatory, excluded); precision-ag tech upkeep
(technology adoption excluded).

## First slice

1. The consolidated maintenance due list over existing assets, with overdue hazard
   effects.
2. One parts item with lead time feeding the existing repair delay.
3. Shop capacity with in-house vs dealer choice.
4. Fence repair on one paddock.
5. Persona: "planting in ten days: two tractors past service hours, a truck-sized repair
   job, and a fence down — sequence the shop without missing the window."

## Agent test

"Pre-harvest week: the combine needs a header bearing (in stock), the grain cart a belt
(three-day lead), the barn fan failed, and the corral gate is sagging before the vet
visit (doc 06). Sequence the shop bay, order the belt, and keep the harvest window."

## Acceptance criteria

- Absent seam: failure rates exactly as today; standard hashes unchanged.
- Overdue maintenance raises hazard and completion lowers it, through existing surfaces.
- Parts stock and shop capacity bound repair throughput deterministically.
- Invariants reject negative inventory, orphaned repair jobs, and due tasks without an
  asset (`lat.md/invariants.md` §Foundation and extra).
- An exploit probe confirms skipping maintenance cannot preserve resale/NAV at sale — the
  existing condition-based auction/valuation paths already price it; keep them honest.
- **Benchmark discrimination (doc 15 rule 26):** a persona or ablation shows the preventive
  decision beats passive play in expectation over the seed set, reported beside NAV.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/machinery-labor.md` §Machinery wear | Hazard/repair surfaces the PM program feeds |
| `lat.md/machinery-labor.md` §Inputs and upkeep | Upkeep debt and deferral tradeoff precedent |
| `lat.md/land-water.md` §Farm utilities | Asset inventory, inspection days, failure gates |
| `lat.md/finance-night.md` §Lifecycle and household | Night wear/inspection ordering precedent |
| `lat.md/scheduler.md` §Capacity | Shop/parts work competes for crew slots |
| `lat.md/compliance-trade.md` §Records and logbooks | Maintenance entries join the operations log |

**Absence check**: `rg '(partsInventory|shopCapacity|repairJob|maintenanceDue|repairFence)' src` → no hits (upkeep debt exists but no parts/shop layer); re-run before implementation.
