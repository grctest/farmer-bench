# Stage 10 — Settlement, ledger and NAV

**Gate verdict:** Settled + durable = pass. **Stage: fully functional** for settlement mechanics (independent of whether the service is useful).

## Question

Does the 2,000¢ subscription/visit post once through `postLedgerEntry`, do cash and NAV reflect it at the same tick, does `scoreFarmRun` account for it, and does no second path recharge it?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Fee posts once via `postLedgerEntry` | Holds — per uncached call; balanced professional_fees/cash pair | `info-advice.ts#invoke:205-224`; `ledger.ts#postLedgerEntry:132-191` | source-verified |
| Subscription posts 18,000¢ once | Holds via `payCash`, guarded by `ALREADY_ACTIVE` | `info-economy.ts:436-448,474-478`; `info-common.ts#payCash:54-81` | source-verified |
| Cash from ledger at same tick | Holds — `cashCents: accountBalanceCents(ledger,'cash')` in returned state | `info-advice.ts:230-233`; `info-common.ts:76-79` | source-verified |
| NAV reflects cash | Holds — `computeNav` raw sums use `state.finance.cashCents` | `scoring.ts#collectRawSums:508`; `#computeNav:635-641`; `#scoreFarmRun:813` | source-verified |
| Ledger invariant | Holds — global balance plus cash==finance.cashCents checked by invariant hub | `ledger.ts#assertLedgerBalanced:214`; `invariants.ts:698-709` | source-verified |
| No second recharge path | Holds — grep shows only handler/postLedgerEntry/payCash; idempotency key dedupes identical calls | `dispatcher.ts:774-793`; `registry.ts#TOOL_BY_NAME:432-441` | source-verified |
| Persistence across tick/year | Holds structurally — state committed by dispatcher and re-validated on read | `dispatcher.ts:1459-1511`; `tick.ts#runTick:95-105`; `persistence/snapshot-storage.ts#writeSnapshotImpl` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | No amount argument on either paid tool | `info-advice.ts:48-53`; `info-economy.ts:405-412` | source-verified |
| Registration / availability | Single registrations, phase `*` | `info-advice.ts:46-51`; `info-economy.ts:407-410` | source-verified |
| Handler | Cost from `advisedVisitCostCents`/catalog `costCents`; balanced postings | `info-advice.ts:113-128,205-224`; `info-common.ts:54-81` | source-verified |
| Engine mutation | `ledger`, `finance.cashCents`, `adviceVisits`, `subscriptionRecords` | `info-advice.ts:226-252`; `info-economy.ts:479-490` | source-verified |
| Scheduler / Night caller | Night settlement does not re-charge advice; no advice receivable | `finance-system.ts#createFinanceSystem` (grep: no advice item) | source-verified |
| Persisted state / invariants | `assertStateInvariants` after every tick and on persisted read | `tick.ts:102-104`; `persistence/persisted-json.ts#parsePersistedState` | source-verified |
| Observation / alert | Fee visible in `data.costCents`/`publishedCostCents`; `get_subscriptions` shows records | `info-advice.ts:258-259`; `info-economy.ts:518-526` | source-verified |
| Ledger / NAV settlement | Postings stable across tick/year; NAV includes cash at par in both bases | `scoring.ts:508,656-704`; `ledger.ts:181-190` | source-verified |

## Findings

No settlement defect found. Note: this stage being sound does **not** make the service economically viable — see stage 12.

Runtime: **not re-probed**. Ledger/NAV arithmetic is source-verified; a persisted-run replay was not executed.
