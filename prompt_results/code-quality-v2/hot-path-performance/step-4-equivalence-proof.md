# Step 4 — Equivalence proof plan and before/after projection

## Honest statement about numbers

**No benchmarks were run and no hashes were computed.** Per operator instruction, all validation
commands were intentionally skipped. The table below is a **hypothetical projection derived from
source-level pass/allocation counts**, not measured data. It exists to size each proposal and to
define what a later implementer must measure. Any proposed change must be proven bit-identical
before implementation; if a projection does not hold under measurement, the change should be
dropped rather than tuned by altering values, draws, system order, or hashes.

## Hypothetical before/after projection (not measured)

| Path | Before (source count) | After (projected count) | Projection basis | Equivalence gate |
|---|---|---|---|---|
| Canonical hash per changed-state snapshot | 1 full `encode` traversal of the FarmState graph (`canonical.ts:63-163` via `:41`) | 1 traversal of changed subtrees + new parents when WeakMap warm | Immutable-state subtree sharing; `:98-99,158` cache hits | `canonicalHashIncremental(s) === canonicalHash(s)` for opening + 1,460 ticked seed-1 states |
| `executeCommand` | 3 full hashes (`commands.ts:77,87,110`) | 1 full hash + 2 cache hits; 1 total on dry-run | `state === applied === next` on dry-run at `:78,84-85` | 3 log fields byte-equal |
| Observation build via `get_observation` | 1 full `buildObservation` per call (`tools/registry/observe.ts:264-268`) | 1 per `(state, options)` pair (`observe.ts:92-111`) | Provider path already does this (`prompt.ts:371-383`) | observation digest equal for repeated reads; state hash unchanged |
| Published `finance.navCents` | 2 `navCore` folds (`scoring.ts:810-811`) | 1 fold (`computeNav`/`forcedLiquidationBreakdown`) | Same-state sharing at `:809-821`; basis by `isBankrupt` | `terminalNavCents(s,b) === expected fold` for both bases |
| RNG draw | ~7 short-lived allocations + 2 coordinate validations (`rng.ts:149,188-210` + `:186`) | ~0–1 allocations + 1 validation on warm cache | Scratch `subarray`, nested map, unchecked internal draw | fixed-coordinate digest over 50k draws equal |
| Field rollup | 1 key string + 2 `zones.map` passes (`rollup-cache.ts:124,173-178`) | 0 key allocations + 1 loop | Single-pass array construction | `fieldRollup`/`zoneMean` values and hit/miss/bump counters equal |
| Tick system-set validation | O(n²) `filter`/`includes` + 1 `Set` (`tick.ts:120-121,132`) | O(n) `Set` lookups + 0 `Set` allocations | `SYSTEM_INDEX` already enforces monotonic index (`:61-63,141-145`) | identical accept/reject sets and error strings |
| Bench gate | 0 standard-regression checks when baseline absent (`tick-bench.ts:216-228`) | 1 enforced `p95 ≤ baseline × 1.1` check | fail-closed fixture read | gate fails on injected 1.2× baseline, passes on equal baseline |

No millisecond or digest values are asserted here. The earlier audit's numbers (e.g. 1.409 →
0.266 ms, FNV `f08db2bf`) were produced in a different checkout state and are **not** reused as
evidence for current code.

## Hash and artifact comparison plan

Run all of the following only in the later implementation task, at seed 1, capturing artifacts
before and after each change:

1. **Canonical state hash**
   - For the opening state and every ticked state of a 1,460-tick year:
     `canonicalHash(s) === canonicalHashIncremental(s) === stateHash(s)`.
   - Confirm key-order independence with a rebuilt object whose top-level keys are in reverse
     insertion order (`canonical.ts:146` sort).
   - Confirm `-0`, `Map`, and `Set` cases still use `:85,106-127`.
2. **Dated occurrences / golden runs**
   - `tests/golden/noop-run.test.ts` against `noop-run-hashes-001.json` … `-004.json`; every dated
     hash and occurrence must match. No fixture update is allowed.
3. **Determinism and parallel parity**
   - `tests/unit/rng-isolation.test.ts` — stream independence.
   - `tests/unit/parallel-determinism.test.ts` and `parallel-pool-persistent.test.ts` — sharded
     Night close equals `nightCloseSync` (`pool.ts:41-52,60-94`).
   - `tests/unit/parallel-rollup-cache.test.ts` — cached value equals recompute and dirty bump
     recomputes exactly once (`:46-112`).
4. **RNG fixed-coordinate digest**
   - Record a digest over 50,000 draws at seed `'1'`, streams `markets`/`weather`, days 0–49,
     phase `night`, indices 0–999, before and after; require equality plus per-value `===`.
   - Repeat with a deliberately long `phase` to verify the scratch cap fallback returns identical
     values.
5. **Observation and NAV**
   - `canonicalHash(observationBefore) === canonicalHash(observationAfter)` for two consecutive
     reads at the same state and options; verify `canonicalHash(state)` is unchanged by reads.
   - Both basis fixtures: financing `navCents` must match
     `terminalNavCents(s,'completed'|'bankrupt')` exactly after the one-fold change.
6. **Reference year**
   - `scripts/check-reference-year.ts` / `bun run reference:check`: recomputed NAVs, lot counts,
     profitability flags and hashes must match `docs/reference/scripted-year-baseline.json`.
7. **Performance certificate**
   - With the frozen baseline fixture in place (HP-03), run `bun run bench:tick --seed 1 --budget`
     and require standard p95 ≤ baseline × 1.1, synthetic p95 ≤ 500 ms, plus
     `PERFORMANCE_BUDGETS` (`validity/performance.ts:33-48`) within budget.

## Comparison record template (to be filled by implementer, not by this audit)

| Artifact | Before | After | Pass condition |
|---|---|---|---|
| Golden hash count | not captured (commands skipped) | _to capture_ | 1,460/1,460 equal |
| Reference-year hashes / flags | not captured | _to capture_ | all seeds equal |
| RNG 50k-draw digest | not captured | _to capture_ | exact match |
| `executeCommand` three hashes | not captured | _to capture_ | exact match |
| Standard tick p95 (ms) | not captured | _to capture_ | ≤ baseline × 1.1 |
| Observation p95 (ms) | not captured | _to capture_ | ≤ 25 ms budget |
