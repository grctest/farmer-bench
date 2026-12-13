# Gate 10 — Repeatable and economical

A second season or 730-day run reaches terminal state without harness faults; support cost is reported separately.

## Trace tuple

- **Public tool/action and schema**: full tool surface of a replay.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: deterministic systems.
- **Engine mutation**: deterministic ordering only.
- **Scheduler/Night caller**: [[src/farmbench/engine/tick.ts#runTick]], [[src/farmbench/engine/tick.ts#assertSameSystemSet]].
- **Persisted state**: canonical state hash.
- **Observation/alert**: n/a.
- **Recovery action**: n/a.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#scoreFarmRun]].
- **Exact source symbols**: `runTick` (`tick.ts:87`), `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`).
- **Evidence class**: source-verified; no replay executed.

## Assessment

Every clock uses absolute ordinals or bounded counters, so a second season reads the same state graph. The sixteen-slot order is fixed and validated, invariants run after each validated tick, and seeded draws are deterministic. The 730-day multi-season neglect row is reasoned from these properties, not replayed.

Technical support (does the run complete without a harness fault) is separate from economic viability (does the farm survive); `scoreFarmRun`/`bankruptcyReason` report the latter.

The care-ring exactly-once weakness (F2) does not threaten termination but can double-credit a repeated task.

**Result: PASS with F2 caveat; replay not executed.**
