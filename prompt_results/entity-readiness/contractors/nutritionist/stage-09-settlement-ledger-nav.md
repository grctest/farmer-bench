# Stage 9 - Settlement and ledger/NAV

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consult fee posts once | one `professional_fees` debit / cash credit | source-verified: `src/farmbench/engine/consultation.ts:452-475` |
| No second charge at reply | `advanceConsultationNight` posts nothing | source-verified: `consultation.ts:527-722` |
| Ration change posts its own feed cost once | `applyNutritionistAdvice` consumes inventory value (no cash ledger entry) and transfers it to the herd feed reserve | source-verified: `consultation.ts:930-990` |
| NAV conservation of the ration transfer | inventory value falls by `feedValueCents`; `feedReserveValueCents` rises by the same, and scoring counts both in the inventory bucket | source-verified: `consultation.ts:936-990`; `src/farmbench/engine/scoring.ts:805-813` |
| NAV counts the consult fee | cash falls by the fee; `computeNav` sums cash | source-verified: `scoring.ts:800-890,1063-1069` |
| Record/reply/expense durable | consultation records persisted and invariant-checked | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |

## Notes

- The ration transfer is value-neutral on NAV; it is not a mint. The consult fee is the only new expense.
- No seeded run was performed, so the NAV arithmetic is source-derived.
