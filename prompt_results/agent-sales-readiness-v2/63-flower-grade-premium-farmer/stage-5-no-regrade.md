# Stage 5 - No regrading by caller

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works on the sale tools; partial on `settle_florist_demand`** (F63-4).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Direct sale ignores grade aliases | `grade`, `gradeId` in ignored set | `src/farmbench/tools/registry/market-channels.ts:857` | source-verified |
| Product sale ignores price aliases | `FINISHED_GOOD_PRICE_ARGS` echoed | `src/farmbench/tools/registry/markets.ts:824` | source-verified |
| Specialty sale ignores grade/variety | appended list | `src/farmbench/tools/registry/markets-specialty.ts:1358` | source-verified |
| Florist demand ignores price keys | `priceCents`, `price` reported | `src/farmbench/tools/registry/diversification.ts:620` | source-verified |
| Florist demand does not report grade | ignored list omits `grade`/`premiumCents` | `src/farmbench/tools/registry/diversification.ts:620` | source-verified |
| Settlement helper never reads caller grade | grade comes from `effectiveSaleGrade(lot)` | `src/farmbench/engine/flower-enterprise.ts:355` | source-verified |

## Trace

On `sell_direct`, `sell_product` and `settle_specialty_contract`, caller `grade`/price keys are collected into `ignoredArgs`. On `settle_florist_demand`, price/headroom aliases are reported but `grade` and `premiumCents` are neither read nor reported: they are silently dropped.

## What works

The engine derives grade from persisted lot state on every path; a caller cannot upgrade a lot.

## What is broken

The florist-demand tool silently accepts and drops a `grade`/`premiumCents` alias instead of reporting it (F63-4).

## Fix

Add `grade`, `gradeId`, `premiumCents` to the `ignoredArgs` filter in `settle_florist_demand`. Regression: passing `grade:'florist_a'` to a `florist_c` settlement returns `ignoredArgs:['grade']` and the `florist_c` price.
