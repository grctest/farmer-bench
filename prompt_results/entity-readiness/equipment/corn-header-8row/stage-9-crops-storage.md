# Stage 9 — Interaction with crops, livestock and storage

This stage asks whether harvested grain carries crop identity, moisture, grade and the loss this header caused, whether bin capacity/moisture gate delivery, and whether the soybean mismatch is a real 18% loss rather than an ignorable notice. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field`, `manage_storage`, `bin_entry`, `sell_spot` are single registrations. |
| Reachable | Pass | Phase/domain predicates allow harvest then storage/sale. |
| Executed | Pass | Completion creates a graded lot `L-<order.id>`; storage tools enforce capacity/safety. |
| Effective | Partial | Settings loss debits bushels; 18% mismatch branch exists but has no public writer; bin gate not applied at harvest. |
| Observable + recoverable | Pass | Lot report carries loss fields; moisture/grade visible; deny codes specific. |
| Settled + durable | Pass | Lot value and receivables persist across ticks; sale settles graded value. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; mismatch economics not realized. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Grain identity/moisture/grade | `harvest_field` → `sell_spot` | field-work + markets entries | `harvestToInventory` | lot `productId`, `moisturePct`, `testWeight`, `grade` | market-system Night | `inventory` lots | lot/vision views | lot value → NAV | `harvest.ts#harvestToInventory:418-469`; `crop-completion.ts:1152-1238` | source-verified |
| Settings loss on lot | same | same | `combineLossFromSettings` | integer bushels lost | `applyCombineLoss` tick pass | `combineLossApplied`, `rotorLossPct` | `COMBINE_SETTINGS_LOSS` | value haircut | `crop-completion.ts:995-999`; `machinery-system.ts:736-819` | source-verified |
| Bin/moisture gate | `manage_storage`, `bin_entry` | storage + operations entries | `storageCapacityAvailable`, `binEntryAllowed` | gates explicit storage actions | market-system `advanceWetHoldingClocks` | `storageStructureId`, `wetHoldingHours` | `SAFETY` / storage alerts | — | `storage-logistics.ts:229-234,263-313`; `drying.ts#binEntryAllowed:740`; `registry/storage.ts:711-717,1128-1156` | source-verified |
| 18% soybean mismatch | mismatch would need `effectData.headerMismatch=true` | no tool writes it | `headerMismatchOutcome` applied in `harvestToInventory:430-437` | no public path sets flag | gates reject mismatch | `effectHeaderMismatch` read only | `mismatchLossPct` in rejection data | no realized loss | `harvest.ts:263-294,430-437`; `crop-completion.ts:1161`; `registry-work-order-harvest.ts:123-159`; `scheduler/machine-capability.ts:169-200` | source-verified |
| Lot relabelling | `sell_spot` lot id | markets entry | `sellSpotLot` prices by lot id | no relabel path | — | lot `productId` immutable by sale | — | settled value | `events-markets.md#Markets`; `engine/markets.ts#sellSpotLot` | source-verified |

## Full trace

1. **Public tool / schema.** `harvest_field` (headerId/settings), `manage_storage` (store/dry), `bin_entry` (confined-space gate), `sell_spot` (lot id, `scheduleHaul`).
2. **Registration / availability.** One entry each; storage/markets domains; `bin_entry` owner-capability `confined_space` (`dispatcher.ts:161`).
3. **Dispatcher.** Standard validation; dry-run previews on cloned state for machinery/labor/markets/finance (`tool-domains.md#Dry run`).
4. **Handler.** `createHarvestWorkOrder` rejects out-of-scope header at creation (`:123-139`); `maybeActivateCropWorkOrder` converts activation rejection to `QUEUED` (`registry-work-orders.ts:1517-1529`).
5. **Engine mutation.** `harvestToInventory` mints one lot; `headerMismatch:true` would apply 18% loss and 5% dockage, but no work-order builder sets that flag (`harvest.ts:430-437`, `crop-completion.ts:1161`); storage tools gate capacity/moisture explicitly; harvest appends the lot unconditionally (`crop-completion.ts:1348`).
6. **Scheduler / Night.** `market-system.ts:233` advances wet-holding clocks; `applyCombineLoss` tick pass settles loss once.
7. **Persisted state + invariants.** Lot id/quantity safe integers; `assertStateInvariants` checks quantities; no invariant ties a lot to a bin capacity.
8. **Observation / alert.** Lot report and storage views expose moisture, grade, wet-holding hours; gate denials are specific.
9. **Ledger / NAV.** Sale settles by graded lot value; deferred receivables haircut in scoring.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-05 (18% mismatch loss unreachable), F-13 (harvest lot bypasses bin/moisture gate). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
