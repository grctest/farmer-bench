# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`F27-01`) |
| Observable/recoverable | Pass |
| Settled/durable | Partial (`F27-01` over-charge) |
| Repeatable/economical | **Not established** - no irrigated year executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| NAV includes water rights at a 0.7 forced haircut | `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | SV |
| Both NAV bases are returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: finance + labour/water passes.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

The water tech tree is technically broad, but the VRI charging defect undercuts the precision-water economics, and no fixed-seed irrigated season was executed. Profitability is unproven.
