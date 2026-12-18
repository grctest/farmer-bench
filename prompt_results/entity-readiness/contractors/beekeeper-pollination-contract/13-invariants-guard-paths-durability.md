# Stage 13 - Invariants, guard paths and 365-day durability

**Gate (Settled/Durable/Repeatable):** `assertStateInvariants` holds after acceptance, after `runTick` and across the year boundary; over-capacity, duplicate-year, insufficient-colony and wrong-phase paths fail safely; a fixed-seed 365-day run using a contract reaches terminal state without harness faults or money minting.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Invariants include the contract | `assertStateInvariants` calls `assertApiaryContracts` (`src/farmbench/engine/state/invariants.ts:165`) and the foundation hub calls `assertApiarySeams` (`src/farmbench/engine/state/invariants-foundation.ts:42`) | source-verified |
| Invariants after every tick | `runTick` always runs the summary tier and the full hub by default (`src/farmbench/engine/tick.ts:102-119`) | source-verified |
| Invariants after acceptance | Dispatcher commits only handler-returned state and the facade/invariant sweep validates it; the accept path satisfies duplicate-id, live-colony, accepted-before-start and overlap checks by construction (`registry-apiary-contracts.ts:436-504`; `src/farmbench/engine/state/invariants-livestock.ts:763-868`) | source-verified |
| Accepted contract shape | Rejects empty id, duplicate id, bad year/day bounds, `endDay < startDay`, bad fee, empty/duplicate colony ids, `acceptedYearIndex > yearIndex`, same-year `acceptedDay >= startDay`, unknown status, settlement data on an accepted contract, and dead colony ids (`invariants-livestock.ts:769-821`) | source-verified |
| Settled contract shape | Re-derives `settlementCents` from `settlementKind`, `feeCentsPerHive`, `colonyIds`, `fulfilledColonies` and `feeFactor` and bounds `fulfilledColonies <= colonyIds.length` (`invariants-livestock.ts:822-847`) | source-verified |
| Same-year colony overlap | Pairwise check for overlapping windows sharing a colony (`invariants-livestock.ts:851-867`) | source-verified |
| Over-capacity path | `OVER_CAPACITY`, original state (`registry-apiary-contracts.ts:421-427`) | source-verified |
| Duplicate-year path | `DUPLICATE_YEAR`, original state (`registry-apiary-contracts.ts:380-392`, `:452-466`, `:542-551`) | source-verified |
| Insufficient-colony path | `NO_LIVING_COLONIES`, original state (`:436-451`) | source-verified |
| Wrong-phase path | `manage_bees` is `M/A/E`; the dispatcher phase gate refuses a Night call before the handler (`src/farmbench/tools/livestock/apiary.ts:40-52`; `src/farmbench/runner/dispatcher.ts` `invokeToolCore` phase gate) | source-verified |
| Year boundary | A contract settles only in its own year at `endDay` Night; winter loss at day 365 reconciles accepted contracts and refunds once (`src/farmbench/engine/bees.ts:1584-1655`, `:1890-1908`) | source-verified |
| Money conservation across replay | Deposit/refund/settlement once-keys (`src/farmbench/engine/apiary-booking-fee.ts:31-88`); ledger balance assertions (`src/farmbench/engine/ledger.ts:437-447`) | source-verified |
| Year-blind overlap accrual | `contractsWithOverlap` has no `yearIndex` check (`src/farmbench/engine/bees.ts:1559-1580`) | source-verified |
| Bounded contract history | No cap or pruning of `apiaryContracts`; settled contracts are retained forever (`src/farmbench/engine/state/invariants-livestock.ts:763-868`) | source-verified |
| 365-day fixed-seed run | Not executed: no dispatcher probe was authorised, and `bun test`/check chain were forbidden by the operator | not re-probed |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=accept_contract` / `cancel_contract` / `offers` / `inspect_contracts`.
- **Registration and availability predicate:** `manage_bees`, `M/A/E`, no state gate.
- **Handler:** `manageApiaryContracts`.
- **Engine mutation:** contract, seams, ledger, cash.
- **Scheduler/Night caller:** apiary tick (`src/farmbench/engine/bees.ts:1051-2048`); `runTick` invariant sweep.
- **Persisted state and invariants:** `apiaryContracts`, `apiarySeams`; `assertApiaryContracts`, `assertApiarySeams`, `assertStateInvariants`.
- **Observation/alert:** `inspect_contracts`; cancellation notice; no settlement notice.
- **Ledger/NAV settlement:** once-keyed legs; NAV via cash + apiary.
- **Exact source symbols:** `assertStateInvariants`, `assertApiaryContracts`, `assertApiarySeams`, `runTick`, `pollinationDepositOnceKey`, `pollinationDepositRefundOnceKey`, `pollinationSettlementOnceKey`.
- **Evidence class:** source-verified; the 365-day run is not re-probed.

## Assessment

**Partial.** The contract has real invariant coverage - shape, live colonies, accepted-before-start, same-year overlap, and settlement recomputation - and every named guard path returns the original state. Durability still has holes: overlap days accrue for a contract in a year it is not active (BEE-M1), settled contracts accumulate without bound (BEE-L4), and a next-year contract locks the apiary with no in-year cancel (BEE-H6). The decisive 365-day fixed-seed run was not executed under the operator constraints, so terminal-state, harness-fault and money-mint outcomes remain **not re-probed**.
