# 09 — Interaction with fields, herds, machines and staff

## Scope

The contract touches only apiary and field state; colonies move onto the target field; the pollination-sensitive crop yield responds; no work order/machine/staff capacity is bound; bloom-spray hazards are checked; apiary quality gates do not conflict with the rental.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| State touched by accept | `manageApiaryContracts`: `apiaryContracts`, `apiarySeams`, and (non-internal) `ledger`/`finance` only | source-verified |
| No work order created | no `workOrders` write in `registry-apiary-contracts.ts`; acceptance does not call scheduler | source-verified |
| No machine/staff binding | none; `manage_bees` is not in `LIVESTOCK_ONLY_TOOLS` and does not consume `crewHours` | source-verified |
| Field yield response | `agronomy.ts` ~1427 (`canonicalPollinationFactor`), `crop-completion-harvest.ts` ~237 | source-verified |
| Spraying blooming field beside rented hives | `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (persisted spray orders), `bees.ts` `beekeeperFallout`, `crop-quality.ts#beeHazardYieldFactor` | source-verified |
| Bloom-spray breach docking | `createApiarySystem` settlement `beekeeperFallout({hivesAdjacent:true, bloomSpray, coordinated})` → `feeFactor` dock and `beekeeperHit` | source-verified |
| Quality gates not blocking rental | `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan` returns `STAND_PLAN_REQUIRED` only for reserved colonies when a caller-supplied move is unbriefed | source-verified |
| Quality-gate readout | `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` / `get_apiary_quality` | source-verified |
| Rented colonies still live in apiary | `createApiarySystem` continues `updateColony` on all colonies; harvest is the only outlet that excludes rented ones | source-verified |
| Hidden state blocking accept | none beyond `fieldId` must exist in `state.fields`, stand must not be `failed`, and living unreserved colonies must be available | source-verified |

## Trace

The contract mutates `state.apiaryContracts` and `state.apiarySeams` (plus ledger only in the unreachable non-internal branch). Agronomy reads the seams to credit the contracted field. A spray order on a flowering contracted field is detected from persisted work orders in `contractBloomSpray`; `beekeeperFallout` docks the settlement factor and hits the beekeeper standing; harvest applies `beeHazardYieldFactor` (0.88). No scheduler, machine or worker capacity is bound by acceptance or cancellation.

## Verdict

**Functional.** The contract is cleanly scoped to apiary + field state and interacts correctly with yield and bloom-spray hazard.

## Findings

At this stage no additional finding beyond F-07 (contracted-field hive credit) and F-01 (internal-only pricing).
