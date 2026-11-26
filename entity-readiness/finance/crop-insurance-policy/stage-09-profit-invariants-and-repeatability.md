# Stage 9 — Profit, invariants and repeatability (crop insurance)

Verdict: **partial** — invariants and once-only settlement are source-wired; no fixed-seed profit/second-year run executed. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `runTick` validates state each tick | source-verified | `engine/tick.ts:80-103` | pass |
| Indemnity/premium post balanced entries | source-verified | `insurance-night.ts:79-100,309-330` | pass |
| `settledYear` survives tick/year boundary | source-verified | `InsurancePolicy.settledYear`, `insurance-night.ts:137` | pass |
| Second-year policy persistence | not re-probed | no run executed | unverified |
| Entity-specific 365-day profitability | not re-probed | generic reference artifact (committed-artifact) | not established |

## Full trace

- **Public tool/action + schema:** `enroll_insurance`, `get_insurance_status`, `advance_one_day`/`run`.
- **Registration/availability:** normal phase gating; insurance deadline day 15 reachable from opening.
- **Handler:** `scoreFarmRun`, `computeNav`; indemnity lands in `other_income`.
- **Engine mutation:** policy state + ledger postings as traced.
- **Scheduler/Night:** 1460 ticks/year; day-200 billing, day-365 settlement.
- **Persisted state/invariants:** `assertStateInvariants` on validated ticks/reads.
- **Observation/alert:** deadlines and holds disclosed.
- **Ledger/NAV:** cash and `other_income` settlement; scoring reads cash.
- **Fix refs:** F-01 (schema only); economics intentionally **not verifiable**.
