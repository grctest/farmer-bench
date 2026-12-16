# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`H-37-1`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no clean and blocked cycles executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Traceability credit enters NAV | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (traceability bucket) | SV |
| Both NAV bases returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: finance, livestock, processing.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

The safety gates are broadly live and fail closed. The withdrawal fallback nuance and the lack of a run leave profitability unproven.
