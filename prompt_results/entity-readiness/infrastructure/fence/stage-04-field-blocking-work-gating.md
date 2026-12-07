# Stage 4 — Field blocking and work gating

**Result: Partially functional** for the documented fence path (pasture access works; field work is intentionally drainage-only; the rejection names an action, not a tool, F-05).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| `infrastructureBlocksField` | Failed **and** kind in `DRAINAGE_ASSET_KINDS` and (field match or unscoped) | `src/farmbench/engine/infrastructure-assets.ts:1216-1226` | source-verified |
| `DRAINAGE_ASSET_KINDS` | `ditch, culvert, lane, field_entrance` — **not** fence/gate | `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| `failedInfrastructureKinds` | Any failed kind, field match or unscoped | `src/farmbench/engine/infrastructure-assets.ts:1203-1214` | source-verified |
| Documented intent | Field work blocked only for access/drainage assets; fences/gates refuse **pasture assignment** | `lat.md/land-water.md:39`, `:73` | source-verified (doc) |
| Pasture consumer | `validatePastureAssignment` returns `PASTURE_ASSET_FAILED` when `failedInfrastructureKinds` is non-empty | `src/farmbench/engine/housing.ts:515-522` | source-verified |
| Pasture callers | `assign_pasture` (`field-work.ts:1537`), grazing lease (`leases.ts:1310`), housing (`housing.ts:938`) | source-verified |
| Scheduler field-work gates | Use `infrastructureBlocksField`/`infrastructureFieldGate` | `src/farmbench/engine/scheduler/index.ts:890`, `:894`, `:1157`, `:1627`, `:1707` | source-verified |
| Rejection clearing | Repair sets `failed:false` and condition 100, so both gates clear | `src/farmbench/engine/infrastructure-assets.ts:976-986` | source-verified |

## Trace

A failed fence with a matching `fieldId` (or no field scope) is included by `failedInfrastructureKinds`, so `validatePastureAssignment` (`housing.ts:498`) refuses pasture assignment with `PASTURE_ASSET_FAILED`. That is the documented fence/gate access consequence (`lat.md/land-water.md:73`) and is live through three callers.

`infrastructureBlocksField` deliberately restricts to drainage kinds, so a failed fence does **not** block cropping/field work. This is consistent with `lat.md/land-water.md:39` ("blocks field work only for failed access/drainage assets of those kinds"), so it is recorded as a prompt-premise/design divergence rather than a defect.

**Gap (F-05):** the pasture rejection sets `enablingTool: 'repair_infrastructure'` (`housing.ts:520`), which is the tool **action**, not the tool name `repair_infrastructure_asset`. An agent following it would look for a non-existent tool.
