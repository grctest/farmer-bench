# Stage 2 — Acquisition

**Status: WORKS.** Buying a machine genuinely raises capacity bound to that unit.
*Evidence: runtime-probed + source-verified.*

Seed-1 probe: `buy_machine {equipmentId:<cheapest>, used:true}` returned `ok:true` and
increased `state.machinery.machines`; `capacityResourcesForState` counts all serviceable
units via `serviceable.length` (`capacity.ts:211-219,231-232`). Tool registered at
`tools/registry/machinery.ts:876`. *runtime-probed + source-verified.*

`lat.md/machinery-labor.md#Acquisition and auctions` states buying promises slots and
`lay_up_machine` signals seasonal removal. (committed-artifact) Slots stay bound to the
machine because capacity is derived from `state.machinery.machines`, never a caller count.
