# Stage 6 - Cost control (budget vs actual)

Verdict: **Partially functional** - the three-season staleness rule is unreachable. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_field_budget` registered; lime order returns cost and expected pH delta. |
| Reachable | pass | Read-only. |
| Executed | pass | Budget is a caller-authored assumption set, not an engine quote. |
| Effective | **partial** | `src/farmbench/engine/soil-grading.ts#limeStaleStatus` supports a `staleAfterDays` input, and the three-season rule plus `PAYBACK_BEYOND_HORIZON` disclosure fire only when it equals `LIME_STALE_DAYS` (1,095). No caller passes it: `crop-completion-harvest.ts:932`, `observe-alerts.ts:3438`, `observe-views.ts:3178`, `observe.ts:1110` and `registry-work-order-lime.ts:218` all omit it, so the within-horizon default (274 days) always applies and the three-season disclosure is dead code. |
| Observable / recoverable | pass | Staleness warnings are advisory and named. |
| Settled / durable | pass | Costs post once.
| Repeatable / economical | pass | Per application.

## Trace

- Engine: `limeStaleStatus`, `LIME_STALE_DAYS`, `LIME_STALE_DAYS_WITHIN_HORIZON`, `LIME_AUDIT_HORIZON_DAYS`, `limeStalenessYieldFactor`.
- Callers: the five modules above.
- Ledger/NAV: soil-test and lime costs.
- Exact symbols as above.

## Notes

F-LP-05 (LP-01 remainder) in findings-and-fixes.md: the constants exist, but no caller selects the three-season rule.
