# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Pass (source) - date, crusting, frost, heat and coverage change outcomes |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no timing-focused season executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Terminal score folds both NAV bases | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Planting-date slopes are bounded fractions of yield | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: agronomy, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

The timing mechanics are live and consequential in source. Whether an optimal-window strategy out-earns its replant and insurance costs is not established; no run was executed.
