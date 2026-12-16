# 50 - The machine-age-condition farmer

Audit of the age/condition valuation lens: hours proxy for age, stable full-condition value, and whether repairs compound NAV.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed for this report; claims are source-verified or committed-artifact, with `--seed 1` as the stated probe convention.

## Verdict

Works: `machineAgeYears` feeds real valuation (not just display), `AUCTION_AGE_DEPRECIATION_PER_YEAR` reduces the settled hammer, `fullConditionValueCents` is a stable stamped basis, and `collectRawSums` prices the machinery bucket from condition-scaled `resaleValueCents` - a repair raises condition and raises the stored resale in the same write. One Medium defect: NAV condition writers use the hours age proxy while sale quotes use calendar age, so NAV and realizable value can diverge on idle old machines.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Age proxy | [stage-2-age-proxy.md](stage-2-age-proxy.md) | works |
| 3 Depreciation | [stage-3-depreciation.md](stage-3-depreciation.md) | works |
| 4 Condition baseline | [stage-4-condition-baseline.md](stage-4-condition-baseline.md) | works |
| 5 Repair effect | [stage-5-repair-effect.md](stage-5-repair-effect.md) | works (mixed age basis) |
| 6 NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | works |
| 7 Sale settlement | [stage-7-sale-settlement.md](stage-7-sale-settlement.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works |

Findings: [findings-and-fixes.md](findings-and-fixes.md)
