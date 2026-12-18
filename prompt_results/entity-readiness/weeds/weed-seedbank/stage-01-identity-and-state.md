# Stage 1 — Identity and state

Verdict: **fully functional** (all applicable gates pass). Evidence class:
**source-verified**. Persona seed `1`, `realism_v1`, `standard` opening, 365-day
horizon; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | `field.weedSeedbank` published in `get_field_status` via `weedRiskView`; state-derived numbers. |
| Reachable (R) | pass | `get_field_status` is phase `'*'`, no domain prerequisite, provider-visible. |
| Executed (X) | pass | Field state is persisted and advanced by live systems (see stage 2). |
| Effective (F) | pass | State-derived `seedbank`, `stage`, `carryover`, `resistance`, not caller labels. |
| Observable/recoverable (O) | pass | `weedRisk` alerts with `enablingTool`. |
| Settled/durable (S) | pass | Bound 0..1 and validated on every tick. |
| Repeatable/economical (P) | n/a | covered in stage 8. |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| Seedbank is a persisted 0..1 field scalar | `src/farmbench/engine/state/types.ts` (`FieldState.weedSeedbank`); `engine/agronomy.ts#createAgronomySystem` L1482, L1571 | source-verified |
| Canonical default is engine-derived | `engine/application-constraints.ts#DEFAULT_WEED_SEEDBANK = 0.15` L876; `projectWeedSeedbank` default L1305 | source-verified |
| Stage bands are state-derived | `engine/application-constraints.ts#WEED_STAGE_SMALL_MAX = 0.25` L846, `#WEED_STAGE_MEDIUM_MAX = 0.5` L848, `#weedStageFromSeedbank` L883–891 | source-verified |
| Bound enforced every tick | `engine/state/invariants.ts#assertFieldChemicalState` L701–719 (0..1, finite); `#assertStateInvariants` L189; `engine/tick.ts#runTick` L117 | source-verified |
| Exposed through `get_field_status` | `tools/registry/observability.ts#weedRiskView` L428–493; `#getFieldStatus` L495–504 (phase `'*'`, order 1.5); published at L636 | source-verified |
| Provider surface / alias parity | `tools/registry.ts#providerVisibleTools` L968, `#exportToolSchemas` L1157, `#findTool` L1002; `tools/tool-codes.ts` registers `WEED_SEEDBANK_HIGH` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_field_status` (`observe` domain, action
  `get_field_status`, phase `'*'`). Description explicitly marks `weedRisk`
  advisory-only; read-tool schema narrows to paging/field-id keys and `action`
  (`tools/registry.ts#readToolArgKeys` / `READ_ARG_ALLOWLIST` L303–328).
- **Registration/availability predicate:** one entry at order 1.5 in
  `tools/registry/observability.ts#observabilityToolEntries`; no `available`
  gate, so `availableToolsForState` admits it in every phase (registry L1054).
  Not in `PLACEHOLDER_TOOL_NAMES` (registry L1136). Single name confirmed by
  source search.
- **Handler:** `getFieldStatus` reads `state.fields`; `weedRiskView` reads
  `field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK`, `field.herbicideCarryover ?? 0`,
  `sprayResistanceDecision`, and derives `stage` via `weedStageFromSeedbank`.
- **Engine mutation:** none on this read path (identity is a state field,
  written only by the Night/settlement paths in stages 2/4/5).
- **Scheduler/Night caller:** `engine/agronomy.ts#createAgronomySystem`
  L1481–1492 writes `weedSeedbank` each agronomy tick; `runTick` runs invariants
  after systems.
- **Persisted state/invariants:** `field.weedSeedbank` finite 0..1; zoned
  counterpart `zone.weedSeedbank` also bounded 0..1 by
  `engine/field-zones.ts` L117–121.
- **Observation/alert:** `weedRisk` with `alerts[]` (`WEED_SEEDBANK_HIGH`,
  `WEED_RESISTANCE_BUILDING/LIMIT`, `HERBICIDE_CARRYOVER_HIGH`) each carrying an
  `enablingTool`; also `engine/observe-alerts.ts#weedManagementAlerts` (stage 6).
- **Ledger/NAV settlement:** the scalar is not itself cash; its economic
  consequence is priced through `engine/yield.ts#soilMemoryYieldFactor` L380–381
  (`1 − 0.15 × seedbank`) on the harvest path.
- **Exact source symbol:** `engine/soil.ts#advanceWeedSeedbank`,
  `engine/application-constraints.ts#weedStageFromSeedbank`,
  `engine/state/invariants.ts#assertFieldChemicalState`.
