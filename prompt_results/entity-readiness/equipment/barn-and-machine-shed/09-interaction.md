# Stage 9 — Interaction with crops, livestock and storage

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Failed barn's 20-head loss changes the herd's ability to be housed | `housing.ts` 468–499 (`HOUSING_FULL` with reduced `capacityHead`) | source-verified | pass (move-time) |
| Livestock cannot be left unhoused without consequence | No nightly eviction or production derate found; `HERD_HOUSING_CAPS` only bounds buy-side and welfare density denominator | source-verified | fail → BS-BARN-CAPACITY-MOVE-ONLY |
| A machine stored in the shed can be drawn out to harvest/haul | `draw_machine_from_layup` (`machinery-logistics.ts` 1887–1930) clears stamps; `machineCapabilityVerdict` gates work | source-verified | pass |
| Same structure cannot be sold and used for housing/storage/lay-up | `structures.ts#structureInUse` (51–173) → `PRECONDITION_FAILED` with enabling tools | source-verified | pass |
| Stored machinery cannot be counted twice in inventory | Lay-up is a stamp on one machine record, not a separate inventory lot; `assertStructureReferences` and `assertWorkOrders` guard bindings | source-verified | pass |
| Failed structure's consequence reaches stored contents | `failedStorageSpoilageFactor` (`infrastructure-assets.ts` 1203–1231) applies to linked grain bin/silo/flower cooler, not to a barn/shed machine | source-verified | pass (scope) |

## Complete end-to-end trace

- **Public tool / action and schema.** `move_herd` (`housingToolEntries`), `draw_machine_from_layup`, `sell_structure`, `lay_up_machine`, `get_structure_status`, `get_herd_status`; no tool lets a caller assert a herd is housed without the capacity gate.
- **Registration and availability predicate.** Registered via `housingToolEntries`, `machineryToolEntries`, `structuresToolEntries`, `observeToolEntries`; all admitted in `M/A/E` or `*`.
- **Handler.** `move_herd` refuses an overstock move with `HOUSING_FULL` and reports `failedBarns`, `capacityHead` and `nominalCapacityHead`; `sell_structure` refuses a structure housing a herd, sheltering a laid-up machine, holding inventory or bound to an active work order; `failedStorageSpoilageFactor(state, structureId)` scopes spoilage to the bin a lot actually occupies.
- **Engine mutation.** Failure consequences are recorded as capacity derate at move time, spoilage multiplier for linked grain assets, and machine shed cover loss in weather/cold math. No automatic herd eviction or nightly production multiplier keyed to a failed barn exists.
- **Scheduler / Night caller.** `advanceHerdForTick` runs daily production/mortality independent of barn failure; `market-system.ts` 631 uses `failedStorageSpoilageFactor` for stored grain lots.
- **Persisted state and invariants.** `herd.housingId`, `machine.layUpStructureId`, `lot.storageStructureId` persist; `assertHousingInvariants` (`housing.ts` 727–796) checks nominal capacity; `assertStorageAssignments` checks lot capacity; `assertStructureReferences` checks shed identity.
- **Observation / alert.** `get_herd_status` publishes capacity from the bound housing (`livestock.md`/`observe-views.ts` herd detail); `get_structure_status` publishes shed condition; rejection codes name enabling tools (`move_herd`, `draw_machine_from_layup`, `manage_storage`).
- **Ledger / NAV settlement.** Sale settles cash/structures/other_income once; spoilage is a quantity/value write-down priced at storage settlement; no double counting of a laid-up machine because it stays the same machine record.
- **Evidence class.** **source-verified**.

## Notes

The "same structure cannot be sold and used" gate is strict: a barn with a housed herd or a shed with a laid-up machine is refused sale until the dependent is moved/drawn. This is safer than the prompt's "disposal removes the structure and any stored equipment" expectation; the agent must evacuate first via the published enabling tool (see BS-STRUCTURE-DISPOSAL-IN-USE). The main interaction gap is that a failed barn does not actively change an already-housed herd's daily production or evict head — the 20-head loss only gates new moves.
