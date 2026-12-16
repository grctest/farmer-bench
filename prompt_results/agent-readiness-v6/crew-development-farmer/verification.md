# Verification - crew-development-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| Only spray checks named safety certificates at dispatch | source-verified |
| Spend limit is capped and enforced at activation | source-verified |
| Duty completion is guarded against same-day duplicates | source-verified |
| Certification outcomes are seeded and exams can fail | source-verified |
| Performance/reliability passes run at Night | source-verified |

## Not proved

- Dispatcher success of each workforce action (runtime).
- Output gains from a developed crew on a seed.
- Profitability of crew development.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: hire two hands, give both the harvest specialty, certify only one, and attempt the same harvest order with each. Current code should bind both; the fix should refuse the uncertified hand.
