# Stage 7 - Solvency

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`F34-02`) |
| Observable/recoverable | Pass |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - no tight-window cycle executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Bankruptcy reasons have a fixed order | `src/farmbench/engine/scoring.ts#bankruptcyReason` | SV |
| Insolvency status is published read-only | `#terminalSettlementPayout` via `get_insolvency_status`; `src/farmbench/engine/fsa.ts#insolvencyRecovery` | SV |
| Both NAV bases returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_nav_breakdown`, `get_insolvency_status`.
- Night: finance tail promotes the failure candidate.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason` authoritative.

## Assessment

The solvency machinery is live, but an unconsented draw can poison later years, and the two status tools do not agree on what-if shapes. Whether a disciplined borrowing plan stays solvent and profitable over 365 days is unproven without a run.
