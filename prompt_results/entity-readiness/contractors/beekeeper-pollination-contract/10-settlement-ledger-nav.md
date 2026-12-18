# Stage 10 - Settlement, ledger and NAV

**Gate (Settled/Durable):** an accepted contract posts one fee = `feeCentsPerHive x hiveCount` through the ledger, cash and NAV reflect it once, the settlement risk string recorded is the one actually earned, and the state persists across `runTick` and the year boundary while scoring counts the contract and hive assets correctly.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Settlement runs at `endDay` Night only | `status === 'accepted' && yearIndex === completedClock.yearIndex && day >= endDay && phase === 'night'` (`src/farmbench/engine/bees.ts:1703-1711`) | source-verified |
| Delivered fee is not `fee x hiveCount` | `settlementCents = round(feeCentsPerHive * fulfilledColonies * feeFactor)` (`src/farmbench/engine/bees.ts:1800-1804`) | source-verified |
| The nominal fee is never fully paid | `feeFactor = (1 - feeDockShare) * forageScale * coverage * settlementRiskFactor` with every term <= 1 and the risk term fixed at 0.85 for accepted field offers (`src/farmbench/engine/bees.ts:1783-1787`), so settlement <= 0.85 x fee x fulfilled <= 0.85 x fee x hiveCount | source-verified |
| Booking fallback is 25% | `round(fee x colonyIds.length x 0.25)` when no colony delivers (`src/farmbench/engine/bees.ts:1805-1809`; `src/farmbench/engine/apiary-booking-fee.ts:4`) | source-verified |
| Deposit is 25% at acceptance | `feeDepositCents = round(fee x colonyIds.length x 0.25)` posted as cash debit / `custom_work` credit (`registry-apiary-contracts.ts:467-540`) | source-verified |
| Every cash leg posts once | `pollinationDepositOnceKey`, `pollinationDepositRefundOnceKey`, `pollinationSettlementOnceKey` (`src/farmbench/engine/apiary-booking-fee.ts:31-88`); the posted deposit is read back from the journal (`:52-66`) | source-verified |
| Ledger stays balanced and cash is ledger-derived | `postLedgerEntry` / `postOnceKeyedLedgerEntry` validate balance (`src/farmbench/engine/ledger.ts:150-213`); acceptance and settlement set `finance.cashCents = accountBalanceCents(ledger,'cash')` (`registry-apiary-contracts.ts:559-563`; `src/farmbench/engine/bees.ts:2033-2041`) | source-verified |
| Direction determines income vs expense | `rentedOut = direction === 'rent-out'` -> `pollinationRevenue`; otherwise `pollinationCost` (`src/farmbench/engine/bees.ts:1819-1824`); the accept handler always writes `rent-out` (`registry-apiary-contracts.ts:491`) and no code writes `rent-in` | source-verified |
| Risk string recorded is the earned one | The contract keeps the offer-time `settlementRisk`; `settlementRiskFactor` prices that label; a mismatch only adds `settlementNote` (`src/farmbench/engine/bees.ts:1780-1782`, `:1841-1875`) | source-verified |
| Settlement persists across `runTick` | The apiary system returns `apiaryContracts: contractsAfterLoss` with settled status (`src/farmbench/engine/bees.ts:1900-2045`); `runTick` asserts invariants after every tick (`src/farmbench/engine/tick.ts:102-119`) | source-verified |
| Year boundary | Settlement requires the contract year to equal the completed clock year; a contract for a later year survives the boundary, and winter loss may cancel it with a refund (`src/farmbench/engine/bees.ts:984-1049`, `:1890-1908`) | source-verified |
| NAV counting | `computeNav` includes cash and apiary `valueCents` (`src/farmbench/engine/scoring.ts:805-808`, `:838-857`); `scoreFarmRun` scores the NAV delta (`:1291-1367`) | source-verified |
| No contract receivable/liability | Accepted contracts contribute no NAV line; only the cash deposit does. The unposted balance of an accepted contract is not a receivable and the deposit is not deferred income | source-verified |
| Persisted settlement can differ from cash actually paid | When delivery settlement < deposit, `nightPayable = 0` but `settlementCents` records the smaller delivery figure with no clawback (`src/farmbench/engine/bees.ts:1800-1818`, `:1844-1876`) | source-verified |
| Settlement notice | None is emitted; only `APIARY_CONTRACT_CANCELLED` exists for loss reconciliation (`src/farmbench/engine/bees.ts:1035-1045`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=accept_contract` / `cancel_contract`; settlement is engine-only.
- **Registration and availability predicate:** `manage_bees`, `M/A/E`; apiary tick in every phase.
- **Handler:** `manageApiaryContracts` for the deposit; `createApiarySystem` for the final settlement.
- **Engine mutation:** ledger postings and `finance.cashCents`; contract settlement fields.
- **Scheduler/Night caller:** apiary tick, Night phase, after agronomy (`src/farmbench/engine/tick.ts:26-43`).
- **Persisted state and invariants:** `apiaryContracts[].status/settlementCents/settlementKind/feeFactor/depositAppliedCents`; `settlementCents` is re-derived by `assertApiaryContracts` from kind and factor (`src/farmbench/engine/state/invariants-livestock.ts:822-847`).
- **Observation/alert:** settlement fields on the contract (`inspect_contracts`) and per-colony `deliveryBasis`; no notice.
- **Ledger/NAV settlement:** deposit, final income/expense leg, apiary asset value; NAV via cash + apiary.
- **Exact source symbols:** `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `hasLedgerOnceKey`, `pollinationSettlementOnceKey`, `pollinationDepositOnceKey`, `accountBalanceCents`, `computeNav`, `scoreFarmRun`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The cash legs are once-keyed, balanced and ledger-derived, so replay cannot double-post; contracts persist and settle at the right phase, and apiary assets enter NAV. But the settlement does not match the contract the agent signed: the nominal `fee x hiveCount` is structurally unreachable (at most 85%), the risk string that prices it is the offer-time projection rather than the earned basis, and the persisted `settlementCents` can understate the cash actually retained through the deposit. The direction is also rent-out, so the farm is credited income rather than charged the pollination cost. See BEE-H5, BEE-C1 and BEE-M11.
