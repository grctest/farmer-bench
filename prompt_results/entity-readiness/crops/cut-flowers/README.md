# The cut-flower grower — `cut_flowers` entity audit

Audit of FarmBench for the single field crop **`cut_flowers`** ("Annual cut flowers (mixed bedding)"), re-derived from current source on 2026-12-29 for `prompts/plan-prompt/crops-16-cut-flowers.md`.

## Overall verdict

**Fully functional** (post-remediation, 2027-01-01) — all fifteen findings (CF-01..CF-15) are implemented and verified by regression tests (`tests/unit/engine/cut-flowers-entity-readiness.test.ts` plus the updated existing flower suites). The four High-severity defects from the original audit are closed: florist demand headroom is per crop-day, the cut gate respects cooler capacity (`COOLER_FULL`), rain on open blooms damages grade from persisted weather, and the late-cut penalty is keyed to flowering onset.

- Technical support: **fully supported** — every cut-flower stage is exposed and reachable, and the per-stage Effect/Effective gates pass with the fixes listed in [findings-and-fixes.md](findings-and-fixes.md).
- Economic result: **viable as modelled after fixes** — the daily demand headroom (CF-01), the flowering-fraction yield (CF-11) and the expanded cost stack (CF-12) remove the arithmetic blockers found in the original audit. No fixed-seed 365-day dispatcher probe was executed; these remain source-derived arithmetic findings.

### Original audit verdict (2026-12-29, preserved)

**Partially functional** — the `cut_flowers` loop is now wired end to end (catalog identity, per-cut Celsius GDD, `flowering` gate, bunch lots, cooler asset + `hold_flowers`, florist demand + cull channel, grade-ladder settlement), but four High-severity defects leave the operational loop materially incomplete: the florist demand cap is an annual 120–480 bunches (not daily), the pre-cut gate does not check cooler capacity, rain damage at cut is hardwired to 0, and the late-cut quality penalty is keyed to 95% of the per-cut GDD target instead of flowering onset.

- Technical support: **partially supported** — every stage is exposed and reachable in source; 6 stages fail at least one Effect/Effective gate (see stage docs).
- Economic result: **not viable as modelled without fixes** — with the annual demand cap and the 0.5×-target harvest yield, a fixed-seed 365-day cut-flower year cannot clear its four cuts at ceiling. No fixed-seed dispatcher probe was executed; these are source-derived arithmetic findings.

## Evidence classes

- `source-verified` — read from current `src/` on 2026-12-29. Every claim in this report is this class unless labelled otherwise.
- `committed-artifact` — cited tests/manifests (`tests/unit/flowers.test.ts`, `tests/unit/engine/enh-flower-*.test.ts`).
- `runtime-probed` — **none**; no fixed-seed dispatcher probe was run (operator authorization not given).
- `historical` — none relied on for current status.

## Report contents

- [verification.md](verification.md) — anchor, symbol and doc verification matrix.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- Stage documents (section-3 stages):
  - [stage-01.md](stage-01.md) Identity, catalog and discovery
  - [stage-02.md](stage-02.md) Site and soil
  - [stage-03.md](stage-03.md) Nutrition across four cuts
  - [stage-04.md](stage-04.md) Weather, Celsius GDD and the flowering gate
  - [stage-05.md](stage-05.md) Management practices
  - [stage-06.md](stage-06.md) Planting calendar
  - [stage-07.md](stage-07.md) Growth, monitoring and the four-cut stand
  - [stage-08.md](stage-08.md) Harvest timing
  - [stage-09.md](stage-09.md) Harvest execution, bunch units and grading
  - [stage-10.md](stage-10.md) Sale economics by florist grade
  - [stage-11.md](stage-11.md) Cold chain
  - [stage-12.md](stage-12.md) Unsellable and failed output
  - [stage-13.md](stage-13.md) Profit, invariants and repeatability

## Method

- Read the non-test `lat.md/` docs plus `README.md` and `CHANGELOG.md`; traced `TOOL_REGISTRY` → `providerVisibleTools` → `availableToolsForState` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
- Fixed scenario for arithmetic checks (not executed): seed `farmbench`, one 1-acre field, ruleset `realism`, 365-day horizon, opening cash as shipped; `CALIBRATED_DAILY_GDD = 12` from `src/farmbench/engine/phenology.ts`.
- No `bun test`, no full check chain, no live model provider, no source/config/doc edits.

## Notes on already-resolved items (not re-reported)

Per the audit prompt's post-remediation notes, and confirmed in source: `waterStressKyDiagnostics` has live observation/view/tool callers; sale pricing is engine-derived via `settledLotPriceCents`; work orders bind/queue before seed consumption; `cut_flowers` is in `CROP_IDS` with a full catalog row and `applyFlowerHarvestCompletion`; the cooler asset, capacity gate and `hold_flowers` handler are live.
