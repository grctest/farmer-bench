# Gate 9 - Settled and durable

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Ledger: `src/farmbench/engine/ledger.ts#postLedgerEntry` (balanced, monotonic ids); `#accountBalanceCents` derives cash; `#assertLedgerBalanced`.
- Once-only: `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`, `#postCappedLiabilityOnce`; care claims via `src/farmbench/engine/care.ts#careTaskClaimedThisTick`/`#careTaskClaimedThisDay`; upkeep via `src/farmbench/engine/finance-upkeep.ts#upkeepDeferredAccrualTickKey`.
- NAV: `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`.
- **Gap F-02-01 (High, repeat)**: because no notice or fine is created after rollover, nothing settles - an omission consequence is lost at the boundary.
- **Gap F-02-02 (Medium, repeat)**: accrual can stop early for the year; the posted amount is durable but incomplete.
- No duplicate fine or double care credit was found in the sampled paths.
