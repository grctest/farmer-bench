# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`N29-R1`, `V29-04`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no nitrogen-focused season executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| NAV includes soil-quality adjustments | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | SV |
| Both NAV bases returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: agronomy, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

The nutrient physics is live, but the two guidance discrepancies mean an agent cannot fully reconcile advice with the rate actually applied, and the fall-plan path is unreachable. Profitability is unproven without a run.
