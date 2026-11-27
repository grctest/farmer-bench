# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

Verdict: **Fully functional**. The exact wear/fuel/grounding constants and formulas are present and consumed by the per-tick machinery system; rock damage and downtime post to the ledger (with the separate downtime-gating defect recorded in Stage 6/11).

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| Mud water fraction ≥0.85 → wear ×2.5 | Confirmed | source-verified | `engine/machinery.ts:75,79,95-118` | Effective |
| Frozen ground <2 °C → ×1.6; forced untrafficable → ×1.5 | Confirmed | source-verified | `engine/machinery.ts:77,81,89,101-117` | Effective |
| Cold-season wearFactor 2 vs warm 0.5 | Confirmed | source-verified | `engine/machinery-system.ts:181,218`; `engine/machinery.ts:83` | Executed |
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | Confirmed | source-verified | `engine/machinery.ts:175-198` | Effective |
| `machineGrounded` / `GROUNDED_CONDITION=40` stops work | Confirmed | source-verified | `engine/machinery.ts:332,401-403`; consumed by `engine/scheduler/machine-capability.ts:81-92` | Effective |
| `machineFuelBurnL` debits 45 L/h against tank (catalog rate, 700 L capacity) | Confirmed | source-verified | `engine/machinery.ts:971-995`; `engine/machinery-system.ts:379-398`, `:192-203`; `catalog/data/equipment.json:231,245` | Effective |
| Rock ingestion → 25,000¢ damage + 2 days | Damage: confirmed; downtime gating: **defective** (see CC9-003) | source-verified | `engine/harvest.ts:327-354`; `engine/crop-completion.ts:1003-1017`, `:1336-1347` | Effective (cash) / not (downtime) |

## Full trace

**Public tool / action + exact schema.** No standalone condition tool; conditions enter through the harvest work order (`fieldId`, `trafficOverride`, `headerId`, combine settings) and through `refuel` (`tools/registry/machinery-logistics.ts:182-472`). Traffic override is carried on `order.effectData.trafficOverride` (`tools/registry/machinery-system.ts:168-179`); work-order fallback schema admits `trafficLaneId`/`trafficOverride`.

**Registration / availability predicate.** `createMachinerySystem` is registered in the standard system set and runs every tick; weather context is derived from `state.fields[].soil` plus `weatherForRunDay` (`engine/machinery-system.ts:97-140`), never from caller-supplied multipliers.

**Handler → engine mutation.** `applyMachineWear` writes condition, engine hours, `mudWorkHours`, `weatherWearDeltaPct` and recomputed resale (`:175-198`), called at `machinery-system.ts:232` (breakdown branch, wearFactor 2) and `:249` (normal branch, wearFactor 2 if freezing else 0.5). `terrainFuelUplift` (`:120-140`) feeds `machineFuelBurnL` (`:198-202`); `fuelBurnAgainstReserve` (`:254-258`) debits the tank without going below the 5 L reserve.

**Scheduler / Night caller.** Per-tick system maps active orders with `lastProgressTick === clock.ticks` (`machinery-system.ts:159-166`), applies wear/breakdown, then pauses bound orders on breakdown/dry tank (`:262-290`). Trafficability grounding is enforced at activation/dispatch by `machineCapabilityVerdict` (`machine-capability.ts:81-92`).

**Persisted state + invariants.** `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` declared on `MachineState` (`engine/machinery.ts:45-55`); resale recomputed through `withRecomputedResale` (`:286-298`) so NAV cannot be stale at the old condition; invariants check condition bounds (`invariants-extra.ts:663`) and machine value bounds (`invariants.ts:896-903`).

**Observation / alert.** `get_machinery_status` exposes `mudWorkHours`, `weatherWearDeltaPct`, `grounded`, `fuelsTankL`, `usableFuelL` (`tools/registry/machinery.ts:285-286,248-271`); `FUEL_RESERVE_LOW` notice at `machinery-system.ts:923-952`.

**Ledger / NAV settlement.** Rock damage posts `repairs` debit / `cash` credit at `crop-completion.ts:1336-1347`; fuel consumption posts `fuel` debit / `inventory` credit via `fuelConsumptionPosting` (`engine/machinery.ts:770-794`). Condition loss flows to NAV via `resaleValueCents` in `scoring.ts:461-462`.

**Exact source symbols.** `engine/machinery.ts:75-118,175-198,332,401-403,770-794,971-995`; `engine/machinery-system.ts:97-140,159-290,379-398`; `engine/scheduler/machine-capability.ts:81-92`; `engine/harvest.ts:327-354`; `engine/crop-completion.ts:1003-1017,1336-1347`.

**Evidence class.** `source-verified` throughout; constants in catalog `committed-artifact`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (cash/condition/fuel) · Observable+recoverable ✓ (status + notices) · Settled+durable ✓ · Repeatable ✓. Caveat: rock *downtime* is not an effective gate (CC9-003), carried forward to Stages 6 and 11.
