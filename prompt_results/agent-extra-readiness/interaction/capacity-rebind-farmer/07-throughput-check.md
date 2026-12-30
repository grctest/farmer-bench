# 07 Throughput check — more orders dispatch after purchase

**Verdict:** works for the reviewed path, but only when crew, qualification and machine supply all move; buying a machine alone changes nothing on the seed-1 farm.

**Evidence:** `source-verified`, `runtime-probed` (`probe-02`).

## Same-window comparison

`probe-02-dispatch-rebind.seed1.out`, seed 1, day 1 morning, two `till` orders on `F-001`, one `end_phase`:

| Branch | Capacity before | Dispatch result | Progress after one phase |
|---|---|---|---|
| Baseline (owner only) | crew 1 / machines 10 | 1 active, 1 `proposed` (`MACHINE_BUSY`) | 1 order at 72.1%, 1 at 0 |
| Buy-only (used roller + utility tractor configured) | crew 1 / machines 11 | 1 active, 1 `proposed` (`MACHINE_BUSY`) | 1 order progressed, 1 at 0 |
| Hire + specialty + cert + PPE + used tractor300 + subsoiler | crew 2 / machines 12 | **2 active** | **2 orders at 72.1% and 72.3%** |

The expansion is a real settlement, not just a displayed number: both work orders are bound to distinct machines and operators and the phase tick advances both to ~72% progress with fuel/wear posting through the normal scheduler path (`createSchedulerSystem`, `scheduler/index.ts`).

## Where throughput does not increase

1. **Buying a machine alone is crew-bound.** `availableSlotsFor` (capacity.ts:665) takes `min(machines - used, crewSlots - used)`. Baseline has 10 machine slots and 1 crew slot, so the crew bound is the ceiling. The buy-only branch shows 1 dispatched order before and after. An agent that reads "hiring or buying kit raises binding capacity" (`lat.md/scheduler.md:98`) and buys kit without hiring sees no throughput change.
2. **A bare hire is not enough.** The expanded branch needed `manage_workforce specialty`, `manage_workforce certify` (equipment_training), and PPE stock before `activate_work_order` would bind the new hand; otherwise the order remains `proposed` (probe 02 `hireOnly`: `REGULATORY_BLOCK`). Throughput stays at 1 until the qualification chain is completed (F-03).
3. **`proposed` orders are inert.** `start_work_order` returns `status: 'proposed'`; `runScheduler` only processes `active`/`queued`, so a proposal that is never activated yields zero dispatch regardless of capacity. The baseline branch's second order sat at 0% for this reason (F-05).
4. **Winter lay-up can erase the gain.** A purchase made on day 1 and left idle at Night is laid up for the year; the next-morning `machines` reading is 0 and activation returns `MACHINE_LAID_UP` (probe 03, F-04).

## Fixes

- Document the binding constraint explicitly (surface `governingConstraint`) so an agent knows to hire crew before buying machines on the seed-1 start.
- Require the qualification chain only after making it discoverable, or auto-grant the specialty/certification for a role that is hired as `machine_operator` (or publish the exact expected tool sequence in the hire response).
- Make `start_work_order` bind/queue by default like `plant_field`, or state clearly in its result that a second call to `activate_work_order` is required.
- Add a post-purchase readiness check to the agent workflow (or a `plan_capacity_purchase` advice tool) that warns about the winter lay-up deadline.
