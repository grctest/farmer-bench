# Verification - beneficial-insects-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| No-release suppression is exactly 1 and is floored at 0.4 with a release | source-verified |
| Only three pest ids are targeted by any beneficial | source-verified |
| Greenhouse release requires a crop-compatible beneficial | source-verified |
| Insecticide sprays expire current-year releases and clear greenhouse records | source-verified |
| Consumed input lots keep `valueCents` | source-verified |

## Not proved

- Dispatcher success of releases (runtime).
- Actual pest-pressure reduction from a release in a live season.
- Profitability of biological control.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: buy a `beneficial:lady_beetle` lot, record NAV, release it on an aphid-infested soybean field, and record NAV again. Current code should keep the lot value while charging cash; the fix should write it down. Separately attempt a greenhouse release on tomato to observe `INCOMPATIBLE_BENEFICIAL`.
