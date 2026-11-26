# Stage 9 — Interaction with crops, livestock and storage

**Verdict: Partially functional.** The barn's only real output to livestock is a generic `shelterKind`/housing assignment that is not drawn from the barn structure, and the shed's only output is a `laidUp` flag that does not gate harvest/haul availability. A sold barn leaves herds assigned to a nonexistent structure, and stored machinery is neither removed nor blocked at sale.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `move_herd`, `sell_structure`, `lay_up_machine` registered once. |
| Reachable | Pass | Herd/machine ids validated at handler. |
| Executed | Pass | Handlers mutate real state. |
| Effective | Fail | Barn capacity loss does not change herd housing; shed lay-up does not change machine field availability. |
| Observable + recoverable | Partial | Overstock/lay-up codes specific; sale gives PRECONDITION_FAILED only for inventory/work orders. |
| Settled + durable | Pass | State persists; sale removes the structure record. |
| Repeatable + economical | Partial | No cross-season shed/herd linkage to repeat. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Failed barn's 20-head loss changes herd housing/production | source-verified | `tools/registry/housing.ts:265-271`; `engine/livestock-tick.ts:191`; `engine/livestock-ration.ts:845-850` | **Fail** — 20-head penalty uses infrastructure 'barn', not `state.structures`; shelterKind is independent of structure condition |
| Livestock cannot be left unhoused without consequence | source-verified | `engine/housing.ts#checkHousingCapacity`; `engine/housing-grazing.ts#overstockingConditionPenalty` | Partial — overstock penalty exists in housing/grazing math but barn sq_ft is not the capacity source |
| Machine stored in shed can be drawn out to harvest/haul | source-verified | `engine/scheduler/capacity.ts:87-102`; whole-tree `laidUp` search | **Fail** — no draw-out tool; laid-up machine remains schedulable (BMS-05) |
| Same structure cannot be sold and used for housing | source-verified | `tools/registry/structures.ts#structureInUse:22-42` | **Fail** — checks inventory lots and work orders only, not `herd.housingId` or laid-up machines (BMS-08) |
| Stored machinery not counted twice in inventory | source-verified | `engine/state/invariants.ts#assertStorageAssignments:371-435`; `sell_structure:164-166` | Partial — inventory lots are capacity-checked; machine lay-up is not an inventory lot, so sale cannot double-count or evict it |
| Sale removes stored equipment | source-verified | `tools/registry/structures.ts:164-166` | **Fail** — filters only `state.structures`; `laidUp`/`floodSafe` machine flags and herd housing references remain (BMS-08) |

## Full trace

- **Public tool/action + exact schema.** `move_herd` (`tools/registry/housing.ts`, generated schema `herdId`, `housingId`, `paddockId`, `heated`); `sell_structure` (`tools/registry/structures.ts:63`, schema `action`, `structureId`; handler also reads `structure_id`, `transportCents`); `lay_up_machine` (`tools/registry/machinery-logistics.ts:708`); crop harvest/haul tools from `tools/registry/field-work.ts` and `tools/registry/logistics.ts`.
- **Registration/availability predicate.** `housingToolEntries` `tools/registry.ts:144`; `structuresToolEntries` `:123`; `layUpToolEntry` `tools/registry/machinery.ts:1507`; no structure occupancy predicates.
- **Handler.** `invokeMoveHerd` (`tools/registry/housing.ts:223-320`); `sell_structure` (`tools/registry/structures.ts:69-192`, occupancy check `:90-101`); `lay_up_machine` (`:721-800`).
- **Engine mutation.** `move_herd` sets `herd.housingId`, `housing`, `shelterKind` (`housing.ts:299-310`); `sell_structure` filters the structure and posts ledger (`structures.ts:155-175`); `applyMachineLayUp`/`applyMachineColdExposure` stamp/skip machines.
- **Scheduler/Night caller.** Night herd tick `engine/livestock-tick.ts:191` consumes `shelterKind==='barn'` for thermal relief, independent of structure condition; scheduler binds machines without consulting `laidUp`.
- **Persisted state + invariants.** `herd.housingId`/`shelterKind` (`engine/state/herd-state.ts:227-228`), `MachineState.laidUp`, `state.structures`. `assertStateInvariants` does not require a housed herd's `housingId` to name a live structure (BMS-08).
- **Observation/alert.** `get_herd_status` publishes care/neglect reasons (`engine/livestock.md` design; `tools/livestock/registry-livestock.ts`); `projectInfrastructureView` reports structure condition, not occupancy; `sell_structure` returns `PRECONDITION_FAILED` with `enablingTool:'manage_storage'` for inventory/work-order cases only.
- **Ledger/NAV settlement.** Sale debits cash/credits structures + gain/loss (`tools/registry/structures.ts:117-175`); NAV `structureNavBasisCents` (`engine/scoring.ts:465-468`); no ledger effect from housing/lay-up beyond lay-up cost.
- **Exact source symbols.** `tools/registry/structures.ts#structureInUse:22`, `#structuresToolEntries:59`, `tools/registry/housing.ts#invokeMoveHerd:223`, `engine/livestock-tick.ts:191`, `engine/scheduler/capacity.ts#capacityResourcesForState:80`.
- **Evidence class.** source-verified; no runtime probe.

## Findings

- **BMS-01 (Critical)** — barn capacity/consequence not connected to herd housing.
- **BMS-03 (High)** — shed lay-up not connected to machine availability.
- **BMS-08 (Medium)** — sale ignores housed livestock/laid-up machines and leaves dangling references.
