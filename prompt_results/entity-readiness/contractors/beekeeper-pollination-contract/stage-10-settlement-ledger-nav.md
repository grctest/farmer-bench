# Stage 10 — Settlement, ledger and NAV

**Gate verdict: Partially functional** (BK-2: settled fee is not `fee × hiveCount`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Settles once at `endDay` Night | Pass | `status accepted`, same year, `day >= endDay`, phase night (`bees.ts:1564-1572`); settled status persisted (`1694-1726,1870`). |
| Posts exactly `fee × hiveCount` | Fail | Deposit at accept = `fee × colonies × 0.25` (`registry-apiary-contracts.ts:438-440`); Night posts `max(0, settlement − deposit)` where `settlement = fee × fulfilledColonies × feeFactor` (`bees.ts:1650-1682,1739-1776`). |
| Risk string prices the fee | Pass (contrary to the old caveat) | `settlementRiskFactor` (`bees.ts:1641-1643,466-483`). |
| Cash / NAV reflect once | Pass | Ledger posts at accept and settlement; cash recomputed from ledger (`bees.ts:1864-1869`). |
| Persists across tick / year boundary | Pass | `yearIndex` may be `current+1`; settlement waits for the contract year; invariant `acceptedYearIndex <= yearIndex` (`invariants-livestock.ts:543-545`). |
| Scoring counts contract / hive assets | Partially verified | Ledger accounts (`custom_work`, `apiary`) are present (`ledger.ts`); `scoreFarmRun` net-worth path was not traced line by line. |

## Trace

- **Tool / schema:** `accept_contract` (deposit) → apiary Night system (balance).
- **Handler / engine:** `postLedgerEntry` at accept and at settlement.
- **Scheduler / Night:** `createApiarySystem` (`bees.ts:970-1874`).
- **Persisted state / invariants:** settled contract requires
  `settlementCents === round(fee × fulfilled × feeFactor)` for delivery or
  `round(fee × colonies × share)` for booking (`invariants-livestock.ts:569-604`).
- **Observation / alert:** settlement note/delivery basis (`bees.py` equivalent
  `bees.ts:1683-1725`).
- **Ledger / NAV:** deposit debit cash / credit `custom_work`; settlement debit
  cash / credit `custom_work`.
- **Source symbols:** `postLedgerEntry`, `pollinationSettlementRiskFactor`,
  `assertApiaryContracts`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

The invariant validates the contract's own settlement field, not that the
agent received the quoted per-hive fee. An agent budgeting `fee × hiveCount`
can be paid materially less (forage floor 0.4, coverage, fallout). The 25%
booking amount is posted at acceptance as a `cash` debit / `custom_work` credit
(`registry-apiary-contracts.ts:490-509`); a cash debit increases the asset
(`ledger.ts:371-373`), so it is an advance received. `nightPayable` floors at
zero (`bees.ts:1673-1676`), so when the priced settlement is below the advance
the excess is never reconciled and the invariant (`invariants-livestock.ts:579-604`)
never sees it.
