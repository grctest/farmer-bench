# Stage 8 — Evidence and settlement

Question: does the probe show every planted zone settling exactly once, or do mixed-field operations skip zones silently?

## What the source supports (no probe run)

Under `_rerun/RULES.md` this batch is source-only; no `bun` probe or dispatcher run was executed, so this stage is a source-reachability assessment, not an observed result. Runtime behavior is **not re-probed**.

Evidence available from source:

- **Exactly-once machinery exists.** Commit bits (`committedZones`), `newlyCompletedZones`, idempotent `commitZone`, and legacy-completion skips (`src/farmbench/engine/scheduler/index.ts:2513-2525`, `2604-2648`) prevent double settlement in the shipped call graph.
- **Exactly-once evidence is not produced.** `ZONE_COMPLETE` is emitted for every committed zone regardless of whether `applyZoneDECommit` settled it (`src/farmbench/engine/scheduler/zone-commit.ts:85-95` vs `src/farmbench/engine/crop-zone-commit.ts:1004-1012`). No `ZONE_SETTLEMENT_SKIPPED` event or durable notice exists, and the mixed-field notice lives only in the tool response (`03-mixed-field-notice.md`).
- **Observation cannot verify it.** The field observation shows per-zone `standStage`, GDD and status only (`src/farmbench/engine/observe.ts:3718-3737`); lots and zone histories are the only settlement traces, and the agent must join them manually.
- **A whole-field order with zero passing zones books all zones anyway** (`registry-work-order-planting.ts:1913`, `registry-work-order-harvest.ts:723-725`), which is the cleanest path to a committed-but-unsettled zone.

## Verdict

**FAIL for "every planted zone settles exactly once" as an observable guarantee.** The engine prevents double settlement, but it does not prevent a zone from being committed without settlement, and it does not surface that outcome. A fixed-seed 365-day run would need instrumentation to tell the difference; the shipped tools cannot.
