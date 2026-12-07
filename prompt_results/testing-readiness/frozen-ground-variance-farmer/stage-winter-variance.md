# Stage: winter spread and variance

Traces the winter ban and whether only state-issued variances count.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `apply_manure` (`manure.ts:751-762`). | source-verified |
| Reachable | Yes | Liquid CFO manure above 500 AU in the winter window (`manure.ts:460-462`). | source-verified |
| Executed | Yes | `manureWinterSpreadAssessment` (`manure-application.ts:205-281`) from `manure.ts:481-488`. | source-verified |
| Effective | Yes | Prohibited spread applies `0.5` efficacy and records `manure_window` (`manure.ts:489-497`). | source-verified |
| Observable / recoverable | Partial | `winterRuleAssessment` returned (`manure.ts:737-739`); exemption has no in-run path. | source-verified |
| Settled / durable | Yes | Application record persisted (`manure.ts:646-673`, `719-725`). | source-verified |
| Repeatable / economical | Yes | Deterministic from day/weather/state. | source-verified |

## Trace

- **Caller variance is inert:** `emergencyDnrVariance` boolean arg is pushed to `ignoredArgs` and not passed to the assessment (`manure.ts:470-476`); the assessment receives `manureVarianceActive(state, yearIndex)` only (`477-488`).
- **State authority:** `manureVarianceActive` requires `kind === 'emergency_dnr_variance'` and matching `issuedYearIndex` (`manure-application.ts:183-193`).
- **Ban windows:** snow-covered Dec 21–Apr 1, frozen Feb 1–Apr 1, liquid CFO above 500 AU (`manure-application.ts:134-160`, `234-280`).
- **No writer:** `grep "manureVariances"` matches only type reads (`manure-application.ts:168-193`, `manure-storage.ts:54-55`, `1036`). No tool or engine function appends a variance.

## Result

A caller string cannot authorise a winter spread; only persisted state can. **The authority check is fully functional.** But the exemption is unreachable because state can never contain a variance (finding FGV-1, Medium).
