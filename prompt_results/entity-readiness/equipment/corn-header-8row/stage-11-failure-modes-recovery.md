# Stage 11 - Failure modes and recovery

Verdict: **Fully functional** (source-verified; one gap assigned to stage 2).

## Claim under test

Wrong header on soybeans/small grains, header on non-combine, missed switch window, rock ingestion/breakdown, storm-damaged lay-up and sale of an already-sold header each need a specific non-destructive code and a recovery path. Invariants must prevent a grounded header being used, a lost lot being credited twice, or a sold header staying in NAV; a rejected order leaves cash and inventory unchanged.

## Matrix

| Failure | Rejection | Recovery | Evidence |
|---|---|---|---|
| Corn header on soybeans/small grains | `IMPLEMENT_INCOMPATIBLE` at order creation/activation/verdict; with explicit override the 18% loss + dockage is priced | bind a scoped header (`configure_machine`) | registry-work-order-harvest.ts 401-455; machine-capability.ts 900-975; harvest.ts 437-469 |
| Header on non-combine | `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" | mount on a combine | machinery.ts 956-968; machinery-configure.ts 232-260 |
| Missed switch window | switch hours reduce productive hours; closed windows refused by the catalog-window warning / carry-over cancel | reschedule or switch earlier | scheduler/index.ts 1084-1095 |
| Rock/breakdown | priced damage + `readyTick`/`outOfService`; order paused with `repair_machine` | repair then resume | harvest.ts 517-565; machinery-system.ts 505-530 |
| Storm-damaged lay-up | notice + write-down | repair and lay up under cover | infrastructure-assets.ts 1482-1545 |
| Sale of sold header | `UNKNOWN_MACHINE` after removal | none needed | machinery.ts 1488-1494; machinery-auction.ts 220 |
| Double repair | `REPAIR_ALREADY_PENDING` | wait for `readyTick` | machinery-repair.ts 155-170 |

## Invariants

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (121): unique machine ids (1267-1268), one bound machine per order (1345), lay-up shed references (722-737), installed-field references (1385-1405), safe-integer money fields (1457-1465).
- "Grounded header cannot be bound" is enforced by `machineCapabilityVerdict` (machine-capability.ts 199-236), not by an invariant.
- Lot double-credit is prevented by `L-<order.id>` identity plus `combineLossApplied` and `hasHaulReceipt` stamps.
- Refusal branches return the original `state`, so cash/inventory cannot partially post.

## Notes

- The unrecovered failure is the catalog-only header binding (GH-09): an unpurchased header can be used and no invariant catches it. See stage 2.
