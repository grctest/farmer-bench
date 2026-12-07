# Stage 10 — Settlement, ledger and NAV

**Gate verdict: Fully functional** (source-verified) for single posting; scoring treatment partially verified.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Premium posts once | Pass | `premiumBilledYearIndex` guard (`finance/insurance-night.ts:66-74,102-113`). |
| Indemnity posts once | Pass | `settledYear` guard (`insurance-night.ts:147-154,340-366`). |
| Non-crop claim posts once | Pass | `settledKey` guard (`insurance.ts:1243-1260`). |
| Cash / NAV same tick | Pass | `applyEffects` / `accountBalanceCents` update cash with each posting (`insurance-night.ts:345-366`; `insurance.ts:875-878,1332-1335`). |
| Receivables counted by scoring | Not fully verified | Policy `settledCents` is persisted; the `scoreFarmRun` line was not traced.
| Persists across tick / year | Pass | Guards above; `coverageYearIndex` gates (`insurance-night.ts:147-154`). |
| No double payment | Pass | `settledYear` + `settledCents`. |

## Trace

- **Tool / schema:** claims post in handlers; crop indemnity posts in Night.
- **Handler:** `insurance.ts`; `insurance-night.ts`.
- **Engine mutation:** `settledYear`, `settledCents`, `premiumBilledYearIndex`.
- **Scheduler / Night:** fifth (premium) and seventh (settlement) in Night order
  (`insurance-night.ts:1-7`).
- **Persisted state / invariants:** settled amount/year validated
  (`invariants-insurance.ts:58,112-124`).
- **Observation / alert:** status tool.
- **Ledger / NAV:** `insurance`/`cash` premium; `cash`/`other_income` indemnity.
- **Source symbols:** `insuranceBillingNight`, `insuranceSettlementNight`,
  `postLedgerEntry`, `scoreFarmRun`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

Posting is once-per-policy-year. I did not independently trace the scoring
receivable line, so that row is marked unverified rather than claimed.
