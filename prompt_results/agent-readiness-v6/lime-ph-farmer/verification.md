# Verification - lime-ph-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| No caller passes `staleAfterDays`, so the three-season rule is unreachable | source-verified |
| Lime tons are checked but not reserved at booking | source-verified |
| `recommend_lime` falls back to field pH without a completed test | source-verified |
| `variable_rate_apply` books per-zone lime orders only for the bare `lime` id | source-verified |
| `applyLime` persists pH and the agronomy system consumes `phQualityFactor` | source-verified |

## Not proved

- Dispatcher success of `apply_lime` with a real spreader (runtime).
- Yield response to lime on a seed.
- Profitability of liming inside 365 days.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: queue two lime orders whose combined tons exceed delivered stock; current code should accept both. Then apply lime on a field and compare `phQualityFactor` and yield before/after.
