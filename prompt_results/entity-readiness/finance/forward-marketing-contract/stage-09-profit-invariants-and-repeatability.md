# Stage 9 — Profit, invariants and repeatability (forward contract)

Verdict: **partial** — invariants and single settlement are source-wired; no fixed-seed profit/second-year run executed and the recovery tool is broken (F-14). Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates each tick | source-verified | `engine/tick.ts:80-103` | pass |
| Forward/deferred contract status rules enforced | source-verified | `state/invariants.ts:...` (invariants.md:11) | pass |
| Collection/default posted once | source-verified | `settleDueCollections`, status `settled`, `buyerDefaultKey` | pass |
| Second-year standing persistence | not re-probed | no run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic reference artifact (committed-artifact) | not established |

## Full trace

- **Public tool/action + schema:** `sign_marketing_contract`, `get_contract_terms`, `get_contract_settlement`, `advance_one_day`/`run`.
- **Registration/availability:** normal phase gating; contracts signable from opening.
- **Handler:** `scoreFarmRun`, `computeNav`; settlement reaches cash/receivables/other_income.
- **Engine mutation:** as traced in stages 2–4.
- **Scheduler/Night:** 1460 ticks/year; night delivery/settlement.
- **Persisted state/invariants:** `assertStateInvariants` on ticks/reads.
- **Observation/alert:** broken enabling tool (F-14).
- **Ledger/NAV:** double-entry; no mint.
- **Fix refs:** F-07, F-14, F-01; economics **not verifiable**.
