# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Service/assist/neonatal costs | pass | semen, vet/section fees, colostrum/minerals post to ledger | source-verified |
| Surviving head | pass | conception, gestation loss, dystocia, mortality, colostrum cover all change head | source-verified |
| Growth and sale receipts | pass | `weightAtAgeKg`, sale gate, catalog prices | source-verified |
| Herd NAV / forced liquidation | pass | `weanedHerdNavCents`, `livestockNavValueCents`, `scoreFarmRun` | source-verified |
| Second cycle | pass | year-indexed breeding and birth stamps; rebreeding wait | source-verified |
| Cohort/individual consistency | partial | aggregate tick adds head, detail tick mints individual newborns (`livestock-detail-tick.ts:450-500`); consistency is invariant-checked | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Managed vs neglected | not established | requires a fixed-seed run pair | not verifiable |

## Trace

- Cash/NAV: service fees, assist fees, feed/minerals, sale receipts, herd value.
- Invariants: `assertStateInvariants`, `assertLivestock` (`invariants-livestock.ts`).
- Symbols: `scoreFarmRun`, `livestockNavValueCents`.

## Notes

The chain is economically connected end to end in source, but no run establishes that a managed herd out-earns a neglected one. One seed would not establish persona profitability.
