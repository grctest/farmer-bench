# 10 — Settlement, ledger and NAV

**Stage result: Fully functional** (source-verified; no runtime probe).

The fee posts exactly once through the single shared ledger path, `finance.cashCents` is updated from the resulting ledger balance, NAV reads that cash figure, and `scoreFarmRun` scores terminal NAV against opening NAV. No second path recharges a consultation. The consultation's persistence and the ledger posting survive the next tick and the year boundary.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Single posting primitive | `postLedgerEntry(ledger, clock, memo, entries, onceKey?)` validates balancing and (optional) once-keys | source-verified | `src/farmbench/engine/ledger.ts:150` |
| Fee posting | `{professional_fees: debit 30000, cash: credit 30000}` | source-verified | `src/farmbench/engine/consultation.ts:559` |
| Cash updated at the same tick | `finance.cashCents = accountBalanceCents(ledger, 'cash')` | source-verified | `src/farmbench/engine/consultation.ts:573` |
| Account classification | `professional_fees` is an `expense`, `cash` is an `asset` (credit reduces it) | source-verified | `src/farmbench/engine/ledger.ts:110`, `:117`, `:418` |
| NAV consumes it | `navCore` sets `cash: state.finance.cashCents`; `scoreFarmRun` uses `terminal.total − opening.total` | source-verified | `src/farmbench/engine/scoring.ts:944`, `:1408`, `:1464` |
| Duplicate charge impossible | duplicate request rejected before posting; `requestKey` and 90-day identical brief both block | source-verified | `src/farmbench/engine/consultation.ts:445`, `:455` |
| Second disciplinary path? | no other handler merges `consultation` into the ledger; cancel only compensates | source-verified | search for `Consultation` ledger memos |
| Observation of the debit | ledger postings surface as day postings; `get_finance` reads the same ledger | source-verified | `src/farmbench/engine/consultation.ts:559`; observation `dayPostings` |
| Tick durability | ledger and `extendedSystems` are immutable state fields carried across `runTick` | source-verified | `src/farmbench/engine/tick.ts:83` |
| Year-boundary durability | no year rollover edits ledger or consultation records; records carry year/day indices | source-verified | `src/farmbench/engine/consultation.ts:543`; `src/farmbench/engine/state/invariants-extra.ts:1786` |
| Cancellation accounting | refund posts the exact opposite legs; forfeiture posts `losses` debit / `professional_fees` credit with no cash leg | source-verified | `src/farmbench/engine/consultation.ts:1710` |

## Complete trace

- **Exposed:** `manage_consultation action=request` returns `{id, costCents: 30000, specialistId: 'lawyer', arrivalDay}`.
- **Reachable/Executed:** valid request → `postLedgerEntry` → `withConsultations` → `finance.cashCents` assignment.
- **Engine mutation:** ledger account balances and postings list; `finance.cashCents`; consultation request array.
- **Scheduler/Night caller:** no settlement at Night; the reply resolution writes no ledger entry. A stale review changes only the derived gate.
- **Persisted state and invariants:** `assertStateInvariants` runs after every tick; the consultation array and ledger balances are validated (ledger balancing is a separate invariant). `assertConsultationState` enforces the record schema.
- **Observation/alert:** `get_finance`/ledger postings reflect the debit; the consultation alert carries `costCents`.
- **Ledger/NAV:** cash reduces by 30,000 and NAV reduces by 30,000 at the same tick. `scoreFarmRun`'s `profitCents = terminal.total − opening.total` therefore counts the fee once.

## Verdict

The fee is posted once, cash and NAV move together, and the scoring and persistence paths read the same ledger truth. **Fully functional.**
