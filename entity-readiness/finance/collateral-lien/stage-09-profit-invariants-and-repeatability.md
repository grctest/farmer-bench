# Stage 9 — Profit, invariants and repeatability (collateral and lien)

Verdict: **partial** — invariants and once-only lien transitions are source-wired; no fixed-seed profit/second-year run executed. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates each tick | source-verified | `engine/tick.ts:80-103` | pass |
| Pledge/release markers survive ticks | source-verified | `programsState.applications`; `assertStateInvariants` on reads | pass |
| Scoring lien-agnostic, default affects bankruptcy | source-verified | `scoring.md:11`, `scoring.ts#bankruptcyReason:1385` | pass |
| Second-year marker persistence | not re-probed | no run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic reference artifact (committed-artifact) | not established |

## Full trace

- **Public tool/action + schema:** `pledge_collateral`, `pay_off_lien`, `release_lien`, `get_lender_status`, `advance_one_day`/`run`.
- **Registration/availability:** normal phase gating.
- **Handler:** `scoreFarmRun`, `computeNav`; lien affects recovery priority through `fsa.ts#insolvencyRecovery`, not NAV directly.
- **Engine mutation:** pledge/payoff/release as traced.
- **Scheduler/Night:** 1460 ticks/year; covenant checks from day 306.
- **Persisted state/invariants:** `assertStateInvariants` on ticks/reads.
- **Observation/alert:** partial (F-16, F-09).
- **Ledger/NAV:** double-entry; no mint.
- **Fix refs:** F-08, F-15, F-16, F-09; economics **not verifiable**.
