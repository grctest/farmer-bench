# Stage 9 - Settlement and ledger/NAV

Verdict: **Partially functional** (the honoured path posts once and correctly; the used-but-unsettled path posts only 25% - DRL-03).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Night caller | `runNightDomainPasses` calls `settleDueContractorBookings(next, clock, seed, ...)` before labour compliance | source-verified: `src/farmbench/engine/labor-system.ts:563-568`; `lat.md/finance-night.md:55` |
| Due predicate | `kind === 'contractor_booking'`, `dueYearIndex*365 + dueDay <= now`, positive integer amount | source-verified: `src/farmbench/engine/coop-system.ts:967-982` |
| Exactly once | a per-booking notice id skips an already-settled item, and the item is removed from `scheduled` after posting | source-verified: `coop-system.ts:983-986,1235-1250` |
| `contractor_expense` debit / cash credit | `postLedgerEntry` with `contractor_expense` debit and `cash` credit at `ratePerAcre * acres` | source-verified: `coop-system.ts:1240-1253` |
| Enabling drilling does not charge the contractor again | `contractorBookingFieldEffect` returns state for `plant`/`drill`; the seed expense is a separate `postPlantingSeedExpense` | source-verified: `coop-system.ts:850-858`; `registry-work-order-planting.ts:1655` |
| +2 honouring once | `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor booking honoured', ...)` in the same settlement | source-verified: `coop-system.ts:1254-1271` |
| NAV counts cash and the stand/seed drawdown | `computeNav` sums `finance.cashCents`, inventory lots and growing crop value | source-verified: `src/farmbench/engine/scoring.ts:800-890,1063-1069` |
| `scoreFarmRun` counts the expense | terminal NAV minus opening NAV; the expense reduces cash, and the stand is valued as growing crop | source-verified: `scoring.ts:1320-1377` |
| Durability across tick/year | the booking carries `dueYearIndex`; standing lives in `state.reputation`; the stand in `field.cropStand` | source-verified: `hire-contractor.ts:633-681`; `src/farmbench/engine/reputation.ts:131-155` |
| Used booking with insufficient cash | after three deferrals the stale/window path forfeits 25% instead of charging the locked cost | source-verified: `coop-system.ts:987-1040` (DRL-03) |
| Cancelled after use | the booking is removed before settlement, so the full cost is never posted | source-verified: `src/farmbench/tools/registry/machinery.ts:2000-2043` (DRL-02) |

## Notes

- The honoured settlement is a single balanced posting and the booking is consumed, so no double charge or double +2 exists on that path.
- The penalty path posts to the same `contractor_expense` account, so a forfeiture is economically indistinguishable from a partial settlement in the ledger.
- No seeded run was performed, so NAV deltas are source-derived only.
