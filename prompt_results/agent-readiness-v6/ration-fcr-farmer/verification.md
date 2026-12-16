# Verification - ration-fcr-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| `evaluateRation` has production callers in husbandry, nutrition, processing and alerts | source-verified |
| `assessBunkSpace` is consumed by `herdDiscipline` | source-verified |
| `rationSwitchPenalty` is applied on feeding and in alerts | source-verified |
| `FEED_COMPOSITION_CATALOG` has exactly two profiles | source-verified |
| `feedLivestock` is a private tool handler | source-verified |

## Not proved

- Dispatcher success of `mix_tmr`/`feed` (runtime).
- Actual FCR improvement from a tuned ration.
- Profitability of any feeding strategy.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: same herd and weather, two feeding arms - balanced TMR versus single-lot feed - over 365 days; record weight gain, feed kg, mortality, feed cost and NAV.
