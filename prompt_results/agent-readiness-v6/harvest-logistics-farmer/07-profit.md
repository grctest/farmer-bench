# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial - crews and costs live; carts and straw inert |
| Observable/recoverable | Partial |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no second harvest cycle executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Both NAV bases returned | `src/farmbench/engine/scoring#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: scheduler, machinery, labour, market.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Half of the coordination levers (crew, costs) are live and half (carts, straw) are records only, so the persona cannot realise its full edge. Profitability is unproven without a run.
