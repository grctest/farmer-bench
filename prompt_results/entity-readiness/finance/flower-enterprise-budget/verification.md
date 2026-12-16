# Verification and limits — flower enterprise budget

## Checked

- `src/farmbench/engine/flower-enterprise.ts` (budget, observation, demand cap/headroom/settlement, cooler allocation, night notices, sale/cull/labour posting readers), `src/farmbench/tools/registry/diversification.ts` (`get_flower_enterprise_budget`, `settle_florist_demand`), `src/farmbench/engine/observe-views.ts:5321`, `lat.md/flowers.md`.
- Greps: callers of `settleFloristDemand`, `flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `floristDemandCapBunches`.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt notes FBE-02..FBE-06 (cross-checked) |

## Confidence

High on FBE-B and FBE-C (direct year-filter absence); high on FBE-D (costStack literal); medium on FBE-A (whether the annual cap is intended to bind all outlets); low on economics.
