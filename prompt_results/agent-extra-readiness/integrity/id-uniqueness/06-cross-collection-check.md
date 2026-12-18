# Stage 6 — Cross-collection check

## What `assertUniqueIds` actually compares

`src/farmbench/engine/state/invariants.ts#assertUniqueIds` (lines 1357–1444) runs twenty `assertUnique` calls, each over **one list at a time**:

1. `land.parcels[].parcelId` (parcel)
2. `machinery.machines[].machineId` (machine)
3. `finance.termLoans[].id` (term loan)
4. `structures[].id` (structure)
5. `inventory[].id` (inventory lot)
6. `livestock[].id` (herd)
7. `apiary[].colony.id` (apiary colony)
8. `events[].id` (event)
9. `obligations[].id` (obligation)
10. `notices[].id` (notice)
11. `scheduled[].id` (scheduled item)
12. `workOrders[].id` (work order)
13. `fields[].id` (field)
14. `leases.agreements[].leaseId` (lease)
15. active leases' `parcelId` (leased parcel)
16. active leases' `pastureFieldId` (leased field)
17. `labour.workers[].id` (labour worker)
18. `boundMachineIds(workOrders)` (bound machine)
19. `boundAttachmentIds(workOrders)` (bound attachment)
20. `boundOperatorIds(workOrders)` (bound operator)

`#assertUnique` (lines 1508–1512) is a `Set` size comparison. There is **no** comparison of one list against another, and no comparison of any list against records outside it. Ledger posting ids are checked separately in `#assertLedger` (lines 1238–1261), together with the `nextPostingSequence` high-water.

The doc phrase "twelve id collections plus bound machine and operator" understates the code (twenty lists) but correctly describes its shape: per-collection.

## Would a cross-collection collision even be possible?

For the branded kinds, the prefixes are disjoint (`F M I W H L B P C WO POL DOC`), so a `createId`-minted id cannot collide across kinds. In the real state:

- opening machines and parcels are catalog names, not `M-`/`P-` ids;
- apiary colonies are the only `B-###` producer (grep finds no other `` `B- `` literal in `src/farmbench`), and the branded `bin` kind is never minted;
- `WO-` is shared by work orders (`WO-001`) and contractor scheduled rows (`WO-CONTRACTOR-<id>`, `engine/coop-system.ts` line 873) / automation work orders (`WO-AUTO-…`), but the formats cannot be equal;
- inventory lots use many prefixes (`L-`, `LIV-`, `PROC-`, `HNY-`, `TMR-`, `PART-`, `NB-`, `VAL-`, `FL-`, `L-FORAGE-`), none of which equals a herd/colony/machine id format.

So an exact cross-list string collision is structurally unlikely today. But that is a property of the naming conventions, not something the hub checks. The hub would not notice if a future minter produced `H-001` for a lot.

## The real cross-collection gap: reference aliasing

An id minted in one collection is embedded in records of other collections:

- `finance.termLoans[].id` embeds scheduled ids: `CREDIT-<product>-<item.id>` (`engine/finance.ts` line 992) and `equipment-loan-<machineId>-<n>` (`tools/registry/machinery.ts` line 246).
- `programsState.funds` keys embed scheduled and machine ids: `credit_<scheduledId>_rateBps`/`_pledge` (`engine/credit.ts` lines 846–853) and `tax_basis:<machineId>` (`engine/tax.ts` lines 44–49).
- `notices[].id` embeds scheduled, herd, machine, spill and field ids.
- `harvestSummaries[].fieldId` embeds field ids.
- `water.irrigationEvents[].fieldId` embeds field ids.
- work orders embed machines (`machineId`, `powerUnitId`, `lastMachineId`, `configuredAttachmentId`).
- `scheduled` embeds herd ids (`PART-…`) and machine/herd ids in `productId` for some kinds.

`assertUniqueIds` never joins these. A re-minted id is therefore invisible to it as long as the two records live in different lists, and a dangling reference is invisible as long as the hub does not check that field for liveness.

## Machine and operator ids

- `boundMachineIds`, `boundAttachmentIds` and `boundOperatorIds` are checked for duplicates within their own projections (`scheduler/work-orders.ts` lines 1797–1822).
- `assertWorkOrders` checks liveness of `order.machineId` and `order.operatorId` only (`invariants.ts` lines 928–953). `powerUnitId`, `lastMachineId`, `configuredAttachmentId` and `effectData.requiredAttachmentId` are not checked against the fleet at all.
- The operator namespace includes the owner `W-owner`; `hire_worker` reserves it (`labor.ts` lines 324–329) and the hub checks hired workers separately, so a collision between the owner and a worker is prevented by the tool, not by a cross-namespace assertion.

## Cross-collection verdict

Within-list duplicates are caught comprehensively. Cross-list identity is not checked, and cross-list *references* are the mechanism by which a recycled id becomes harmful. The hub cannot answer "was this id used before for a different entity?"
