# Stage 5 — Waste duty gate

The waste system must levy a real cost or standing hit when cull flowers are left unmanaged, and `WasteDutyKind` must include a flower-cull duty or the route is advisory. Cash charges are real for 11 generic duties; the standing hit is notice-only and there is no flower duty.

## What works

- `WasteDutyKind` has 11 duties and `WASTE_DUTY_KINDS` a stable order (`waste-system.ts:63-89`); `DUTY_COST_CENTS` publishes per-duty costs (`:95-107`) and `wasteDutyCostCents` reads that one table (`:142-148`).
- `chargeWasteDuty` posts a balanced `utilities` debit / `cash` credit and recomputes `cashCents` (`waste-system.ts:157-175`). It has live tool callers in `collect_waste` (`tools/registry/operations.ts:204`) and `contain_spill` (`:355`), so the cost is not merely published.
- `wasteStandingHit(missed) = min(100, missed × 5)` (`waste-system.ts:328-333`) is consumed by `wasteInspectionOutcome` (`:687-725`) alongside a seeded sample and liability.
- `expiredProductApplied(expired, applied)` (`waste-system.ts:268-273`) is exported through `public/engine.ts:490` and `public/engine-operations.ts:242` — published, but with **no production caller** (F-05).

## What is broken or missing for an AI agent

- **No flower-cull duty.** `WasteDutyKind` (`waste-system.ts:63-74`) lists container return, chemical disposal, spill cleanup, used oil, tyres/batteries, plastic twine, dead stock, manure storage, dust control, well decommission and noxious weeds. A cull flower pile has no duty to schedule, so `collect_waste` cannot charge for it.
- **The standing hit is advisory.** `automation.ts:318-365` calls `wasteInspectionOutcome` and uses only `outcome.liabilityCents` for a cash debit (`:328`) and `outcome.standingHit` inside a notice message (`:364-365`); no `adjustNeighbourStanding`/reputation write consumes it. An unmanaged cull pile therefore has no standing consequence.
- `expiredProductApplied` has zero production callers (only public re-exports), so the label-violation half of the waste rules is dead for flowers and everything else.
- `contain_spill` falls back to `'spill_cleanup'` for unknown duty names (`operations.ts:334-337`), so a caller-requested `flower_cull` duty would be silently repriced as a $450 spill cleanup — a silent fallback (F-04).

## How to fix

1. Add `'flower_cull'` to `WasteDutyKind` and `WASTE_DUTY_KINDS` (`waste-system.ts:63-89`) with a published cost in `DUTY_COST_CENTS` (`:95-107`) and a regulation row in `WASTE_DUTY_REGULATIONS` (`:600-604`).
2. Apply `wasteInspectionOutcome.standingHit` to neighbour standing at `automation.ts:318-365` via `adjustNeighbourStanding` (`community.ts`), not just to a notice.
3. Replace the `contain_spill` fallback (`operations.ts:334-337`) with an explicit `UNKNOWN_DUTY` rejection, and wire `expiredProductApplied` into a live compliance check or remove it.

## Evidence

- `src/farmbench/engine/waste-system.ts:63-107,142-175,268-273,328-333,687-725`; `engine/automation.ts:318-365`; `tools/registry/operations.ts:204,334-337,355`; `public/engine.ts:490`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('manage_waste', { action: 'collect', dutyKind: 'flower_cull' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: duty falls back to `spill_cleanup`/`container_return`, standing unchanged because `standingHit` is notice-only. [[lat.md/environmental-systems#Waste handling]]
