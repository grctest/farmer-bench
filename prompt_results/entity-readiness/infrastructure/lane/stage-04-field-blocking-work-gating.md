# Stage 4: Field blocking and work gating

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

| Concern | Symbol | file:line | Evidence |
|---|---|---|---|
| Predicate | `infrastructureBlocksField` for a failed drainage kind with matching or no field scope | `src/farmbench/engine/infrastructure-assets.ts:1249-1261`; kinds `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |
| Explanation | `infrastructureFieldGate` names ids/kinds/scope and repair tool | `infrastructure-service.ts:319-355` | source-verified |
| Active orders | paused with the gate reason | `src/farmbench/engine/scheduler/index.ts:959-985` | source-verified |
| Queued/dispatch/resume | blocked fields skipped | `scheduler/index.ts:1237`, `:1726-1732`, `:1805` | source-verified |
| Irrigation booking | failed access kinds block | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:46-66` | source-verified |
| Pasture | any failed kind refuses | `src/farmbench/engine/housing.ts:588-603` | source-verified |

A failed lane therefore stops work on the field until repaired - the machinery
interaction is real. **INF-03 (Low):** the pasture validator is overbroad.
Stage verdict: **fully functional** with INF-03.
