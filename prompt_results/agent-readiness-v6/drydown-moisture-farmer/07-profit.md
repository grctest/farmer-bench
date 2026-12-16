# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Pass (source) - fuel, shrink, dockage and spoilage are priced |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no wet/dry cycle executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Inventory and structures enter NAV | `src/farmbench/engine/scoring.ts#computeNav` | SV |
| Both NAV bases returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: market, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

The moisture mechanics are live and economically connected. Whether proper drying and aeration beat elevator dockage over a season is unproven without a run.
