# 50 - The machine-age-condition farmer

Narrow sales lens: **hours proxy for age and stable full-condition value; check whether repairs compound NAV**. This audit traces machine age, condition, depreciation, repair and NAV aggregation for a repair-and-resale agent.

## Verdict

**PASS WITH FINDINGS** - age and condition are live inputs to both the sale quote and auction hammer, and repairs do move persisted condition and resale. One Medium (opening-fleet NAV re-basing makes repair spend unrecoverable) and two Low issues remain.

- Technical result: `machineAgeYears` (hours/1000) is the fallback for `machineAgeYearsAt` (calendar); `AUCTION_AGE_DEPRECIATION_PER_YEAR` (4%) is consumed by the auction hammer; `fullConditionValueCents` is a stable basis across condition writes; `collectRawSums` prices machinery from `resaleValueCents`.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Age proxy | [stage-2-age-proxy.md](stage-2-age-proxy.md) |
| 3 Depreciation | [stage-3-depreciation.md](stage-3-depreciation.md) |
| 4 Condition baseline | [stage-4-condition-baseline.md](stage-4-condition-baseline.md) |
| 5 Repair effect | [stage-5-repair-effect.md](stage-5-repair-effect.md) |
| 6 NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) |
| 7 Sale settlement | [stage-7-sale-settlement.md](stage-7-sale-settlement.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Design docs used

`lat.md/machinery-labor.md` (wear, acquisition and auctions), `lat.md/scoring.md` (NAV buckets, machinery NAV-vs-quote split), `lat.md/validity.md` (publication gates), `README.md`.
