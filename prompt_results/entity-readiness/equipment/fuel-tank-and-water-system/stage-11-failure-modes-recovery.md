# Stage 11 - Failure modes and recovery

Verdict: **Partially functional** (source-verified). Finding FS-01.

## Claim under test

Below-reserve running, an overpriced elevator fill, an unclaimed next-morning delivery, frozen stock water, a flooded pump, a double delivery claim and a double sale each need a specific non-destructive code and a recovery path (reduce work, order in bulk, wait for morning, heat or rotate water, repair, re-list). Invariants conserve litres, prevent cash twice, and prevent a disposed utility from still supplying fuel/water; a rejected operation leaves levels, cash and inventory unchanged.

## Matrix

| Failure | Rejection / consequence | Recovery | Evidence |
|---|---|---|---|
| Below reserve | machine refused at <=5 L; order pauses dry | refuel, reduce work | machine-capability.ts 290-320; machinery-system.ts 470-540 |
| Elevator premium | pump source charges +20c/L (not a refusal) | buy yard delivery in bulk | machinery-logistics.ts 950-960 |
| Delivery unclaimed | scheduled item persists with due day; delivered at Morning | wait, or it stays in `scheduled` | machinery-system.ts 1142-1210 |
| Frozen stock water | frozen fraction notice; ice-breaking cost if cash; production factor | heated trough, rotate, break ice | water-operations.ts 549-600; grazing.ts 470-496 |
| Flooded pump | pump service factor 0 -> no supply | protect_flood_assets, repair_infrastructure_asset | water-operations.ts 290-310 |
| Double delivery claim | lot id uniqueness + scheduled removal + prepaid once | none needed | machinery-system.ts 1180-1205 |
| Double sale | structure removed; second sale unknown id | none needed | structures.ts 165-167 |

## Invariants

- `assertStateInvariants` (`state/invariants.ts` 121) includes `assertStorageAssignments` 748-835: a lot's storage id must exist, unit-match and fit capacity. This is what turns FS-01's post-disposal delivery into a harness-level failure.
- Litres are conserved by inventory lots plus scheduled prepaid quantities; no second litre ledger exists.
- Rejected operations return the unchanged state.

## Notes

- FS-01 is the one reachable corruption path: the `refuel` capacity gate does not know whether the tank still exists.
