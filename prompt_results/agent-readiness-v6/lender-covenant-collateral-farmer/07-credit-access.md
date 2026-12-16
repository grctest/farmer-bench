# Stage 7 - Credit access

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Effective | Partial (`LEND-01`) |
| Observable/recoverable | Partial |
| Settled/durable | Pass (source) |
| Repeatable/economical | **Not established** - clean/breached/denied seasons not executed |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Borrowing base from eligible collateral | `src/farmbench/engine/lender.ts#borrowingBaseFromState` | SV |
| NAV reconciliation is asserted | `src/farmbench/engine/scoring.ts#assertNavBreakdownReconciles` | SV |
| Both NAV bases returned | `#scoreFarmRun` | SV |
| Reference year is unprofitable on all published seeds | `docs/reference/scripted-year-baseline.json` (via `lat.md/validity-evidence.md#Baselines`) | CA |

## Trace

- Terminal reads: `get_lender_status`, `get_credit_status`, `get_nav_breakdown`.
- Night: lending tail.
- Persisted state: full `FarmState`.
- NAV: holding/forced.
- Bankruptcy: `#bankruptcyReason`.

## Assessment

The lender-relations mechanics are broad and state-derived. The permanent breach marker is the one defect that can turn a single decision into a multi-year access loss, so the persona is not fully bankable; profitability is unproven without a run.
