# Stage 8 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`H-36-1`, `H-36-2`, `F36-02`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no second changeover cycle executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: finance, compliance, agronomy.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Hygiene mechanics exist and feed efficacy and compliance, but the two trust holes let an agent obtain coverage and stock without the real-world basis, so the economics of doing it properly are skewed. Profitability is unproven without a run.
