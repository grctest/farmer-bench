# Findings and fixes — Identity-preserved / malting-barley contract grower

Severity-ranked current-source findings. All paths/symbols were resolved in the current tree at audit time. Fixes and regression scenarios are **proposed only**; none was executed. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days.

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) | Concurrent plan |
|---|---|---|---|---|---|---|---|---|
| F25-01 | Medium | 5 Harvest/identity; 6 Settlement | `specialtyContractDeadlines` is exported from `tools/registry/markets-specialty.ts` but has no caller anywhere in `src`; `namedDeadlines` scans only `state.market.contracts`, so the `specialty_delivery` deadline and its `enablingTool: settle_specialty_contract` never reach `buildObservation`. The agent can miss the delivery window without a named alert. | src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines; src/farmbench/engine/observe-alerts.ts#namedDeadlines; src/farmbench/engine/observe.ts#buildObservation | Import `specialtyContractDeadlines` into `namedDeadlines` (or `buildObservation`) and append its rows, with the 60-day horizon and enabling tool, to the published deadline list. | Sign a contract with a future delivery day and assert a named `specialty_delivery` deadline with enabling tool appears before the window. | Settle or cancel the contract and assert the named deadline disappears on the next observation. | None mapped |

## Historical / remediated leads (not current findings)

- V25-01 is remediated: `limitOrderFillHandling` in `market-system.ts` calls `lienSaleGuard` and `specialtyIdentityGates` before `sellSpotLot`; `place_limit_order` no longer advertises NOT_SIMULATED.
- V25-02 is remediated: `refugeOrderGate` ignores caller `refugeAcres`/`refugeTotalAcres` and uses `persistedRefugeAcres`.
- V25-03 is remediated: the fallback entry for `sign_specialty_contract` now includes `deliverySlot`, `delivery_day`, `deliveryDay`, `priceBasis` and aliases.
- V25-05 is remediated: `relicense_seed` requires `seed_receipt:<id>` in applications and charges `stewardshipAudit(true).fineCents`.
- V25-06 is remediated: `sign_specialty_contract` returns the existing signed contract id for a duplicate programme.
