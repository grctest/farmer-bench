# Stage 3 — Partner enterprise work

**Intended behavior.** Once the second enterprise exists, feeding, watering, care, health and chores must be reachable through public tools, consume the same real capacity as crop work, and be arbitrated fairly by the shared scheduler. Design intent: `lat.md/livestock.md#Herds` (`get_herd_status` publishes care-due reasons via `careStatus`), `lat.md/livestock-systems.md#Housing and grazing` and `#Welfare and husbandry`, `lat.md/scheduler.md#Work orders` ("single mutation path for field and livestock operations"), `lat.md/scheduler.md#Capacity` and `#Scheduling loop`.

**What works now.**

- Partner registration and care are real: a seed-1 probe found `buy_livestock feedlot 10` and `beef_cow_calf 5` both commit herd state and ledger (`costCents 1,200,000` / `750,000`); `manage_livestock feed`, `manage_bees place`, `manage_bees feed/water/treat` are reachable through the `manage_livestock`/`manage_bees` action tables (`src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-bees.ts`). `get_herd_status` publishes care-due reasons (`lat.md/livestock.md#Herds`).
- The old `manage_livestock feed` false-failure is fixed (IE-15 FIXED): the handler commits feed state and returns `code:'OK'`, putting `feedHazardCode`, `hazard` and `hazardNote` in `data` (`src/farmbench/tools/livestock/registry-livestock.ts:501-536`). A seed-1 feed returned `OK` with `feedReserveKg 0 → 50`; an off-card feed now reports hazard informationally rather than as a failed tool envelope.
- The former `hoof_trim` dead end is closed: `runHoofTrimSession` (`src/farmbench/engine/herd-work.ts:205-225`) is dispatched by `manage_herd_work action='trim'` (`src/farmbench/tools/registry/herd-work.ts:78-80`), completing the session and stamping a `foot_trim` care task.
- Capacity is genuinely state-derived (IE-4a FIXED): `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) feeds `runScheduler` and `get_action_capacity`; probe reported `machines:10, schedulableMachines:10`, and buying kit / hiring crew raises slots (`lat.md/scheduler.md#Crew capacity caveat`).

**What is broken or missing now.**

- **Livestock chores still bypass the scheduler (IE-4b remainder).** A source search for `createWorkOrder` in `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/registry/herd-work.ts` and `src/farmbench/tools/registry/species-husbandry.ts` returns nothing: feeding, watering, care and herd-work mutate herd state directly and consume zero scheduler capacity. `lat.md/scheduler.md:3` still calls work orders "the single mutation path for field and livestock operations," which is only true for crop work. This is the main reason a two-enterprise agent can still starve crop work of attention accounting — the partner enterprise's labour is invisible to `get_action_capacity`.
- **Enterprise-fair arbitration now exists but is not exercised by those chores.** `WorkOrderState` carries `domain`/`enterpriseId` (`src/farmbench/engine/scheduler/work-orders.ts:244-245,382-383`) and `sortWorkOrders` round-robins across enterprise queues within a priority band (`:1085-1129`). A seed-1 `plant_field` produced `WO-001:plant:dom=crop:ent=F-001:queued`. But because livestock work never becomes an order, fairness only applies among crop orders.
- Auto-dispatch binds an idle machine without an implement-compatibility check (unchanged from v1/v2); not fatal for a two-enterprise loop but worth documenting.

**Exact fixes.**

1. Route the main livestock chores (`feed`, `water`, `care`, `hoof_trim`, species chores) through `createWorkOrder` with `domain:'livestock'` and `enterpriseId:<herdId>`, or charge them explicitly against `CapacityResources` (add a `choreHours` debit shared with `phaseCapacity`). Keep direct mutation as a fallback only when no capacity is available.
2. Update `lat.md/scheduler.md:3` to state the actual scope ("single mutation path for field operations; livestock chores mutate directly") until fix 1 lands.
3. Share the machine/implement eligibility predicate between `activateOperationWorkOrder` and the auto-dispatch bind sites in `src/farmbench/engine/scheduler/index.ts`.
