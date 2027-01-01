# Upkeep debt

## Scope

`deferUpkeepItem` and `assetDebtHaircutPct` must haircut value while the job is outstanding.

## Sources read

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — deferred upkeep accrues at 100c per debt point per week and "haircuts asset value by up to 30% through `assetDebtHaircutPct`".
- `lat.md/machinery-labor.md#Inputs and upkeep` — debt accrues at `UPKEEP_ACCRUAL_CENTS_PER_POINT_WEEK` and is split by category; `deferUpkeepItem` moves items; `deferralTradeoff` prices postponement.
- `src/farmbench/engine/upkeep.ts#deferUpkeepItem`, `#assetDebtHaircutPct`, `#ASSET_DEBT_HAIRCUT_PER_DEBT_POINT`, `#upkeepDebtByCategory`, `#upkeepTimeWeightedDebtPoints`
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`
- `src/farmbench/engine/observe.ts#buildObservation` (the only consumer of `assetDebtHaircutPct`, at `observe.ts:340`)
- `src/farmbench/engine/scoring.ts#collectRawSums` (machinery NAV = sum of `resaleValueCents`)

## Static reading (source-verified)

- `deferUpkeepItem` (`upkeep.ts:154`) sets `status: 'deferred'` and `deferredFromDay: day`; it does not consult a due window.
- `upkeepDebtByCategory` counts every deferred item's `debtPoints`; `upkeepTimeWeightedDebtPoints` accrues `deferredDebtPoints(basePoints, max(0, currentDay - fromDay))`.
- `assetDebtHaircutPct(debtPoints) = round(min(0.3, debtPoints * 0.001), 4)` — capped at 30%.
- The only consumer of `assetDebtHaircutPct` in `src/` is `observe.ts:340`, which publishes `assetHaircutPct` in the observation. `scoring.ts` never reads it; `collectRawSums` sums `machine.resaleValueCents` with no upkeep factor.
- The `get_upkeep` tool (`tools/registry/finance.ts:1056`) returns reserve, debt categories and levels, not `assetHaircutPct`.

## Runtime probe (seed 1, runtime-probed)

Probe: `probes/probe-parts-on-paper.seed1.ts` (`stage3`).

| Step | Observation |
|---|---|
| Start (`seed 1`, day 1) | NAV 22,137,700c; machinery bucket 5,130,000c |
| `defer_upkeep` new machinery item (`debtPoints: 25`, `dueStartDay: 10`) | accepted, `status: "deferred"`, `deferredFromDay: 1` |
| Immediately after deferral | NAV **22,137,700c (delta 0)**; machinery bucket **5,130,000c (unchanged)**; every machine `resaleValueCents` unchanged |
| Observation after deferral | `v6.upkeep.debtPoints: 25`, `assetHaircutPct: 0.025`, `nextAccrualCents: 357` |
| `get_upkeep` after deferral | `debtByCategory.machinery: 25`, `reserveCents: 581,500`; no `assetHaircutPct` field |
| `assetDebtHaircutPct` pure checks | 25 → 0.025; 300 → 0.3; 1000 → 0.3 (clamped) |
| Advance one day (Night observer) | one `Upkeep deferred accrual` posting: repairs debit 357c / cash credit 357c |
| Debt after one day | `debtPoints: 25`, `assetHaircutPct: 0.025` |

The accrual is real and bounded: `round(25 × 100 / 7) = 357c` posted once per Night tick and the haircut function caps at 0.3. However, the **asset-value haircut is disclosed but not applied**: the machinery NAV bucket and every machine's `resaleValueCents` stay at their pre-deferral values while `assetHaircutPct` is 0.025. See F2 in [findings-and-fixes.md](findings-and-fixes.md).

## Status

- Evidence class: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **partial** — debt accrues and the haircut is computed, but it does not haircut asset value/NAV.

## Post-fix status (2026-12-31)

- F2 fixed: `assetDebtHaircutPct` is applied to the machinery and structures NAV buckets in `src/farmbench/engine/scoring.ts#collectRawSums`, and `get_upkeep` now returns `debtPoints` and `assetHaircutPct`.
- Evidence: `probes/probe-parts-on-paper.fixed.seed1.out` (NAV 22,151,886c → 21,782,582c; machinery 5,130,000c → 5,001,750c; structures 9,659,882c → 9,418,385c) and `tests/unit/engine/scoring-asset-haircut.test.ts` (2 pass).
- Final outcome: **pass** — debt accrues and the haircut reaches asset value/NAV.
