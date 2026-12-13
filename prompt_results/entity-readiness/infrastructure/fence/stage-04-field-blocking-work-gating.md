# Stage 4: Field blocking and work gating

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Predicate | `infrastructureBlocksField` only counts `DRAINAGE_ASSET_KINDS = [ditch, culvert, lane, field_entrance]` - `fence` is **not** included | `src/farmbench/engine/infrastructure-assets.ts:1249-1261`; `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| Scheduler | therefore a failed fence does not pause/skip field work | `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Pasture assignment | `validatePastureAssignment` refuses any failed kind, including fence, with `PASTURE_ASSET_FAILED` + `repair_infrastructure_asset` | `src/farmbench/engine/housing.ts:588-603` | source-verified |
| Theft exposure | failed fences raise the exposure factor (see stage 6) | `src/farmbench/engine/farm-security.ts:76-95` | source-verified |

**INF-04 (Low):** the generic prompt wording says a failed fence blocks field
work; source deliberately treats fences as non-drainage assets so they gate
grazing and theft instead. This is coherent design, but the two surfaces should
agree on the published rule (either include fence in access blocking or state
the pasture/theft consequence explicitly).

**INF-03 (Low):** the pasture validator is overbroad - any failed kind (a grain
bin, a well) also blocks pasture.

Stage verdict: **fully functional** with INF-03/INF-04.
