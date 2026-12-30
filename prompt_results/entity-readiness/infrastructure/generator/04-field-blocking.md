# 4. Field blocking and work gating

## Scope

Verify `infrastructureBlocksField`, `failedInfrastructureKinds` / `failedInfrastructureCount`, and
their live consumers (`housing.ts`, `field-work-irrigation-gates.ts`, `scheduler/index.ts`) block
work for a failed generator scoped to a field or farm-wide, with a specific, repairable rejection.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| `infrastructureBlocksField` gates generator | `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` filters `DRAINAGE_ASSET_KINDS` only (`ditch`, `culvert`, `lane`, `field_entrance`) | **not implemented (by design)** | source-verified |
| `infrastructureFieldGate` names failed access assets | `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` same drainage-kind filter | by design | source-verified |
| Scheduler pauses/resumes work on a failed generator | `src/farmbench/engine/scheduler/index.ts` calls `infrastructureBlocksField` only | **does not block** | source-verified |
| `failedInfrastructureKinds` includes generator | `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`: all failed assets where `fieldId === fieldId` or `fieldId === undefined` | pass | source-verified |
| Pasture assignment rejects a failed generator | `src/farmbench/engine/housing.ts#validatePastureAssignment` uses unfiltered `failedInfrastructureKinds` → `PASTURE_ASSET_FAILED` + `repair_infrastructure_asset` | pass (over-broad) | source-verified |
| Irrigation order gate rejects a failed generator | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` filters `well`/`pump` only | by design | source-verified |
| Generator failure gates its own service | `powerAvailable` / `generatorUsable` / `derivePowerAvailabilityFactor` return false/0 when `generatorInfrastructureFactor <= 0` | pass | source-verified |
| Rejection clears on repair | `repairInfrastructureAsset` sets `failed:false, conditionPct:100`; `failedInfrastructureKinds` then excludes the asset | pass | source-verified |

## End-to-end trace

- **Public tool/action:** there is no generator-specific field-block tool. The generator's exposed
  path is `repair_infrastructure_asset`, `get_infrastructure_status`, `get_power_status`,
  `report_grid_outage`, `refuel_generator`.
- **Availability predicate:** the affected field gate runs through
  `scheduler` order pause/resume (`infrastructureBlocksField`) and through the public pasture
  assignment path (`create_housing` / pasture move / lease pasture → `validatePastureAssignment`).
- **Handler / engine mutation:** `failedInfrastructureKinds(state, fieldId)` returns all failed
  kinds matching the field or unscoped. `validatePastureAssignment` rejects with
  `PASTURE_ASSET_FAILED` and `enablingTool:'repair_infrastructure_asset'`.
- **Scheduler/Night caller:** `createSchedulerSystem` uses `infrastructureBlocksField` in
  `runScheduler` (paused order gate, dispatch loop, auto-resume paths). Since generator is not in
  `DRAINAGE_ASSET_KINDS`, a failed generator leaves field work dispatchable.
- **Persisted state and invariants:** `failed` on the asset remains the only input; no separate
  field-block flag. `assertInfrastructureState` validates the asset inventory.
- **Observation / alert:** `get_infrastructure_status` returns `blockingCode`,
  `failedAssetIds`, `failedKinds`, `scope`, `enablingTool` only when the field is blocked by a
  drainage asset. `projectAssetWatch` marks generator `serviceState:'blocked'` with
  `enablingTool:'repair_infrastructure_asset'` but no field id.
- **Ledger / NAV settlement:** blocking posts no cash and no NAV change; the failed generator's
  own NAV write-down is priced in `infrastructureAssetNavValueCents`.
- **Repeatability:** after `repair_infrastructure_asset` (or a construct work order that lifts
  condition above 20 and clears `failed`) the pasture gate returns `OK`.

## Assessment against the prompt expectation

The prompt asked whether a failed generator blocks field work via `infrastructureBlocksField`.
Current source deliberately does **not** do that: `lat.md/land-water.md` states that
`infrastructureBlocksField` blocks field work only for failed access/drainage assets, while
"barns, storage, pumps and generators gate their own services." The actual generator service gate
is the power seam, and it is live.

The only field-level rejection that does fire for a failed generator is
`validatePastureAssignment`, which is **over-broad**: its comment says "failed infrastructure ...
blocks assignment", and `failedInfrastructureKinds` is not filtered to fences/gates. A farm-wide
(fieldId undefined) failed generator blocks pasture assignment on every field with
`PASTURE_ASSET_FAILED`, even though pasture access has no relation to backup power. This is
specific and clears on repair, but it is a category error. Recorded as F-GEN-12.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass for the power gate; no generator field-block tool |
| Reachable | pass — power gate is reached through the standard outage/automation path |
| Executed | pass for the power gate; pasture gate over-fires |
| Effective | pass for power; **partial** for field blocking (prompt expectation not implemented) |
| Observable/recoverable | pass — `repair_infrastructure_asset` named by both status and watch |
| Settled/durable | pass |
| Repeatable/economical | pass (no generator-specific cash settlement here) |

## Status

**Partially functional.** The generator correctly gates its own service (power), not field work;
the prompt's field-block expectation is not met by design, and the unfiltered pasture gate over-blocks.

**Evidence class:** `source-verified`. **Runtime probe:** none.
