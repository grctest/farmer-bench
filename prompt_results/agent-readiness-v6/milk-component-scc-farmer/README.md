# Milk-component and SCC farmer audit

Persona: milk-quality specialist. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, `standard` herd detail assumed (cohort/individual `realism_v1` not executed). Runtime **not re-probed**.

## Overall verdict

**Partially functional**

Lactation, component/SCC pricing, cold-chain physics, diagnostics and sale parity all have live source paths, and MC-01 now appears resolved (the sale path reads the unclamped head-weighted tank temperature). It is not fully functional because the cold-chain penalty is evaluated only at sale time rather than stamped on the lot, SCC thresholds are duplicated across gate and pricing, and the diagnostic next-due date is year-blind.

## Technical vs economic result

- Technical support: **Partially functional**. Collection and sale share SCC/withdrawal/temperature gates; worker skill reaches realized price (MC-02 resolved); the remaining defects are lot-temperature lineage and threshold drift.
- Economic result: **Not verifiable**. No 365-day run; component premiums and SCC discounts are source constants only.

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Pass |
| 2 Lactation | [stage-2-lactation.md](./stage-2-lactation.md) | Pass |
| 3 Components | [stage-3-components.md](./stage-3-components.md) | Pass |
| 4 SCC | [stage-4-scc.md](./stage-4-scc.md) | Pass with drift |
| 5 Cold chain | [stage-5-cold-chain.md](./stage-5-cold-chain.md) | Partially functional |
| 6 Sale | [stage-6-sale.md](./stage-6-sale.md) | Pass with drift |
| 7 Profit | [stage-7-profit.md](./stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding counts

- Critical 0, High 0, Medium 1, Low 2.

MC-01 is reported as **resolved**, not as an open finding: `src/farmbench/tools/livestock/registry-livestock-sales.ts:816-820` uses `bulkTankObservation`, whose `headWeightedTankTempC` is deliberately unclamped, so the `TEMPERATURE` block is reachable. `headWeightedTankTempC` has a live caller at `src/farmbench/engine/dairy-operations.ts:379`.
