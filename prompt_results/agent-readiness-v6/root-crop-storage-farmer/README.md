# Root-crop storage specialist (potatoes and sugar beets) - agentic readiness audit

**Overall verdict: Partially functional.** Technical and economic results are reported separately.

- **Technical result:** planting, tending, harvest quality attachment, root curing/storage with catalog storability, a single Night decay writer and grade-adjusted sale are all registered, dispatched and source-wired (source-verified). One High defect remains: caller-chosen clamp condition is persisted for free, bypassing the paid protection path. No runtime probe was run.
- **Economic result:** **Not verifiable** from source. No fixed-seed 365-day run was executed.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/24-root-crop-storage-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | Canonical standard opening |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated; **no run executed** |
| Runtime | **Not re-probed** - source-only, no dispatcher probe authorization |
| Evidence classes | `source-verified`; `committed-artifact` (prior F24-01 lead); no `runtime-probed` |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-acquisition-planting.md](stage-2-acquisition-planting.md) | Acquisition and planting |
| [stage-3-tending.md](stage-3-tending.md) | Tending |
| [stage-4-harvest.md](stage-4-harvest.md) | Harvest |
| [stage-5-cure-store.md](stage-5-cure-store.md) | Cure and store |
| [stage-6-sale.md](stage-6-sale.md) | Sale |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings, fixes, regressions |
| [verification.md](verification.md) | Coverage and limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 0 |

Finding: `F24-01` (High) - `store_root_crop` persists a caller `clampCondition`/`frostProtection` (defaulting to the best `protected` multiplier) without requiring the paid `protect_clamp` path. The structure-creation half of the prior finding is fixed.

## Blockers

- No runtime evidence: a fixed-seed public-dispatcher probe is needed to upgrade any stage from source-verified.
- Economic viability needs an executed 365-day persona run; the reference baseline is not persona proof.
