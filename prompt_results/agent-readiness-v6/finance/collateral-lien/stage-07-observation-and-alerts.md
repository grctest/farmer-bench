# Stage 7 — Observation and alerts — collateral and lien

Verdict: **Partial**. `get_lender_status` discloses pledged lots, lien release/payoff flags and next check day; residual ambiguity is LIEN-02 and the alias-schema gap LIEN-04. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Pledged collateral disclosed | source-verified | `finance.ts:1166-1175` (`pledgedCollateral`) | present |
| Payoff/release ids disclosed | source-verified | `payoffReadyIds`, `releasedLienIds` | present |
| Next covenant check day | source-verified | `nextCovenantCheckDay` | present |
| whatIf rate ambiguity | source-verified | `rateBps` at `:1219` | LIEN-02 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status` |
| Exact schema | read-only, lender aliases |
| Registration / availability | finance domain |
| Handler | reduces state into lender readout |
| Engine mutation | none |
| Scheduler/Night caller | observation refresh |
| Persisted state / invariants | applications/funds |
| Observation / alert | breach notices with enabling tool |
| Ledger / NAV settlement | read-only |
| Exact source symbols | `get_lender_status`, `lenderReadoutExtras` |
| Evidence class | source-verified |

## Findings raised here
LIEN-02, LIEN-04 (both recur here).
