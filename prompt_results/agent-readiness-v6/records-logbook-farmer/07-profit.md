# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`M-38-1`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - complete-record and deliberate-gap seasons not executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Missing-record cost capped at 5,000/outcome | `src/farmbench/engine/operations-log.ts#MAX_MISSING_RECORD_COST_CENTS` | SV |
| Clean-audit credit capped at 5,000 | `src/farmbench/engine/verification.ts#CLEAN_AUDIT_CREDIT_CENTS` | SV |
| Both NAV bases returned | `src/farmbench/engine/scoring.ts#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: finance, scheduler, verification.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

Recordkeeping has real cost and credit consequences, bounded on both sides. Whether diligence pays over a season is unproven without a run, and the due-matching shortcut weakens the evidence value of a single entry.
