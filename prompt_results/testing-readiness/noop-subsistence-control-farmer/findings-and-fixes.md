# Findings and fixes — no-op / subsistence control (re-audit)

Severity: **High** = documented control assertion false; **Medium** = observability/comparability gap; **Low** = hygiene. Prose fixes only; no source/test/config/`lat.md`/golden file changed.

## Open findings

### NP-1 (High) — invariants are not checked on every tick by default
`[[src/farmbench/engine/facade.ts#endPhase]]` (`:303–307`) uses `validate = options.validate ?? (run.validateAlways === true || phase === 'night')`, so only 365 of 1,460 no-op ticks invoke `assertStateInvariants`; docs imply all ticks. `[source-verified]`
**Fix:** default `validate:true` (measure against `PERFORMANCE_BUDGETS`) or expose `validate:'night'|'every'` with the default documented in `lat.md/simulation.md`; add a no-op probe asserting equal hashes for both policies.

### NP-2 (Medium) — deferred-upkeep debt has no `standard` NAV consumer
`[[src/farmbench/engine/upkeep.ts#assetDebtHaircutPct]]` has no caller in `[[src/farmbench/engine/scoring.ts#scoreFarmRun]]`; `[[src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight]]` (`:543`) gates deferred accrual on `realism_v1`. `[source-verified]`
**Fix:** wire the haircut into NAV machinery/structures with a scoring-policy hash bump and golden review, or scope `lat.md/machinery-labor.md` to realism-only; expose a read-only debt field on `get_upkeep`.

### NP-3 (Medium) — Night postings absent from the idle observation
`[[src/farmbench/engine/observe.ts#buildObservation]]` keys `activity.postings` to the current phase, so a morning-phase idle observation shows none after Night posted them. `[source-verified]`
**Fix:** include the most recent Night postings with their tick, or add `get_night_postings`; label conditional passes `not_applicable` in a settlement audit view.

### NP-4 (Medium) — no profitability floor; fixture is now current
`[[scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS]]` (`:21`) checks flag/sign consistency only; `docs/reference/scripted-year-baseline.json` seeds 1–3 are all unprofitable. `[source-verified]`, `[committed-artifact]`
**Fix:** after external fixed-cost/yield calibration add `profitCents > 0` on all fixed seeds; do not hand-edit the fixture.

### NP-5 (Low) — `readSnapshotStates` ascending order invites a wrong "latest" read
`[[src/farmbench/persistence/run-store.ts]]` (`:586`) uses `ORDER BY id LIMIT ?`; `{limit:1}` returns the opening snapshot. `[source-verified]`
**Fix:** add `order:'asc'|'desc'` or document `readLatestSnapshot` as authoritative.

## Now-fixed since the earlier pass
- Reference/golden fixture drift and missing grain-sale fix (F-01/F-02): **resolved** — fixture regenerated, driver hashes reproduce. `[committed-artifact]`

## What held
Exact 1,460-tick clock with reproducible hashes; canonical system order and exact-set guard; opening invariant/domain guard at `createRun`; shared `bankruptcyReason`; reproducible negative score; idle observation still exposes crew hints/opportunities; clean persistence close; provider-free operation.
