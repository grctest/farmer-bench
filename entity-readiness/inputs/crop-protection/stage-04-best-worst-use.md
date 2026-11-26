# Stage 4 — Best and worst use — `crop protection SKUs`

Correct label-rate/timing sprays suppress pests; wrong stage, buffer, PHI/REI violations, under-dose, expired stock and same-mode streaks produce distinct penalties. Under-dose/tank-mix resistance increments are hard-coded off in the standard path.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Label setback/buffer blocks | source-verified | PASS | src/farmbench/tools/work-order-label-checks.ts:47,81; registry-work-orders.ts:1571-1589 |
| PHI/REI labels checked | source-verified | PASS | src/farmbench/tools/work-order-label-checks.ts:278-279, :443-445 |
| Harvest inside PHI downgrades lot to sample grade | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1417-1430 |
| Overdue sprayer over-applies chemistry with crop damage | source-verified | PASS | src/farmbench/engine/crop-operations.ts:546-571 |
| `resistanceFactorAfterSpray` supports under-dose/tank-mix/streak increments | source-verified | PASS | src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray:1432-1452 |
| Standard path hard-codes `underDosed:false`, `tankMixConflict:false` | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:318-328 |

## Full trace

- **Public tool/action + exact schema.** `spray_field` with label-relevant args; `scout_field` for threshold.
- **Registration/availability.** As prior stages.
- **Handler.** Legal blocks reject; non-legal cuts log violations for inspection lottery.
- **Engine mutation.** Over-rate damage/carryover; PHI grade downgrade at harvest; resistance via streak only in standard.
- **Scheduler/Night caller.** Night agronomy (`agronomy.ts#fieldMoaResistance`) reads completed sprays.
- **Persisted state/invariants.** `field.cropStand`, `workOrders`, `field.herbicideCarryover` (decay in soil.ts), residue/PHI records.
- **Observation/alert.** Scout advice, spray-stop status, withdrawal readouts.
- **Ledger/NAV.** Over-rate extra chemical bill posted by machinery night pass; grade dockage at sale.
- **Exact source symbols.** `work-order-label-checks.ts:47,81,278-279,443-445`; `crop-completion.ts:1417-1430`; `agronomy.ts:318-328`; `application-constraints.ts:1432`.
- **Evidence class.** Source-verified; no paired runtime run.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL (resistance flags). Observable PASS. Settled/durable PASS. Repeatable PASS. Finding: disabled increments.

## Stage verdict

**Partially functional** — most misuse penalties live; under-dose/tank-mix resistance unreachable in standard.
