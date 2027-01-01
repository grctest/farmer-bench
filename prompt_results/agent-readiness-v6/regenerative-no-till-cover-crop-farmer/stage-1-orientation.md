# Stage 1 — Orientation

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed) |

## Scope

`get_field_status`, `get_soil_status`, `get_field_budget`, `get_crop_guide`, and `get_intercrop_status`: verify rotation, soil pH/nutrients/water, tillage policy, cover status, and input prerequisites before planting.

## Verdict for this stage

**Fully functional (post-remediation, 2026-12-31).** All five reads are exposed, phase-unrestricted (`phase: '*'`), and project persisted state. F22-01 field attribution and F22-05 crop-year scoping were implemented and regression-tested (see `findings-and-fixes.md`). Pre-remediation snapshot: the original static audit marked this stage source-supported with the plan-variance gap (F22-01). No full-seed runtime probe was performed.

## Exposed / Reachable / Executed / Effective trace

| Check | Detail | Evidence class |
|---|---|---|
| Exposed | `get_field_status` (`src/farmbench/tools/registry/observability.ts:504`, domain `observe`, phase `*`), `get_soil_status` (`src/farmbench/tools/registry/observability.ts:2448`, alias of `get_soil_report`), `get_field_budget` (`src/farmbench/tools/registry/field-work.ts:2063`, domain `field_work`, phase `*`), `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:1824`), `get_intercrop_status` (`src/farmbench/tools/registry/intercropping.ts:135`, phase `*`, read-only). All are single registry entries with no placeholder/shadow registration (`TOOL_REGISTRY` rejects duplicate names at module load, `src/farmbench/tools/registry.ts`). | source-verified |
| Reachable | Every read is available on the opening state: `availableToolsForState` admits phase `'*'` tools with no prerequisite domain (`src/farmbench/tools/registry.ts:1092`). No field, herd or certification prerequisite is required to orient. | source-verified |
| Schema | `get_field_status` / `get_soil_status` / `get_crop_guide` / `get_field_budget` / `get_intercrop_status` get closed generated schemas from `fallbackInputSchema` + `readToolArgKeys` (`src/farmbench/tools/registry.ts:449,352`); declared `fieldId`/`field_id` survives for field-scoped reads because the description names "field". | source-verified |
| Executed | Dispatcher `invokeTool` → `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:961,1124`) validates the closed schema (`validateToolArgs`, `src/farmbench/runner/tool-validation.ts:252`) and invokes the handler directly; these handlers are pure state reads. | source-verified |
| Effective | `get_field_status` publishes `tillageSystem` (`observability.ts:1020`), soil, stand, water budget, rotation pressure, weed/resistance/carryover alerts, plus `coverFractionForField`/`nitrateLeachingKgHa`-derived water/runoff reads (`observability.ts:2710,2856`; `src/farmbench/engine/soil.ts:1383,494`). `get_crop_guide` returns crop stages, windows and intercrop strip options (`observability.ts:1829,2230`). `get_intercrop_status` returns companion id, age, forage, N credit, rest days, termination eligibility and `intercropFactor` (`intercropping.ts:135-190`). `get_soil_status` delegates to `get_soil_report` (`src/farmbench/tools/registry/observe.ts:976`). | source-verified |
| Observable | Field observation carries the same soil/stand/rotation/water data (`src/farmbench/engine/observe.ts:5509`), and `buildObservationTail` includes `intercropAlerts` and amendment alerts (`src/farmbench/engine/observe-views.ts:7616`, `observe-alerts.ts:4132`). `get_field_budget` returns the latest plan + budget (`field-work.ts:2063-2085`). | source-verified |
| Settled | Read-only; no ledger or NAV mutation. | source-verified |
| Repeatable | Reads are deterministic and safe to poll every phase; **no hidden state**. `get_soil_report` accepts `fieldId`/`field_id` only. | source-verified |
| Gaps | `get_field_budget`'s `ledgerVariance` filters ledger postings by `postingFieldId` (`src/farmbench/engine/crop-plan.ts:262-264`) but only two harvest-repair postings carry `fieldId` (F22-01). `latestCropPlan` ignores the crop year (F22-05). | source-verified |

## Prerequisites for the persona before planting

- Rotation: `get_field_status` / `get_crop_guide` expose rotation pressure and intervals; strict planting rotation is enforced at `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts:1556-1604`). The opening field has no crop history, so `refinedRotationQualityFactor` returns `1` (`src/farmbench/engine/crop-quality.ts:680`).
- Soil: opening `F-001` starts at pH 6.5, N 95, P 38, K 200 kg/ha (`src/farmbench/engine/scenario.ts`), which is sufficient for a first cash crop, and reads are available through `get_field_status` / `get_soil_status`.
- Tillage: `tillageSystem` is absent on the opening field and defaults to legacy `conventional` via `tillagePolicyFor` (`src/farmbench/engine/tillage-policy.ts:64`), which is why the persona must call `set_tillage_system` (stage 2).
- Cover/inputs: `get_intercrop_status` returns no companions until `plant_intercrop`, and `get_field_status`/observation `pendingInputs` disclose undelivered orders (`lat.md/tools.md`).

## Findings touched

- F22-01 (Medium): incomplete field attribution makes the realized cost in `get_field_budget` understated.
- F22-05 (Low): `latestCropPlan` is not crop-year scoped.

## Regression scenarios

- Positive (source-level): after recording a plan for `F-001` and ordering/planting a cash crop, `get_field_budget.ledgerVariance.realizedCostCents` includes the seed/fertilizer/field-work debits (target of F22-01).
- Negative: `get_field_status` for an unknown field returns `UNKNOWN_ID` with an empty list, not a throw; `get_intercrop_status` on a field without a companion returns `fields: []` with `alerts: 0`.
