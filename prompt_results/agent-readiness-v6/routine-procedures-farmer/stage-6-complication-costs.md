# Stage 6 — Complication costs (partially functional)

Complications post a second balanced ledger entry, add a treatment with a 56-tick withdrawal, cut health by 5 points and record a due day — but the due day never becomes an alert and repeated same-day work is guarded only at the handler.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | complication returned in `OK.data` and stored on record |
| Reachable | Pass | source-verified | `context?.seed ?? 'farmbench'` |
| Executed | Pass | source-verified | `applyRoutineProcedure` :200 |
| Effective | Pass | source-verified | `complicationCostCents = max(1, round(costCents*0.5))`; `healthPct` −5; withdrawal 56 ticks |
| Observable | Fail | source-verified | `followUpDueDay` has no consumer (repo-wide search) |
| Settled | Pass | source-verified | second `postLedgerEntry` debit veterinary / credit cash; cash recomputed |
| Repeatable | Partial | source-verified | handler idempotency key `{action,yearIndex,day}`; engine record id collides only if engine called directly twice |

## Trace

Seeded draw uses the `husbandry.routine` stream with index `kept.length+1`, so a later distinct action in the same night shifts the draw index — deterministic but order-dependent. Complication adds `complicationCostCents`, `withdrawalTicks`, `followUpDueDay = clock.day + 14` on the record, and a `recordTreatment` row. The 20-record cap keeps history bounded. `assertExpansionState`/`invariants-extra.ts:516` enforce the cap.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Extra cash posting on complication | source-verified | `routine-husbandry.ts:~275` |
| 56-tick withdrawal shared | source-verified | `COMPLICATION_WITHDRAWAL_DAYS` :172, `recordTreatment` :255 |
| No follow-up alert | source-verified | `followUpDueDay` only at :19,:268 |

Finding: RP-02. No runtime probe.
