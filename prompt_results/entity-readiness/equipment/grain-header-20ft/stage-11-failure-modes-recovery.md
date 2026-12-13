# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified; one gap assigned to stage 2).

## Claim under test

The distinct failures - wrong header on crop, header on non-combine, missed switch window, rock ingestion/breakdown, storm-damaged lay-up, sale of an already-sold header - each need a specific non-destructive rejection code and a recovery path. Invariants must prevent a grounded header being used, a lost lot credited twice, or a sold header staying in NAV. A rejected order must leave cash and inventory unchanged.

## Matrix

| Failure | Rejection | Recovery | Evidence |
|---|---|---|---|
| Wrong header for crop | `IMPLEMENT_INCOMPATIBLE` at order creation/activation/verdict | bind a scoped header (`configure_machine`) | registry-work-order-harvest.ts 401-455; machine-capability.ts 900-975 |
| Header on non-combine | `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" | mount on a combine | machinery.ts 956-968; machinery-configure.ts 232-260 |
| Missed switch window | header switch books `switchHoursPending`, so the order simply has fewer productive hours; a closed planting/harvest window is refused by `outsideCatalogWindowWarning`/carry-over cancel | reschedule or switch earlier | scheduler/index.ts 1084-1095; carry-over |
| Rock ingestion / breakdown | rock: priced damage + `readyTick`/`outOfService`; breakdown: order paused with `repair_machine` enabling tool | repair, then resume | harvest.ts 517-565; machinery-system.ts 505-530 |
| Storm-damaged lay-up | notice + write-down (`MACHINE_STORM_DAMAGE`) | repair, then lay up under cover | infrastructure-assets.ts 1482-1545 |
| Sale of sold header | `UNKNOWN_MACHINE` (fleet record removed) | none needed | machinery.ts 1488-1494; auction 220 |
| Illegal double repair | `REPAIR_ALREADY_PENDING` | wait for `readyTick` | machinery-repair.ts 155-170 |

## Invariants

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121) checks unique machine ids (1267-1268), one bound machine per order (1345), lay-up shed references (722-737), installed-field references (1385-1405) and safe-integer money fields (1457-1465).
- The invariants do **not** encode "a grounded header cannot be bound"; that is enforced by `machineCapabilityVerdict` (machine-capability.ts 199-236), which raises `MACHINE_OUT_OF_SERVICE` with `repair_machine`.
- Lot double-credit is prevented by the `L-<order.id>` identity plus `combineLossApplied` and `hasHaulReceipt` stamps, not by an invariant.
- Every refusal branch returns the original `state` object, so a rejected order cannot partially post cash or inventory.

## Notes

- The one unrecovered failure is the catalog-only header binding (GH-03): a header that was never purchased can be used, and there is no ownership invariant to catch it. It is recorded in stage 2.
