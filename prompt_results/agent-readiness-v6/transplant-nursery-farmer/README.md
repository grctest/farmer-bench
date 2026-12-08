# Transplant nursery farmer - agent readiness audit

Narrow strategy audited: raising plugs/transplants in a nursery or greenhouse as the limiting enterprise, then establishing fields from those batches.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour: **not re-probed** (no dispatcher probe authorized).

## Overall verdict

**Partially functional.** The batch lifecycle (raise -> consume -> work order -> settlement) is exposed, reachable, executed, and observable. Two gaps remain in the effective/economical gates: a persisted-zero establishment bonus silently discards the transplant leg on a field that has already grown a crop, and weather "survival" is capped at a 10% haircut with no mortality path.

Enhancement pass (source re-verification): original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**. Counts: confirmed 4, corrected 0, invalidated 0, new 1 (NEW-01, Medium: zoned-field transplant bonus applied at 1/100 strength). See [findings-and-fixes.md](findings-and-fixes.md).

## Technical vs economic result

- Technical: the loop is wired end to end (`raise_transplants` -> `plant_transplants` -> `createPlantingWorkOrder` -> `useTransplantBatch` -> settlement / zone commit). No harness-fault or money-mint path was found by source reading.
- Economic: not verified by a run. Source arithmetic shows the establishment leg is worth at most 2.5% and can be lost entirely under the `??`-chain defect below; profitability of the strategy is unproven and must not be assumed.

## Index

| File | Stage |
| --- | --- |
| [stage-1-batch-identity.md](stage-1-batch-identity.md) | Batch identity and caps |
| [stage-2-planting-handoff.md](stage-2-planting-handoff.md) | Planting hand-off |
| [stage-3-weather-survival.md](stage-3-weather-survival.md) | Weather survival |
| [stage-4-alerts-windows.md](stage-4-alerts-windows.md) | Alerts and windows |
| [stage-5-economics.md](stage-5-economics.md) | Economics over two cycles |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Verification record |

## Evidence labels

source-verified (file:line) / committed-artifact / runtime-probed / historical. All material claims below are source-verified unless stated.
