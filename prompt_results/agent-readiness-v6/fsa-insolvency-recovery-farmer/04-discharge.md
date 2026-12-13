# Stage 4 - Discharge

`debtDischarge` clamps remaining debt to zero and is consumed once inside the recovery walk. The discharged amount is never posted to the ledger, so the journal keeps the debt after the terminal computation (FSA-03).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Discharge math | `get_insolvency_status` (advisory) | Order 36.5 | `debtDischarge` | `discharged = min(owed, recovered)`; `remaining = owed - discharged`; rejects negative/non-finite | - | Pure | Status publishes `dischargedCents`, `remainingDebtCents` | - | `src/farmbench/engine/fsa.ts#debtDischarge` | source-verified |
| Once | Same | Same | `insolvencyRecovery` | Each asset bucket is applied once to the running remaining debt | - | - | - | - | `src/farmbench/engine/fsa.ts#insolvencyRecovery:273-280` | source-verified |
| Ledger posting | none | - | `terminalSettlementPosting` | Posts only the payout (cash / capital_gains); no debt-writing entry | End of season | Manifest only | - | Debt balances unchanged in the run ledger | `src/farmbench/season/attempt.ts#terminalSettlementPosting:165-180` | source-verified |
| Invariants | `assertStateInvariants` | Engine state check | - | Validates ledger balance; a terminal computation outside the ledger cannot break it | - | - | - | - | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Walk decision

- `debtDischarge` clears eligible debt once and the ledger balances: the
  arithmetic clears once and the ledger stays balanced, but the discharge is
  never journalized, so "the ledger balances" is true only because nothing was
  posted.
- Fully functional: **partially** (FSA-03).
