# Stage 9 — Profit, invariants and repeatability (option position)

Verdict: **partial** — invariants and single-settlement are source-wired; no fixed-seed profit/second-year run executed. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates each tick | source-verified | `engine/tick.ts:80-103` | pass |
| Option state validated by dedicated invariant module | source-verified | `state/invariants-advanced-systems.ts` | pass |
| `optionSettlementCashFlowCents` posts once | source-verified | `financial-lifecycle.ts:93-131`, `advanced-systems.ts:890` | pass |
| Second-year position persistence | not re-probed | no run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic reference artifact (committed-artifact) | not established |

## Full trace

- **Public tool/action + schema:** `open_option`, `settle_option`, `get_options`, `advance_one_day`/`run`.
- **Registration/availability:** normal phase gating; option tools phase `*`.
- **Handler:** `scoreFarmRun`, `computeNav`; realized option cash lands in marketing/cash.
- **Engine mutation:** as traced in stages 2–4.
- **Scheduler/Night:** 1460 ticks/year; nightly mark + expiry settle.
- **Persisted state/invariants:** `assertStateInvariants` on ticks/reads.
- **Observation/alert:** partial (F-09).
- **Ledger/NAV:** double-entry; no mint on expiry.
- **Fix refs:** F-01, F-09; economics **not verifiable**.
