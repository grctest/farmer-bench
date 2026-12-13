# Stage 4: Field blocking and work gating

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Predicate | `infrastructureBlocksField`: failed asset of a drainage kind (`ditch`, `culvert`, `lane`, `field_entrance`) with matching or no field scope | `src/farmbench/engine/infrastructure-assets.ts:1249-1261`; kinds `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| Kind list | `failedInfrastructureKinds` returns every failed kind on the field | `infrastructure-assets.ts:1236-1247` | source-verified |
| Gate explanation | `infrastructureFieldGate` returns code, failed ids, kinds, scope and `repair_infrastructure_asset` | `infrastructure-service.ts:319-355` | source-verified |
| Scheduler active pass | pauses orders with reason "field blocked by ... asset(s) ..." | `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Scheduler queued/dispatch | skips blocked fields | `scheduler/index.ts:1237`, `:1726-1732`, `:1805` | source-verified |
| Irrigation order gate | failed wells/pumps refuse irrigation; failed access kinds block the order | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| Housing/pasture | `validatePastureAssignment` refuses any failed kind with `PASTURE_ASSET_FAILED` + repair tool | `src/farmbench/engine/housing.ts:588-603` | source-verified |

The rejection is specific, names the asset ids and kinds, and clears when the
asset is repaired (the service derate is recomputed on every inventory
mutation, `infrastructure-service.ts:265-290`).

**INF-03 (Low):** the pasture validator uses `failedInfrastructureKinds`
without filtering to access kinds, so a failed grain bin or well on the field
also blocks pasture assignment. Fail-safe, but overbroad; either filter to
`drainage`/fence/gate kinds or document the conservative rule.

Stage verdict: **fully functional** with INF-03.
