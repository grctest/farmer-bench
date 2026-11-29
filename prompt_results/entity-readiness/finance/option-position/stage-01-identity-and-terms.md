# Stage 1 — Identity and terms — option position

Verdict: **Functional**. Premium uses the catalog default volatility 20 and catalog floor, with a state-derived standing factor added at quote time. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Default volatility 20 and catalog floor | source-verified | `engine/options.ts:48-57,90,136-161` | present |
| Standing factor is state-derived | source-verified | `standingPriceFactor` (`options.ts:123-129`) | present |
| `get_options` exposes terms | source-verified | options registry | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_options`, `open_option` |
| Exact schema | `open_option` extra args include `floorPriceCentsPerUnit`; common aliases admitted |
| Registration / availability | `domain:'options'`, `phase:'*'` for reads |
| Handler | resolves catalog contract, derives underlying price from market state |
| Engine mutation | `openOptionPosition` stores premium with standing factor |
| Scheduler/Night caller | auto-settlement and margin calls in Night |
| Persisted state / invariants | `state.options.positions[]`; premium stored per unit |
| Observation / alert | `get_options`, option_expiry deadline with `enablingTool:'settle_option'` |
| Ledger / NAV settlement | premium posted once at open; settlement from persisted strike/premium |
| Exact source symbols | `optionPremiumCentsPerUnit`, `standingPriceFactor` |
| Evidence class | source-verified |

## Findings raised here
None. OP-04 (dead floor field) is raised at stage 3.
