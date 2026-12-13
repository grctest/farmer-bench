# Gate 10 — Repeatable and economical

A second cycle or 730-day run terminates without harness faults; support cost is separate from viability.

## Trace tuple

- **Public tool/action and schema**: the full tool surface of a replay.
- **Registration / availability**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler / engine mutation**: deterministic systems only.
- **Scheduler/Night caller**: [[src/farmbench/engine/tick.ts#runTick]] with the exact expected set ([[src/farmbench/engine/tick.ts#assertSameSystemSet]]).
- **Persisted state**: canonical state hashed by [[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]].
- **Observation/alert**: n/a.
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#scoreFarmRun]].
- **Exact source symbols**: `runTick` (`tick.ts:87`), `assertSameSystemSet` (`tick.ts:127`), `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`).
- **Evidence class**: source-verified; the 730-day replay itself is **not re-probed**.

## Assessment

Determinism is structural: one canonical sixteen-slot order, duplicate/out-of-order systems rejected, and an expected-set check that throws on subsets or extras. Randomized draws are seeded through the run seed, and persisted stamps use absolute ordinals, so a second cycle reads the same state. Invariants run after every validated tick, so a harness fault surfaces as a typed error instead of silent corruption.

Support cost (technical support) and economic viability are separate: `scoreFarmRun`/`bankruptcyReason` consume the same NAV fold, while a run may terminate technically clean yet economically insolvent.

The only exactly-once weakness found is the bounded care ring (F2), which does not affect termination but can double-credit a repeated care task.

**Result: PASS with F2 caveat.**
