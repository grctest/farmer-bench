# Stage 9 — Interaction with crops, livestock and storage

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| Dry machine tank pauses active work order | source-verified | `machinery-system.ts:253-288`, reason `machine refuel — tank dry` | Effective — PASS |
| Fuel burn is posted into work-order/fuel cost | source-verified | `lat.md/scheduler.md#scheduling-loop` (`scheduler/index.ts` posts fuel and wear); note burn here is from `machine.fuelTankL` | Effective — PASS |
| Frozen water reduces usable water only in cohort/individual detail | source-verified | `livestock.ts#updateLivestock:524-535` gated by `livestockDetail !== 'herd'` | Effective — PARTIAL |
| Standard herd care penalty checks raw reserve quantity only | source-verified | `livestock-tick.ts#herdHasTickReserves:321-333` used `:428` | Effective — FAIL |
| No double-spend of one litre (burn vs resale) | source-verified | burned litres disappear from machine tanks; diesel lot sold only via `sell_structure`/market paths with lot removal; no shared id | Effective — PASS (structural) |
| Hauling fuel reaches delivered grain cost | source-verified | `elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM` via `lat.md/marketing-channels.md#elevator-and-freight`; separate from yard diesel | Effective — PARTIAL (different fuel seam) |
| Outages have specific non-destructive codes | source-verified | `PREREQUISITE`+`enablingTool`, `FUEL_RESERVE_LOW`, `GRAZING_ERRORS.WATER_FROZEN` | Observable — PASS |

## Full trace

- **Public tool/action + exact schema.** Crop work orders via `create_*_work_order`/`activate_work_order` (`machine_id`, `operator`); `refuel`; `manage_livestock action:'water'`; `manage_water_ops`.
- **Registration / availability predicate.** Work-order tools in field_work/domains; crop tools bind machine/operator or queue (`lat.md/tool-domains.md#work-order-tools`).
- **Handler.** `machinery-system.ts#createMachinerySystem:144-299` computes burn and pauses work orders; `livestock-tick.ts#advanceHerdForTick` applies care/thirst outcomes.
- **Engine mutation.** `machine.fuelTankL` decremented; `workOrder.status -> paused_operator`; herd water reserves/quality updated.
- **Scheduler / Night caller.** `runScheduler` consumes active orders; `machinery` system runs after scheduler in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-42`). `runNightDomainPasses` advances herd detail.
- **Persisted state + invariants.** Work-order status/effectData coupling in `invariants.ts`; `fuelTankL` bounds in `invariants-foundation.ts:315-321`.
- **Observation / alert.** `WORK_ORDER_PAUSED` style notices; `FUEL_RESERVE_LOW`; `HERD_HUNGER_THIRST` (`livestock.ts:540-549`).
- **Ledger / NAV settlement.** Fuel/wear ledger from scheduler; herd condition/value deltas in `environmentalQualityBreakdown` (`scoring.ts:311`).
- **Evidence class.** `source-verified`.

## Stage verdict

**Partially functional.** Field-work gating on a dry machine tank is live and non-destructive. Livestock consequence of frozen farmstead water is not live in the default herd path (`FTW-04`), and the farmstead water system structure is not an engine input to herd survival at all (`FTW-03`).
