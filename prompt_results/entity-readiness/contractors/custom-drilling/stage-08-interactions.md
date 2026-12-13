# Stage 8 - Interaction with fields, herds, machines and staff

Verdict: **Partially functional** (DRL-01: hired crew-days do not substitute for an owned drill or operator, and labour is effectively double-counted).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Booking names a real field and phase | `UNKNOWN_FIELD` for a bad id; `hire_contractor` runs only in M/A/E | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:277-280,190-200` |
| Enabling order changes only that field | `createPlantingWorkOrder` resolves the named field and writes that field's stand at completion; zone fan-out stays within the field | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:661-780`; `lat.md/crop-operations.md:79` |
| Rotation memory respected | rotation verdict and short-interval warning are derived from field history | source-verified: `registry-work-order-planting.ts:314-330,1457-1485` |
| Seed inventory respected | seed is drawn from real lots through `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder` | source-verified: `registry-work-order-planting.ts:1553,1585-1630`; `src/farmbench/engine/input-market.ts:1418-1468` |
| Crew-days substitute for an unavailable owned drill | **no**: the booking is never read by the activation path; `bindRunnableCropWorkOrder` enumerates owned machines and workers only | source-verified: `src/farmbench/tools/registry-work-order-zones.ts:269-302` |
| Crew-days substitute for an unavailable operator | **no**: an operator is still required; the owner counts as operator, and no contractor-provided operator exists | source-verified: `registry-work-order-zones.ts:296-302`; `src/farmbench/engine/scheduler/index.ts:1355-1382` |
| No double-counting of labour | **fails**: the farm's own operator is bound to the plant order while the booking also charges crew-days x per-acre rate | source-verified: `registry-work-order-zones.ts:269-302`; `hire-contractor.ts:633-681` |
| Bare power unit can plant | with a tractor and no attachment, `resolveMachineBinding` skips the implement-capability check (`implementCapabilities` is undefined), so the `plant` order activates without a seeder/drill | source-verified: `src/farmbench/tools/registry-work-order-activation.ts:949-975,1464-1508` |
| Distinct from other services | separate service ids, pools, base rates and booking items; `plant`/`drill` share only the `plant` operation enum | source-verified: `src/farmbench/engine/contractor-capacity.ts:20-100`; `hire-contractor.ts:776-786` |
| Night field effect for `drill` | no-op (the bound plant order owns the effect), so no double stand | source-verified: `src/farmbench/engine/coop-system.ts:850-858` |

## Notes

- The "crew substitutes for equipment" leg of the loop is not implemented: the hire charges for crew-days while the work still binds the farm's machine and operator.
- Because the capability check is skipped for a power unit without an attachment, a farm with only a tractor can plant without hiring; hiring then adds cost without adding capability.
