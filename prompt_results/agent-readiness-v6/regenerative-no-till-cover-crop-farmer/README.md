# Prompt: The regenerative no-till / cover-crop crop farmer

Static audit for `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`, re-derived from the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree on **2026-12-28**.

## Audit header

| Field | Value |
|---|---|
| Audit date | 2026-12-28 (UTC) |
| Seed | `1` (fixed seed; no live model provider was used) |
| Ruleset | `realism_v1` (`configId: standard`, full observability, spatial `cellM: 1` with zones + grid, chore reserve enabled, `--seed 1`) |
| Opening scenario | `buildStartingState` canonical opening: field `F-001` (40 ac, leased, two opening strip zones), flock `H-001` (60 layers), cash `10,000,000 c`, opening inventory/fleet, no apiary |
| Horizon | 365-day crop-year attempt (`yearIndex 0`, 1,460 ticks) |
| Evidence classes | `source-verified`, `committed-artifact`, `runtime-probed`, `historical` |
| Runtime scope | No fixed-seed dispatcher probe was run (no explicit operator authorization). All functional claims below are `source-verified`; no runtime success is claimed. |

## Verdict

**Fully functional** (post-remediation, 2026-12-31).

- **Technical support:** complete for the audited public surface. All seven findings (F22-01, F22-B, F22-02, F22-04, F22-05, F22-06, F22-07) were implemented at the root cause and verified with targeted regression tests. Field-scoped costs and revenue now reach the crop-plan ledger variance; grazed cover credit is biomass-scaled; `record_crop_plan` exposes `amend`/`tillageSystem`; expired amendments are pruned; `latestCropPlan` is crop-year scoped; a `till` pass terminates standing cover stands; and companion seed ids are catalog products.
- **Economic result:** not established by a full-seed 365-day runtime probe. The mechanics and guard paths are source-verified and regression-verified; a fixed-seed full-season dispatcher probe would be required to claim seed-1 profitability.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F22-01 | Medium | Implemented and verified | Field-scoped postings (seed, spray, amendment, intercrop, field work, sale, aeration) stamp `fieldId`; `cropPlanLedgerVariance` reports expense-account `realizedCostCents` plus `realizedRevenueCents`. |
| F22-B | Medium | Implemented and verified | `terminateIntercrop` banks a biomass-scaled N credit and residue after grazing (already source-confirmed, regression-tested). |
| F22-02 | Low | Implemented and verified | `record_crop_plan` schema exposes `amend` and `tillageSystem`; the handler forwards `amend` to the engine replan guard. |
| F22-04 | Medium | Implemented and verified | `pruneExpiredAmendments` drops expired history at application and on a Night pass, so the 6-record lifetime cap no longer locks a repeat year. |
| F22-05 | Low | Implemented and verified | `latestCropPlan` filters by the current crop year, so `get_field_budget` cannot return a prior-year plan. |
| F22-06 | Low | Implemented and verified | A `till` pass terminates a standing `cover_mix`/`alfalfa` stand through `applyCoverTermination` (biomass N, residue, soil-service credit), matching `lat.md/crops.md`. |
| F22-07 | Low | Implemented and verified | Catalog publishes `seed-clover`, `seed-vetch`, `seed-cereal_rye`, `seed-oats_nurse`; `plant_intercrop` quotes the catalog price. |

## Implementation evidence

- Regression suite: `tests/unit/agent-readiness-v6-regenerative-farmer.test.ts` (11 tests, all pass).
- Additional targeted checks: `tests/unit/engine/intercropping.test.ts`, `tests/unit/engine/soil-amendments.test.ts`, `tests/unit/engine/crop-care-expansion.test.ts`, `tests/unit/engine/night-pass-order.test.ts`, `tests/unit/catalog/loader.test.ts` (all pass).
- `bunx biome check` on touched files: no errors from changed lines; one pre-existing formatter diagnostic remains in `src/farmbench/engine/labor-system.ts` (unrelated arrow-body wrapping).

## Pre-remediation snapshot (2026-12-28, preserved audit trail)

The original static audit verdict and findings table are retained below for traceability; they describe the tree before remediation.

- **Original verdict:** partially functional (technical support partial, economic result not established).
- **Original findings:** F22-01 (Medium, Open), F22-B (Medium, Open), F22-02 (Low, Open), F22-04 (Medium, Open), F22-05 (Low, Open), F22-06 (Low, Open), F22-07 (Low, Open).
- **Original evidence classes:** source-verified (no runtime probe).
- **Original audit date:** 2026-12-28, seed 1, ruleset `realism_v1`, canonical opening state, 365-day horizon.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md)
- [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md)
- [stage-4-tending.md](stage-4-tending.md)
- [stage-5-termination.md](stage-5-termination.md)
- [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md)
- [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md)

## Method

- Read the non-test `lat.md/` design docs (including the listed focus files), root `README.md` and `CHANGELOG.md` before consulting source; prior report contents were replaced and used only as historical leads.
- Traced every stage from `TOOL_REGISTRY` → `availableToolsForState`/`exportToolSchemas` → `validateToolArgs`/`invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
- Evidence class for every material claim in this report: `source-verified` unless stated otherwise. `historical` marks the prior-wave notes (F22-01, F22-B); no `runtime-probed` claim is made.
