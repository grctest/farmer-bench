# Stage 1 — Identity and state

**Question.** Is the weed system `weed seedbank` (a 0–1 soil seedbank that grows, is controlled and is suppressed by cover), with a profile/state shape derived from catalog or engine constants, bounded and exposed through `get_field_status` as state-derived numbers rather than caller labels?

**Gate verdict: Pass** (source-verified).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Identity is a field soil scalar | `field.weedSeedbank?: number`, optional on `FieldState`, defaulted to `DEFAULT_WEED_SEEDBANK = 0.15` at use sites | `src/farmbench/engine/state/types.ts`; `src/farmbench/engine/application-constraints.ts:865` | source-verified |
| State is engine-derived, not caller-facing as an input | Every public tool that writes it derives the new value from the persisted field + state (tick dynamics, work-order completion, tillage, spray). No public tool accepts `weedSeedbank` as an argument. | `src/farmbench/tools/registry/field-work.ts`; `src/farmbench/tools/registry-work-orders.ts`; `src/farmbench/engine/agronomy.ts` | source-verified |
| Stage classification derived from seedbank | `weedStageFromSeedbank(seedbank)` → `'small' \| 'medium' \| 'large'` with cutoffs `WEED_STAGE_SMALL_MAX = 0.25`, `WEED_STAGE_MEDIUM_MAX = 0.5` | `src/farmbench/engine/application-constraints.ts:874, 902` | source-verified |
| Bounded 0..1 | `advanceWeedSeedbank` clamps to 0..1; `mechanicalSeedbankAfter` clamps; `assertFieldChemicalState` enforces 0..1 and is called by `runTick` | `src/farmbench/engine/soil.ts:1263`; `src/farmbench/engine/application-constraints.ts:1091`; `src/farmbench/engine/state/invariants.ts:750–790, 191`; `src/farmbench/engine/tick.ts:84–125` | source-verified |
| Exposed through `get_field_status` | `weedRisk: weedRiskView(state, field)` → `{ seedbank, stage, carryover, resistance, projection, alerts, advisory: true }` | `src/farmbench/tools/registry/observability.ts:441–503, 676` | source-verified |
| Exposed in field observation | `weedRisk`, `weedStage`, bounded `weedPressure` (0.25 / 0.6 / 0.9), `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl { nextEnablingTool, activationTool }` | `src/farmbench/engine/observe-views.ts:5470–5595` | source-verified |
| Catalog profile | No `lat.md`/catalog weed profile; constants live in `application-constraints.ts` and are re-exported; there is no `weedLadder` catalog key (see WD-07) | `src/farmbench/engine/application-constraints.ts:1619`; `src/farmbench/tools/registry/field-work.ts:1035–1048` | source-verified |

## End-to-end trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `get_field_status` (domain `observe`, phase `*`); accepts `field_ids[]`, `include_zones`, cursor; `weedRisk` is part of the per-field summary. `scout_field` (domain `field_work`, phase `*`) returns `weeds` pressure and `weedLadder`. | `src/farmbench/tools/registry/observability.ts:511–518`; `src/farmbench/tools/registry/field-work.ts:711+` | source-verified |
| Registration / availability | Single registry entry; `availableToolsForState` filters by phase (`*`) and no opening-state prerequisite for `observe`. No shadow/placeholder entry. | `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`) | source-verified |
| Handler | Reads persisted `field` from state; computes `weedRiskView(state, field)` on the fly; never accepts a seedbank argument. | `src/farmbench/tools/registry/observability.ts:517–690` | source-verified |
| Engine mutation | None in the reader. Writes come from `agronomy.ts`/`crop-operations.ts`/`crop-zone-commit.ts`. | `src/farmbench/engine/agronomy.ts:1513` | source-verified |
| Scheduler / Night caller | `advanceWeedSeedbank` runs in the Night agronomy pass each tick; `runTick` then validates invariants. | `src/farmbench/engine/agronomy.ts:1513`; `src/farmbench/engine/tick.ts:84–125` | source-verified |
| Persisted state / invariants | `field.weedSeedbank` spread-preserved; bounded 0..1 by `assertFieldChemicalState`; across the opening `?? 0.15`. | `src/farmbench/engine/agronomy.ts:1606`; `src/farmbench/engine/state/invariants.ts:750–790` | source-verified |
| Observation / alert | `weedRisk` + alerts (`WEED_SEEDBANK_HIGH >= 0.5`, `WEED_RESISTANCE_BUILDING >= 0.5`, `WEED_RESISTANCE_LIMIT` at blocked `>= 0.9`, `HERBICIDE_CARRYOVER_HIGH >= 0.4`); alerts also flow into `buildObservation`. | `src/farmbench/tools/registry/observability.ts:441–503`; `src/farmbench/engine/observe-alerts.ts:2855–2925`; `src/farmbench/engine/observe-views.ts:7639` | source-verified |
| Ledger / NAV settlement | None tied to the identity/read path; no score line references the seedbank directly (economic exposure is via yield loss). | `src/farmbench/engine/yield.ts:384–393`; scoring callers | source-verified |

## Findings in this stage

None. (State shape, derivation and boundedness are correct. The defects in how state is *changed* are recorded under stages 2, 4 and 5.)
