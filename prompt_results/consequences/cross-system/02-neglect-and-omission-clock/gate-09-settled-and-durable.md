# Gate 09 — Settled and durable

Fine, repair, mortality and sale postings occur once and survive snapshots, replay and rollover.

## Trace tuple

- **Public tool/action and schema**: sale, repair, waste disposal, year close.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: handlers calling [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Engine mutation**: ledger postings and `finance.cashCents`.
- **Scheduler/Night caller**: `finance`, `scoring`.
- **Persisted state**: `LedgerState.postings` (`onceKey`, `POST-<n>` ids), obligations, `finance.cashCents`.
- **Observation/alert**: payables/deadlines.
- **Recovery action**: pay.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#scoreFarmRun]].
- **Exact source symbols**: [[src/farmbench/engine/waste-system.ts#wasteNightLiabilityAccrualCents]], `wasteChargeOnceKey` (`waste-system.ts:283`), [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Evidence class**: source-verified.

## Assessment

- Spill liability posts at most once per spill per year with a per-tick cap (`wasteLiabilityStamp` (`waste-system.ts:270`), used at `:562-575`), so a repeated Night pass cannot double-charge.
- Overdue notice-to-comply fines use `wasteChargeOnceKey('notice-fine', year:day)` so each day charges once.
- Waste inspection duties charge once per day/duty stamp.
- Repair and sale post through the balanced, once-keyed ledger; the invariant hub reconciles cash to the ledger.
- Mortality reduces head and herd value; NAV marks down the asset in the same fold.

Caveat: the missed-collection notice does not post at all (F5), so there is nothing to settle for that clock.

**Result: PASS with F5 caveat.**
