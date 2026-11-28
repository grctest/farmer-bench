# Regenerative no-till / cover-crop crop farmer — agent readiness v6

Current-source re-audit (batch 064). One overall verdict: **Partially functional**.

Tillage policy persistence and no-till refusal, cover-crop nitrogen/residue, soil amendments, intercropping, rotation memory and work-order completion are wired in current source. One source-verified defect remains: the realized-cost half of the crop-plan budget variance is computed by substring-matching ledger posting memos, so it can misattribute costs and mislead economic decisions. No runtime success is claimed.

## Technical support

**Partially functional.** All named tools resolve once; `tillageSystemForbids` is enforced in work-order creation, `applyFieldOperationCompletion` consumes cover/amendment effects, `plantIntercrop`/`terminateIntercrop` return N and residue, and `advanceStoredCropQuality`/`settleCropNutrientsAtHarvest` run at Night/harvest. `graze_cover_crop` is not required by this no-livestock persona.

## Economic result

**Not verifiable, with a measurement defect.** `cropPlanBudget` is explicitly advisory (`assumptionOnly: true`); `get_field_budget` exposes `ledgerVariance`, but its realized-cost basis is the memo substring heuristic in F22-01. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).

## Scope

Soil-health-driven crop production only; livestock, bees, greenhouse and processing out of scope except where they supply an amendment.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact**, **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 1, Low 0. Findings fixed since the prior audit: 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Policy and plan | [stage-2-policy-and-plan.md](stage-2-policy-and-plan.md) | Partially functional |
| 3 Inputs and planting | [stage-3-inputs-and-planting.md](stage-3-inputs-and-planting.md) | Fully functional |
| 4 Tending | [stage-4-tending.md](stage-4-tending.md) | Fully functional |
| 5 Termination | [stage-5-termination.md](stage-5-termination.md) | Fully functional |
| 6 Harvest and sale | [stage-6-harvest-and-sale.md](stage-6-harvest-and-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F22-01 (Medium):** `cropPlanLedgerVariance` filters postings by `posting.memo.includes(plan.fieldId)`, so realized cost/margin variance can misattribute unrelated postings and omit relevant ones.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
