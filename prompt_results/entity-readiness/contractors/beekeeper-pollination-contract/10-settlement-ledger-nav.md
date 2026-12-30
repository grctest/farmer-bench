# 10 — Settlement, ledger and NAV

## Scope

Accepted contract posts one fee = `feeCentsPerHive × hiveCount` through the ledger; cash and NAV reflect it once; the recorded settlement risk string is the one actually earned; persistence across `runTick` and the year boundary; scoring counts the contract and hive assets correctly.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Settlement caller | `src/farmbench/engine/bees.ts#createApiarySystem` (Night, `completedClock.day >= contract.endDay`, `yearIndex` match, `contract.status === 'accepted'`) | source-verified |
| System in tick order | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`apiary` between `livestock` and `aquaculture`) | source-verified |
| Settlement fields | `fulfilledColonies`, `settlementCents`, `settlementKind`, `feeFactor`, `settlementRiskFactor`, `pollinationDelivered`, `deliveryBasis` | source-verified |
| Settlement pricing basis | `pollinationDeliveredRiskFactor` (bloom overlap / stand flowering days) | source-verified |
| Internal short-circuit | `internalService` → `nightPayableCents = 0`; no `pollinationSettlements` entry | source-verified |
| Ledger posting (unreachable via tool) | `postOnceKeyedLedgerEntry` with `pollinationSettlementOnceKey(contractId, yearIndex)`; income → debit cash/credit custom_work, expense → debit contractor_expense/credit cash | source-verified |
| Contract once-key | `src/farmbench/engine/apiary-booking-fee.ts#pollinationSettlementOnceKey` | source-verified |
| Hive NAV | `src/farmbench/engine/scoring.ts` ~900: `state.apiary.reduce(... + colony.valueCents)` | source-verified |
| Contract in scoring | `scoreFarmRun` does not read `apiaryContracts`; no contract asset/liability | source-verified |
| Observation persistence | `observe-views.ts` 6862–6970 exposes contract fields plus countdown/settlement notice | source-verified |
| Prune history | settled contracts older than `HARVEST_SUMMARY_RETENTION_YEARS` pruned; once-keys remain in ledger | source-verified |
| Persistence | contract is plain JSON in `FarmState`; `assertApiaryContracts` validates after tick/year boundary | source-verified |

## Trace

At Night on/after `endDay` for the contract's `yearIndex`, `createApiarySystem` marks the contract `settled`, computes `bloomOverlapDays`/`standFloweringDays` (accrued per tick while flowering), derives `settlementRiskFactor` from their ratio, and `settlementCents` from the fee. Because `internalService` is true for every reachable contract, no ledger leg executes; `pollinationRevenueCents` and `pollinationCostCents` remain 0 and `finance.cashCents` unchanged. If a non-internal contract were present, the once-keyed posting would move cash once. Hive value is counted in NAV via `state.apiary[].valueCents`; the contract record itself carries no NAV.

## Verdict

**Partially functional.** Settlement of the contract record (delivery evidence, risk factor, pruning) persists across ticks and years; but the reachable flow posts no fee, so the cash/ledger settlement leg advertised by the prompt cannot occur.

## Findings

- **F-01 (High)** — no ledger settlement reachable via public tools.
- **F-03 (Medium)** — the offered risk label is not the settlement price; mismatch note always fires for labelled contracts.
