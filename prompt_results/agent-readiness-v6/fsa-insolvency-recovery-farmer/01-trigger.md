# Stage 1 - Trigger

Insolvency is decided by one engine authority from persisted cash, debt and NAV conditions; no tool accepts a caller bankruptcy claim.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Authority | `get_insolvency_status` | `financeToolEntries` order 36.5, phase `*`, read-only | Read handler | `bankruptcyReason(state)` | Covenant Night increments `negativeCashDays`/`insolventDays` | `finance` counters | Status returns reason + settlement fields | - | `src/farmbench/engine/scoring.ts#bankruptcyReason`; `src/farmbench/tools/registry/finance.ts:1654-1700` | source-verified |
| Conditions | Same | Same | Same | Fixed order: `loan_default`, `payment_failure_cascade`, `insolvent` after three negative-NAV days, `persistent_negative_cash` after five days below -200,000c with debt at the operating line; null otherwise | `covenantsNight` | - | - | - | `src/farmbench/engine/scoring.ts#bankruptcyReason`; `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | source-verified |
| Debt-to-asset test | - | - | `isInsolvent(debt, assets, thresholdBps=2000)` | Rejects negative/non-finite inputs; 20% threshold | - | - | - | - | `src/farmbench/engine/fsa.ts#isInsolvent` | source-verified |
| No caller claim | Schema `get_insolvency_status` takes no arguments | - | - | - | - | - | - | - | `src/farmbench/tools/registry/finance.ts:1654-1664` | source-verified |

## Walk decision

- Insolvency is reached through documented cash and payable conditions, never a
  caller claim: **present**.
- Fully functional: **yes**.
