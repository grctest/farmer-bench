# Gate 10 — Repeatable and economical

A second cycle or 730-day run terminates without harness faults; support cost is separate from viability.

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
- **Exact source symbols**: `runTick` (`tick.ts:87`), `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`).
- **Evidence class**: source-verified; not replayed.

## Assessment

Storage damage uses persisted stamps and ordinals, the storage Night passes are idempotent per ordinal (e.g. `lastFlowerDecayOrdinal`), and system order is validated. A 730-day long-storage cascade is source-reasoned to terminate under the same invariants, but **no replay was executed**.

**Result: PASS (source); replay not executed.**
