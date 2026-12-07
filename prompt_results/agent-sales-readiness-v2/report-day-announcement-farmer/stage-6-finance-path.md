# Stage 6 — Finance path

Gate: **Partially functional**.

Does `createFinanceSystem` settle the announcement-driven price change into a
real cash or receivable effect?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | none; finance Night pass |
| Handler | `createFinanceSystem` (`finance-system.ts:142-208`) |
| Engine mutation | `advanceMarketRhythmNight` changes prices only (`finance-system.ts:199`) |
| Scheduler/Night caller | Night phase only (`finance-system.ts:152-154`) |
| Persisted state | market prices + report marker |
| Observation/alert | report notices |
| Ledger/NAV settlement | **none** for the report step itself |
| Source symbol | `src/farmbench/engine/finance-system.ts#createFinanceSystem` |
| Evidence | source-verified |

## Trace

`createFinanceSystem` advances the rhythm and then does ordinary Night finance
work; it does not post any ledger entry for the report step. The price change
becomes cash only if the agent later sells through `sell_spot` / limit fills.
That is economically reasonable (a price is not cash), but it means there is no
automatic "announcement-driven receivable" and the prompt's premise that the
finance system settles the announcement should be read as indirect.
