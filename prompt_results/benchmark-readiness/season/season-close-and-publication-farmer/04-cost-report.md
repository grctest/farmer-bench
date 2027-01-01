# 4. Cost report

## Contract
`buildModelCostReports` keys by provider and `modelKey`, rejects non-finite/negative rates, and leaves the estimate null when no per-token rate is supplied (`lat.md/season-workflows.md#Cost and closure reporting`).

## Evidence
- Code: `src/farmbench/season/orchestration.ts#buildModelCostReports` validates `!Number.isFinite(price) || price < 0` and throws; `estimatedCostCents` is `null` when `priceCentsPerToken === undefined`; grouping uses `modelGroupKey` = `JSON.stringify([provider, modelKey])`.
- Probe: `report.costs: [{"model":"alpha","cost":null},{"model":"beta","cost":null}]`.
- Probe: `costBad: threw: token price must be finite and non-negative`.

## What works
- Provider+model keying, null estimate without a rate and negative-rate rejection are live.
- Median NAV comes from `medianNavByModel` (forced basis) rather than a re-derived mark.

## Gaps
- None observed.

## Fix
- None.

