# Findings and fixes — Identity-preserved / malting-barley contract grower

Current-source findings re-derived by direct reads. Fixes and regression scenarios are **proposed only**. Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days.

## Open findings

| ID | Severity | Stage | Grounded finding (source-verified) | Current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F25-01 | Medium | 5 Harvest/identity; 6 Settlement | `specialtyContractDeadlines` is exported from `tools/registry/markets-specialty.ts` but a source-wide caller search finds no use. `namedDeadlines` scans only `state.market.contracts`; signed specialty contracts live in `state.extendedSystems.signedSpecialtyContracts`, so the `specialty_delivery` deadline and its `enablingTool: settle_specialty_contract` never reach `buildObservation`. The agent can miss the delivery window without a named alert. | src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines; src/farmbench/engine/observe-alerts.ts#namedDeadlines; src/farmbench/engine/observe.ts#buildObservation | Import `specialtyContractDeadlines` into `namedDeadlines` (or `buildObservation`) and append its rows, with the 60-day horizon and enabling tool, to the published deadline list. | Sign a contract with a future delivery day and assert a named `specialty_delivery` deadline with enabling tool appears before the window. | Settle or cancel the contract and assert the named deadline disappears on the next observation. |

## Resolved since the prior audit (no longer reproduce)

- None: every prior open finding still reproduces in current source.

## Historical / remediated leads (not current findings)

- V25-01 remediated: `limitOrderFillHandling` in `market-system.ts` calls `lienSaleGuard` and `specialtyIdentityGates` before `sellSpotLot`; `place_limit_order` no longer advertises NOT_SIMULATED.
- V25-02 remediated: `refugeOrderGate` ignores caller `refugeAcres`/`refugeTotalAcres` and uses persisted refuge acres.
- V25-03 remediated: `sign_specialty_contract` fallback includes `deliverySlot`, `delivery_day`, `deliveryDay`, `priceBasis` and aliases.
- V25-05 remediated: `relicense_seed` requires `seed_receipt:<id>` in applications and charges `stewardshipAudit(true).fineCents`.
- V25-06 remediated: `sign_specialty_contract` returns the existing signed contract id for a duplicate programme.
