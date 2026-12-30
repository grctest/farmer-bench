# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict:** Fully functional (source-verified; not runtime-probed).

The dealer path touches the machine fleet, cash and work-order capacity. It
never touches field or herd biology. A delivered machine is counted in
`capacityResourcesForState` and may be bound to work orders; an undelivered one
is not. The T2/T3 purchase gate requires `equipment_training` on the operator
record (or a persisted `operatorQualifiedTiers` entry) and names
`manage_workforce` `certify` in the refusal; there is no other hidden labour
gate. The seller-conflict flag is visible in `get_machinery_status`, in every
`get_advice` response, and in the provider declarations before the buy call.
Herd-referenced machines cannot be sold or auctioned through any dealer outlet.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Delivered machine is usable | `buy_machine` returns `delivered`; `get_machinery_status` returns `delivered`, `availableDay`; work-order tools accept `machineId` | `buy_machine` M/A/E; work orders phase-gated | `capacityResourcesForState` filters `machineDelivered`; work-order activation also checks it | Machine persisted; serviceable count changes when it arrives | `MACHINE_DELIVERED` notice; status delivered flag | The asset is counted in NAV from purchase (resaleValueCents) | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/tools/registry-work-order-activation.ts` | source-verified |
| Tier qualification gate | `buy_machine` returns `TIER_NOT_QUALIFIED` with `enablingTool: 'manage_workforce'`, action `certify`, certification `equipment_training` | `machineTierAllowedFor` reads `state.machinery.operatorQualifiedTiers` and employed workers' `certifications` | T2/T3 refused without a trained operator; no other labour gate | No mutation on refusal | Explicit enabling path | No charge | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| No hidden field/herd mutation | `buy_machine` / `get_advice` / `repair_machine` / auction tools | n/a | These handlers do not read or write `state.fields` biology, crops, or `state.livestock` health; herd references are read only to block selling a bound machine | Handled by other domains | n/a | n/a | `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-auction.ts`, `src/farmbench/tools/registry/info-advice.ts` | source-verified |
| Herd binding gates | `sell_machine`, `list_machine_auction`, `relist_machine_auction` | Same tools | `herdsReferencingMachine` → `MACHINE_IN_USE` with `enablingTool: 'manage_dairy'` | None | Specific code and roles | No sale cash | `src/farmbench/engine/machinery.ts#herdsReferencingMachine`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries` | source-verified |
| Conflict visible at point of choice | `get_machinery_status` returns `sellerConflict`; `get_advice` returns `conflictOfInterest`; prompt declarations include `sellerConflict` | `get_machinery_status` phase `*` | Reads `adviceSource('equipment_dealer').sellsRecommendation` | None | `sellerConflict`, `conflictOfInterest`, `sources[].conflictOfInterest` | n/a | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`; `src/farmbench/providers/prompt.ts#buildDayPrompt` | source-verified |
| Work-order capacity reflects fleet | `get_action_capacity` | Phase-gated read | `capacityResourcesForState` uses the delivered, serviceable fleet | Capacity readout changes after delivery | `get_action_capacity` | n/a | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |

## Trace

1. `buy_machine` acquires the machine (applying tier and option gates) and
   persists the availability date. The machine enters `state.machinery.machines`.
2. `capacityResourcesForState` counts only machines that are delivered,
   serviceable, not out of service and not laid up; `machineTierAllowedFor`
   does not consume worker labour.
3. Work-order activation and dispatch refuse to bind undelivered machines; once
   delivered, the same machine can be bound.
4. Herd-bound machines are read-only to the dealer sale/auction paths, and the
   dealer's `sellerConflict` is exposed before any purchase.
5. The dealer does not write to field/crop biology or herd health.

## Defects touching this stage

- None. No hidden labour gate blocks a correct purchase once the operator is
  trained; the tier refusal names the enabling tool and certification.

## Evidence class

`source-verified`. The existing ED-09 conflict-visibility test is a
`committed-artifact`; not executed.

