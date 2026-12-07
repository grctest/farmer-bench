# Stage 2 - Forecast variables

Does `ForecastVariable` include a price variable, or only weather variables (the
named suspect seam)?

**Verdict: Fully functional.** The named suspect is stale.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Union | `tMaxC`, `tMinC`, `precipMm`, `rainProbability`, `price` | `src/farmbench/engine/info-state.ts:128-133` |
| Price predicate | `isPriceForecastVariable(v) === (v === 'price')` | `info-state.ts:169-171` |
| Submission record | carries `subjectId` for price | `info-state.ts:136-148` |
| Parser in tool | accepts the five names | `src/farmbench/tools/registry/info-economy.ts:239`, `:1161-1174` |

## Trace

`ForecastVariable` is a five-member string union including `'price'`.
`ForecastSubmission` adds an optional `subjectId` (crop commodity id) used only
for price forecasts. Weather variables remain the other four.

## What works

- A price variable genuinely exists and is parsed by the tool.
- Weather variables are unchanged.

## What is broken

- The prompt's premise is outdated. This is a documentation/stale-reference matter
  only and is recorded as Low (PF-1).

## Fix

Update the prompt/design note to say `ForecastVariable` already includes price.

## Evidence class

source-verified.
