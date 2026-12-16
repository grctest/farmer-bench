# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`V35-02`, `F35-02`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no contract/option cycle executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Receivables and margin are NAV inputs | `#computeNav` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: market, finance.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Price-locking is technically supported and caller-priced terms are clamped. The hedge constraint and buyer-default path are incomplete, so the persona's advertised discipline is only partly enforceable. Profitability is unproven without a run.
