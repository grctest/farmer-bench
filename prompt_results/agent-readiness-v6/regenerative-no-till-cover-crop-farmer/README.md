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

**Partially functional**

- **Technical support:** partial. The no-till policy, crop plan/budget, companion cover planting, amendment application, cover termination, nutrient/rotation/quality links and harvest/sale path all exist and are wired into the live tick. Three Medium and four Low defects remain in the persona's production loop (field attribution of plan-variance costs, graze-then-terminate cover N credit, amendment record retention cap, and smaller schema/documentation drift). Runtime behavior was not re-probed.
- **Economic result:** not established. Source-derived arithmetic proves the mechanics but cannot establish that a seed-1 365-day run reaches a profitable terminal state; no seed-1 profitability is claimed.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F22-01 | Medium | Open (carried forward) | Only two harvest repair postings stamp `fieldId`, so `cropPlanLedgerVariance` misses seed, fertilizer, chemical, field-work, storage and sale costs and understates realized cost. |
| F22-B | Medium | Open (carried forward) | Graze-then-terminate banks the full companion N credit and a residue return after the forage biomass was removed. |
| F22-02 | Low | Open | `record_crop_plan` never exposes the engine's `amend` replan flag; the unfiled-amendment refusal path is unreachable from the public tool. |
| F22-04 | Medium | Open | `MAX_AMENDMENTS_PER_FIELD` counts expired historical records and never prunes them, so a repeat cover year locks a field at 6 lifetime applications. |
| F22-05 | Low | Open | `latestCropPlan` ranks only by `revision`, not crop year, so `get_field_budget` can return a prior-year plan after a year-boundary replan. |
| F22-06 | Low | Open | A `till` work order does not terminate a standing cover stand; only `terminate_intercrop` / `terminate_cover` applies the biomass N & residue return. |
| F22-07 | Low | Open | Companion IDs (`clover`, `vetch`, `cereal_rye`, `oats_nurse`) are engine-only profiles with no catalog product; only `cover_mix` maps to `seed-cover_mix`. |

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
