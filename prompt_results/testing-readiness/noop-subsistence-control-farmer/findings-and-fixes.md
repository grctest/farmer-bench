# Findings and fixes — no-op / subsistence control farmer

Severity: **High** = documented control assertion false; **Medium** = material observability or comparability gap; **Low** = hygiene. All fixes are proposals only; nothing outside this folder was edited.

## High

### NP-1 — Invariants are not checked on every tick by default
`src/farmbench/engine/facade.ts#endPhase` (`:305`) sets `validate = options.validate ?? (run.validateAlways === true || phase === 'night')`, so only 365 of 1,460 no-op ticks run `assertStateInvariants`; `lat.md/simulation.md#Tick ordering` and `lat.md/invariants.md` imply all ticks. **R:** full seed-1 season produced no validation fault but only Night closes invoked the hub. **Fix:** either default `validate:true` in `endPhase` (measure against `PERFORMANCE_BUDGETS`) or expose `validate:'night'|'every'` and state the default in `lat.md/simulation.md` and the driver docs. Add a no-op probe asserting equal hashes for both policies.

## Medium

### NP-2 — Deferred-upkeep debt has no NAV consumer
`src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` is never called by `src/farmbench/engine/scoring.ts#scoreFarmRun`; `obligations-night.ts#upkeepReserveNight` gates accrual on `realism_v1` (`:543`), so a `standard` no-op accrues no debt and the documented haircut cannot fire. **Fix:** wire the haircut into the NAV machinery/structures bucket with a scoring-policy hash bump and golden review, or rewrite `lat.md/machinery-labor.md` to state the realism-only scope; expose a read-only debt field on `get_upkeep` under `standard`.

### NP-3 — Night postings absent from the idle observation
`src/farmbench/engine/observe.ts#buildObservation` activity postings are keyed to the current phase; **R:** at terminal (morning) `activity.postings.length === 0` although Night passes posted. **Fix:** include the most recent Night's postings with its tick, or add `get_night_postings`; label conditional passes `not_applicable` in a settlement audit view so "no liability" is distinguishable from "pass never ran".

### NP-4 — No profitability floor, and the reference artifact is now current
`scripts/check-reference-year.ts` verifies equality of `profitable` flags but cannot fail a year for being loss-making; `docs/reference/scripted-year-baseline.json` is regenerated (seeds 1–3 all unprofitable, opening NAV 35,181,000¢) and `runScriptedFarmYear('1'|'2')` hashes reproduce. **Fix:** after external fixed-cost/yield calibration, add `profitCents > 0` on all fixed seeds; do not hand-edit the fixture. **Stale:** earlier F-01/F-02 claims of a drifting baseline and a grain-sale fix being absent are false in this tree.

## Low

### NP-5 — `readSnapshotStates` ascending order invites a wrong "latest" read
`src/farmbench/persistence/run-store.ts:586` uses `ORDER BY id LIMIT ?`; `{limit:1}` returns the opening snapshot. **Fix:** add `order:'asc'|'desc'` (default commit order) or document that `readLatestSnapshot` is authoritative.

## What held

Exact 1,460-tick phase clock with identical CLI/dispatcher hashes (`26d5020f…`); canonical system order and exact-set guard; opening invariant/domain guard at `createRun`; shared `bankruptcyReason`; reproducible negative score (`−23,097,395¢` for seed 1 no-op); idle observation with crew hint and opportunities; regenerated scripted baseline reproduction; no provider use and no workspace mutation.
