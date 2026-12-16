# Gate 5 — Persistent (sugar_beet)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- The plow obligation persists as `sugar_beet_plow_due` in field history and gates a paused follower plant (`src/farmbench/engine/field-history.ts:786`; `src/farmbench/engine/scheduler/carry-over.ts#plowObligationResumeDecision`).
- Rotation pressure, clamp state, sample lots and receivables persist.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`field-history.ts:689`) has no `sugar_beet` entry; an unharvested beet year writes no unharvested marker (the plow marker applies to a harvested season).

Evidence: source-verified.
