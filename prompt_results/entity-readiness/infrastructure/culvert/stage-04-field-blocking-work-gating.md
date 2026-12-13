# Stage 4: Field blocking and work gating

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Predicate | `infrastructureBlocksField` for failed drainage kinds with matching or no field scope | `src/farmbench/engine/infrastructure-assets.ts:1249-1261`; `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| Explanation | `infrastructureFieldGate` names failed ids/kinds/scope and `repair_infrastructure_asset` | `infrastructure-service.ts:319-355` | source-verified |
| Active orders | paused with the gate reason | `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Queued/dispatch | blocked fields skipped | `scheduler/index.ts:1237`, `:1726-1732`, `:1805` | source-verified |
| Irrigation orders | failed access kinds block booking | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| Pasture | any failed kind refuses assignment | `src/farmbench/engine/housing.ts:588-603` | source-verified |

Blocking is specific and clears on repair (service factors recompute on every
inventory mutation). **INF-03 (Low):** the pasture validator is overbroad
(any kind). Stage verdict: **fully functional** with INF-03.
