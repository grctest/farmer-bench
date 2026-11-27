# Stage 12 — Economics, invariants and repeatability

**Verdict: Not verifiable (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `assertLedgerBalanced` | `src/farmbench/engine/ledger.ts` | source-verified |
| Lease installment invariant | `src/farmbench/engine/state/invariants.ts:1161-1188` | source-verified |
| NAV standing bucket / `scoreFarmRun` | `src/farmbench/engine/scoring.ts:424-429` | source-verified |
| `runTick` validates each phase | `src/farmbench/engine/tick.ts:80-105` | source-verified |

## Complete trace

- Ledger: all rent/clawback posts are double-entry and sequence-numbered.
- NAV: landlord standing and lease assets enter `scoreFarmRun` from persisted balances.
- Invariants run at commit boundaries via `assertStateInvariants`.
- No 365-day run, no second lease cycle, no economic result claimed.

## §3 specific checks

- Technical support: balanced postings, id guards and durable standing/lease fields are present in source.
- Economic viability: NOT VERIFIABLE; neither seed 1 nor the scripted reference proves landlord-relationship profitability.

## Findings raised here

- LD-01 (High)
