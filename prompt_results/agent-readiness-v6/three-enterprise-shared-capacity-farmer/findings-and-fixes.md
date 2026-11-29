# Findings and fixes — three-enterprise shared-capacity farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F105-01 | Medium | 4/5 | Shared-capacity costs are debited once at farm level only. Power generator fuel burns from one `power` seam and ancillary income uses one shared cap; no work order/enterprise id keys a debit, so the three-way contention cannot allocate one shared-asset cost per enterprise or attribute wear/fuel to the contending enterprise. | `src/farmbench/engine/power-system.ts#generatorBurnForNight:203`, `#generatorUsable:124`; `src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents:55`; consumers `custom-job-market.ts:405`, `tools/registry/finance.ts:2156` | Add an `enterpriseId`/work-order key to the shared-asset use record and an allocation helper that splits one debit across the three enterprises; have the ledger and `computeNav` consume the split rather than one farm-level post. | Three enterprises each use the shared cooler/generator in one tick; assert three attributed debits summing to one physical fuel/wear draw. | Two enterprises claim the same use; assert one physical draw and a duplicate-attribution rejection. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Scheduler arbitration, pause/resume and capacity derivation are wired in current `scheduler/` (`scheduler.ts#runScheduler`, source-verified).
- Owner capacity factor is state-derived (`capacity.ts#capacityResourcesForState`, source-verified).
- Shared ancillary caps live (`ancillary-income.ts#ancillaryIncomeCents`, source-verified).
- Land-enterprise NAV double count removed (CHANGELOG / `computeNav`, committed-artifact).

## Checked non-findings (no grounded defect)

- `capacityResourcesForState` returns one pool from payroll and fleet (`capacity.ts:198-238`); no per-enterprise phantom slot floor.
- `availableSlots` is shared across the farm-wide active list (`scheduler/index.ts:693-715`).
- `sortWorkOrders` and `preemptQueuedOrder` use deterministic priority + code-unit id tiebreak (`index.ts:667,1302`).
- `computeNav` haircut table counts each bucket once (`scoring.ts:767-797`).
