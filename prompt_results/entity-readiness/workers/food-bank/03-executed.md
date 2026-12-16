# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Replay-safe id | `deriveDonationTransferId` = `donation-<year>-<day>-<neighbour>-<sourceId>` (`community.ts:265`) | source-verified |
| Invariant caps seam | `assertFoodBankIntake` caps receipts at 10,000 and requires the published daily cap (`src/farmbench/engine/state/invariants-community.ts`; `lat.md/community-welfare.md`) | source-verified (documented) |
| No cash for produce gifts | donation is non-cash; only cash gifts post to `charity` (`lat.md/community-welfare.md`) | source-verified (documented) |

## Trace

- Persisted: `FoodBankIntakeState`
- Ledger: none for produce; `charity` for cash gifts
- Symbols: `deriveDonationTransferId`, `assertFoodBankIntake`
- Class: source-verified

## Assessment

Pass: a donation cannot mint cash.
