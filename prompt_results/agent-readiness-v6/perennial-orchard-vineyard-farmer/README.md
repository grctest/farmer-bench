# Perennial orchard / vineyard farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` |
| Detail | `individual` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Evidence | source-only; runtime **not re-probed** |

## Verdicts

**Overall: Partially functional (boundary-limited by design).**

- **Technical support: supported in source, runtime not re-probed.** All eight
  block tools are registered once; establishment is a priced, NAV-bearing
  structure; care windows are wrap-aware and annual; harvest/sale/exit are
  live and caller-price-resistant.
- **Economic result: not established, and structurally out of reach for
  apple/grape/peach/cherry within one scored year.** Bearing ages are 3-5
  years against a 1-year horizon, so only the strawberry profile can monetize
  in-window. The code discloses this (`noMonetizationPath`,
  `paybackBeyondHorizon`) rather than hiding it (F17-01).

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-establishment.md](stage-2-establishment.md) | 2 Establishment |
| [stage-3-annual-care.md](stage-3-annual-care.md) | 3 Annual care |
| [stage-4-yield-path.md](stage-4-yield-path.md) | 4 Yield path |
| [stage-5-monetization.md](stage-5-monetization.md) | 5 Monetization |
| [stage-6-exit.md](stage-6-exit.md) | 6 Exit |
| [stage-7-profit-boundary.md](stage-7-profit-boundary.md) | 7 Profit and boundary |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings |
| [verification.md](verification.md) | evidence and limits |

## Headline findings

- **F17-01 (High, preserved)** - bearing ages (apple 4, grape/peach 3,
  cherry 5) push first harvest past the scored horizon for a young block;
  only strawberry (bearing age 1) has an in-horizon sale outlet.
- **PB-01 (Medium)** - thinning below the target crop load has no yield
  effect: `harvestBlock` never scales yield by `cropLoadPct`; only
  overloading is penalized.
- **PB-02 (Low)** - the block establishment occupancy guard omits the
  intercrop, pasture and protected-structure checks that the fish-pond guard
  applies.
- **PB-03 (Low)** - the "bears within horizon" disclosure uses
  `yearsToBearing <= 1`, treating a block one year from bearing as in-horizon.
