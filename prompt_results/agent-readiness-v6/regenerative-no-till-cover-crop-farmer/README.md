# Regenerative no-till / cover-crop crop farmer — agent readiness v6
**Overall verdict: Partially functional. Soil cover, nutrient and grading helpers are live; plan-variance accounting still keys on memo substrings. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

No-till policy, cover crop, soil amendment and nutrient/quality seams are wired to live work-order completion and Night settlement. One Medium defect remains: the field-budget realized-cost variance is computed by a ledger `memo` substring heuristic. No runtime success is claimed.

## Technical support

**Functionally wired in current source.** `set_tillage_system`, `record_crop_plan`, `plant_intercrop`, `apply_soil_amendment`, termination and harvest resolve once; `rotationPenaltyForFieldZone`, `applyCropNutrientUptake` and `advanceStoredCropQuality` have live callers. No-till refusal and amendment caps are enforced (source-verified).

## Economic result

**Not verifiable, with one cost-measurement defect.** Yield/grade effects are wired, but `cropPlanLedgerVariance` (F22-01) can misstate realized cost and margin. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Soil-health crop production only; no livestock, bees, processing or greenhouse capital. Household and succession tools out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 0, Medium 1, Low 0. Findings now fixed in current source: **none**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md) | Partially functional |
| 3 | [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md) | Fully functional |
| 4 | [stage-4-tending.md](stage-4-tending.md) | Fully functional |
| 5 | [stage-5-termination.md](stage-5-termination.md) | Fully functional |
| 6 | [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md) | Fully functional |
| 7 | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F22-01 (Medium):** cropPlanLedgerVariance filters ledger postings by memo substring, corrupting realized-cost variance

## Now-fixed items

- None.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F22-01 Medium. No prior cover-crop finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
