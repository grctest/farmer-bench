# Regenerative no-till / cover-crop farmer — agent readiness v6

One overall verdict: **Partially functional**.

Tillage policy, cover-crop planting/termination, soil amendments, and their uptake factors are persisted and read by live agronomy and harvest paths. The crop-plan budget remains a caller-supplied advisory readout, and no runtime proof of a profitable regenerative season is available.

## Technical support

**Partially functional.** `set_tillage_system` persists `field.tillageSystem`; `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids` refuses a `till` work order under no-till at creation. `plantIntercrop`/`terminateIntercrop` and `applySoilAmendment` mutate field state; `intercropFactor` and `amendmentUptakeFactor`/`amendmentWaterFactor`/`amendmentNitrogenCreditPerTick` are consumed by `src/farmbench/engine/agronomy.ts`. `graze_cover_crop` is not required for this no-livestock persona.

## Economic result

**Not verifiable.** No fixed-seed dispatcher/provider run was executed. Cover seed, amendment, and field-work costs post real cash; rotation/cover/amendment factors reach grade and yield through agronomy, but persona profitability is not measured.

## Scope

No-till/strip-till policy, companion cover, biological/organic amendments, harvest and sale. Livestock, bees, processing, and greenhouse capital are out of scope. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → scheduler/Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified**, **committed-artifact**, **historical** (leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 1, Low 0.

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

- **F22-01 (Medium):** `cropPlanBudget` is a caller-supplied budget readout with no reconciliation to realized ledger/yield truth.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
