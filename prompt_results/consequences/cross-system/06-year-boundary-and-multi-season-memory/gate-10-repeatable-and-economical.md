# Gate 10 — Repeatable and economical

A 730-day continuation reaches terminal state without harness faults; support cost is separate.

## Trace tuple

- **Public tool/action and schema**: full tool surface of a replay.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: deterministic systems.
- **Engine mutation**: deterministic ordering only.
- **Scheduler/Night caller**: [[src/farmbench/engine/tick.ts#runTick]], [[src/farmbench/engine/tick.ts#assertSameSystemSet]].
- **Persisted state**: canonical hash.
- **Observation/alert**: n/a.
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#scoreFarmRun]].
- **Exact source symbols**: `runTick` (`tick.ts:87`), `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`), `createStandardSystems` (`systems.ts`).
- **Evidence class**: source-verified; not replayed.

## Assessment

The system set is fixed and validated, seeded draws are deterministic, and all carryover fields use absolute ordinals or bounded counters, so a 730-day continuation reads the same state graph. The two-season carryover rows are reasoned from these properties, but **no replay was executed** in this batch.

Technical support (termination without harness fault) is separate from viability (`scoreFarmRun`/`bankruptcyReason`).

**Result: PASS (source); 730-day replay not executed.**
