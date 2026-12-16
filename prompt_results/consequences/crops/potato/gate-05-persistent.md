# Gate 5 — Persistent (potato)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- The next-season plow obligation persists as `potato_plow_due` in field history and gates a paused follower plant (`src/farmbench/engine/field-history.ts:785`; `src/farmbench/engine/scheduler/carry-over.ts#plowObligationResumeDecision`).
- Rotation pressure, cure/cellar state, sample lots and receivables persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`field-history.ts:689`) has no `potato` entry; an unharvested potato year writes no unharvested marker (the plow marker applies to a harvested season).

Evidence: source-verified.
