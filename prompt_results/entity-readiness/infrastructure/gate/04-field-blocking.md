# Stage 4: Field blocking and work gating

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

Persona: seed `gate-audit-140`, ruleset `standard`, opening `standard`, horizon 365 days.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `infrastructureBlocksField`, `failedInfrastructureKinds`, `infrastructureFieldGate` are exported and consumed live |
| Reachable | PASS | pasture assignment tools and work-order scheduler call the gates |
| Executed | PASS | shared validator returns a specific code; scheduler pauses and names failed ids/kinds for drainage kinds |
| Effective | PARTIAL | a failed gate blocks pasture assignment, but not general crop field work by design; the pasture rejection omits ids/kinds |
| Observable and recoverable | PARTIAL | enabling tool present; failed gate not named in the rejection payload |
| Settled and durable | PASS | repair clears `failed` and the block clears on the next read |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Field-work block.** `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` (line 1247) is true only for failed assets whose kind is in `DRAINAGE_ASSET_KINDS = [ditch, culvert, lane, field_entrance]` and whose `fieldId` matches or is undefined. `src/farmbench/engine/infrastructure-service.ts#infrastructureFieldGate` mirrors that scope and returns `code: FIELD_BLOCKED_BY_<KIND>`, `failedAssetIds`, `failedKinds`, `scope: 'field'|'unscoped'`, `enablingTool: 'repair_infrastructure_asset'`.
- **Scheduler consumers.** `src/farmbench/engine/scheduler/index.ts` lines 968–982, 1250, 1812 and 1890 use both helpers; a blocked field pauses the work order with reason `field blocked by <kinds> asset(s) <ids> (<scope>)`. This is the resolved "names ids/kinds with repair_infrastructure_asset" item from the prior audit.
- **Gate-specific block.** A failed `gate` is not a drainage kind, so it does not pause crop work orders. Its live work gate is `src/farmbench/engine/housing.ts#validatePastureAssignment` (line 589): `failedInfrastructureKinds(state, fieldId)` returns failed kinds whose `fieldId === fieldId || fieldId === undefined` — so a gate with a matching field id **or no field scope** blocks every pasture-assignment entry point (`src/farmbench/tools/registry/housing.ts#invokeAssignPasture`, `src/farmbench/tools/registry/field-work.ts#manage_pasture`, `src/farmbench/tools/registry/leases.ts#lease_pasture`) with `code: 'PASTURE_ASSET_FAILED'` and `enablingTool: 'repair_infrastructure_asset'`. `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` uses the same helper but only for `well`/`pump`, so it is out of gate scope.
- **Codes.** `PASTURE_ASSET_FAILED` is a registered domain code (`src/farmbench/tools/tool-codes.ts` line 526); `FIELD_BLOCKED_BY_<KIND>` is produced by `infrastructureFieldGate`.
- **Persistence / invariants.** The block is derived from the persisted `failed` stamp; `repairInfrastructureAsset` sets `failed: false` and `applyInfrastructureServiceDerates` refreshes the field seams, so the block clears on the next read — source-verified.
- **Observation.** `get_infrastructure_status` attaches `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` from `infrastructureFieldGate` for assets with a `fieldId` (the gate is included in the call but drainage-only gate returns `{ blocked: false }`). The Night notice names the failed gate id.

## Entity-specific checks

- Failed gate with matching `fieldId` or no field scope blocks pasture assignment — source-verified (`failedInfrastructureKinds` filter).
- Work-order scheduler block for a failed gate is intentionally absent: it is a drainage-kind block per `lat.md/land-water.md#Drainage`; not reported as a defect.
- Rejection specificity is partial: `PASTURE_ASSET_FAILED` names no `gate` id or kind (finding GT-04), whereas `infrastructureFieldGate` does name ids/kinds for drainage assets.
- No fixed-seed run was executed, so runtime reachability of the pasture rejection on seed `gate-audit-140` is not claimed.

## Findings

- GT-04 (Low) — pasture-asset rejection does not name the failed gate. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
