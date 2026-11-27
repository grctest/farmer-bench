# Stage 7 — Mitigation payoff

The agent needs a stony uncaught-rock year to cost more than a clean year, and a mitigation it can actually choose. **Partly works:** stones can now be picked through a generic work order and damage is real, but the rock trap cannot be engaged and downtime does not block work, so the mitigation payoff is incomplete.

## What works

- `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:261-275`) accepts an `operation` validated against `WORK_ORDER_OPERATIONS` (`src/farmbench/tools/registry-work-orders.ts:196-197`), which includes `'stone_pick'` (`src/farmbench/engine/scheduler/work-orders.ts:28`). The work order binds `machine_operator` capacity (`scheduler/index.ts:200`) and its completion reduces `field.stoneLoad` (`src/farmbench/engine/crop-operations.ts:1182`).
- Avoiding stones lowers `stoneBruiseDockagePct` (`soil-grading.ts:179-182`) and `stoneDamageProbability` (`:185-188`) and removes the untrapped rock damage branch (`crop-completion.ts:967-974,1283-1294`), so picking genuinely changes settlement inputs.
- `get_field_status` exposes the reduced `stoneLoad` (`src/farmbench/engine/observe-views.ts:1174`) so the agent can verify the work.

## What is broken or missing for an AI agent

- **F-02:** there is no `configure_machine`/`rockTrapEngaged` writer, so the alternative mitigation (trap) cannot be chosen; trap engagement is permanently false.
- **F-01:** even after damage, the machine is not withheld from service, so the agent pays the bill but does not lose the field-work days; the cost/benefit of picking is understated relative to the documented mechanic.
- **F-06:** `stone_pick` is never advertised as an opportunity in `buildObservation` or `profit-opportunities.ts`, so an agent must guess the operation string rather than being guided to it.
- **F-07:** the environmental-lens counterfactual is static-NAV, not a harvested-and-sold stony-vs-clean pair, so no published band proves the payoff. [[lat.md/validity#Calibration and performance]]

## How to fix

1. Add the trap tool (F-02) and make downtime bind capacity (F-01) so both mitigations have real, opposite effects.
2. Add a `stoneOpportunity()` with `enablingTool:'start_work_order'` and `operation:'stone_pick'`, priced from the current dockage and damage probability.
3. Publish a seed-1 stony-vs-clean counterfactual with both yields harvested and sold, asserting lower cash in the stony arm and recovery after picking. [[lat.md/validity-evidence#Baselines]]

## Evidence

`src/farmbench/tools/registry/scheduler.ts:261-275`; `src/farmbench/tools/registry-work-orders.ts:196-197`; `src/farmbench/engine/scheduler/work-orders.ts:28`; `src/farmbench/engine/scheduler/index.ts:200`; `src/farmbench/engine/crop-operations.ts:1182`; `src/farmbench/engine/soil-grading.ts:179-188`; `src/farmbench/engine/crop-completion.ts:967-974,1283-1294`; `src/farmbench/engine/observe-views.ts:1174`. Probe unavailable (shared-mount EIO).
