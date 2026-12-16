# Stage 7 - Profit

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`F26-03`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no service year executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| NAV folds cash, inventory, machinery, structures | `src/farmbench/engine/scoring.ts#computeNav` | SV |
| Both bases are always returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_financial_report`.
- Night: finance + machinery + labour passes.
- Persisted state: full `FarmState`.
- NAV: holding and forced bases.
- Bankruptcy: `#bankruptcyReason` is authoritative.

## Assessment

Technical support for a service business is broad, but caller-declared job outcomes make the revenue side gameable and the true cost of delivering a job (machine hours, fuel, wear) only partially bound. Economics are unproven without a fixed-seed run.
