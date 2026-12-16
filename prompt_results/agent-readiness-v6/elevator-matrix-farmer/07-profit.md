# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Pass (source) - net-of-haul choice, dockage and penalties move cash |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no delivery season executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Grade discount is rate-based at settlement | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` | SV |
| Freight is provisional per km | `src/farmbench/engine/elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM` | SV |
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: market, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Destination choice is live and priced, but the split receiving-capacity arithmetic weakens auditability and the economics of hauling versus net price are unproven without a run.
