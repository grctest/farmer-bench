# Stage 4 — Field blocking and work gating

**Result: Partially functional** for the documented gate path (pasture access works; field work is intentionally drainage-only; recovery hint drift F-05).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| `infrastructureBlocksField` | Failed **and** kind in `DRAINAGE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:1216-1226` | source-verified |
| `DRAINAGE_ASSET_KINDS` | ditch, culvert, lane, field_entrance — **not** gate | `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| `failedInfrastructureKinds` | Any failed kind, field match or unscoped | `src/farmbench/engine/infrastructure-assets.ts:1203-1214` | source-verified |
| Documented intent | Field work blocked only for access/drainage; fences/gates refuse **pasture assignment** | `lat.md/land-water.md:39`, `:73` | source-verified (doc) |
| Pasture consumer | `PASTURE_ASSET_FAILED` when any failed kind applies | `src/farmbench/engine/housing.ts:515-522` | source-verified |
| Pasture callers | `field-work.ts:1537`, `leases.ts:1310`, `housing.ts:938` | source-verified |
| Scheduler gates | `scheduler/index.ts:890`, `:894`, `:1157`, `:1627`, `:1707` | source-verified |
| Clearing | Repair sets `failed:false`, condition 100 | `src/farmbench/engine/infrastructure-assets.ts:976-986` | source-verified |

## Trace

A failed gate with a matching or unscoped field is included by `failedInfrastructureKinds`, so pasture assignment is refused with `PASTURE_ASSET_FAILED` (`housing.ts:498-522`) - the documented gate access consequence (`lat.md/land-water.md:73`), live through three callers.

A failed gate does **not** block cropping/field work because `infrastructureBlocksField` restricts to drainage kinds; `lat.md/land-water.md:39` documents exactly that. Recorded as a prompt-premise/design divergence, not a defect.

**Gap (F-05):** the pasture rejection sets `enablingTool: 'repair_infrastructure'` (`housing.ts:520`) - an action name, not the tool `repair_infrastructure_asset`.
