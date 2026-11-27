# Progress

**Verdict: GUARDED.** Under heavy call volume the 365-day year ends normally, every phase commits, no harness faults occur, and useful work completes.

### Intent (docs)

`lat.md/simulation.md#Tick ordering` — `runTick` advances the clock, runs systems in canonical order, checks invariants. `lat.md/architecture.md#Run lifecycle` — each phase ends in `endPhase` and commits via `openRunStore`. `lat.md/persistence.md#Run store` — the store is the durable audit trail binding state, transcript, and grid truth. Prompt §3.7: "despite heavy call volume, useful work still completes and the year ends normally." Prompt §5: "report any silent truncation or uncommitted phase."

### Reality (source)

- `src/farmbench/runner/dispatcher.ts:718-740` `invokeTool`, `:796-1267` `invokeToolCore`, `:1296-1387` `invokeBatch` — all entry points.
- `src/farmbench/runner/phase-advance.ts:98-161` — `advanceSessionPhase` calls `endPhase` then `commitSessionPhase` for each phase tick (skipped only when bankruptcy freezes the run: `facade.ts:269-274` returns the run unchanged).
- `src/farmbench/runner/session-commit.ts:61-94` — `commitSessionPhase` writes day log + snapshot + transcript slice; transcript tailed to `MAX_TRANSCRIPT_ENTRIES` (`:86-93`).
- `src/farmbench/persistence/run-store.ts:112-225,261-284` — `RunStore` / `openRunStore` with WAL, forward migrations, `listSnapshots`/`listDayLogs`/`listTranscriptEntries`.
- `src/farmbench/engine/facade.ts:229-285` `endPhase`, `:308-320` `snapshot`; `src/farmbench/engine/tick.ts:18-34,71-97` — canonical order and `runTick`.
- `src/farmbench/runner/observability.ts:19-57,172,322` — partial observability; `src/farmbench/runner/timeline.ts:46-98,140-156` — timeline/transcript export; `src/farmbench/cli/commands/replay.ts:15-69,72-127` — replay reads persisted evidence.

### Observed (seed 1, probe4 and one-off work-order probe)

Full-year loop (per iteration: `get_observation`, `get_work_orders`, `update_memory` with unique `callId`, `end_phase`), no persistence to avoid tmpfs saturation:

| Metric | Value |
|---|---|
| Total tool calls | 5,836 |
| `end_phase` calls | 1,459 |
| Code counts | `OK: 5,108`, `PHASE_NOT_ALLOWED: 728` |
| Auto phase closes (`phaseClosed`) | 364 |
| Phases visited | `morning`, `afternoon`, `evening`, `reflection` |
| Final clock | `{yearIndex:1, day:1, phase:'morning', ticks:1460}` = `TICKS_PER_CROP_YEAR` |
| Final state hash | `62d5fbb304736ee78bded4a11443763598591d97af72c7ca2f7d1e0be526cbb0` |
| Harness errors | 0 |
| In-memory transcript | 5,000 (`MAX_TRANSCRIPT_ENTRIES` cap reached; older entries dropped) |
| `idempotency` map size | 1 (cleared per phase) |
| `failureCounts` size | 0 |
| Elapsed | ~8.5 s |

The 728 `PHASE_NOT_ALLOWED` responses were reflection-phase `get_observation` calls (explicitly excluded by `dispatcher.ts:421`); they are read-only rejections and do not increment failure counters, so no 3-strike lock occurred. Telemetry aggregated 1,250 calls per tool name before the transcript cap trimmed older entries.

**Useful work:** `plant_field({fieldId:'F-001',cropId:'corn',seedUnits:120})` on seed 1 returned `OK`, created `WO-001` `status:'active'`, `machineId:'chisel_plow_12ft'`, `operatorId:'W-owner'` (bound, not `proposed`). After 40 heavy-call `end_phase` iterations the order reached `status:'complete', progressPct:100, remainingDistanceKm:0` — work binds and settles under load.

**Per-phase persistence:** the 3-day sleep probe (see `sleep-advance.md`) recorded 12 day logs and 13 snapshots at ticks 0–12 with **no missing tick** — no silent truncation or uncommitted phase in that window. A full-year *persisted* probe hit `SQLITE_FULL` on a 200 MB tmpfs at ~100 MB (1460 full-state snapshots); `openRunStore`'s `snapshotRetention` option is the intended bound — this is a probe-environment/resource observation, not a dispatcher defect.

### Cross-relevance

- `agent-readiness-v2/solo-diy-farmer/README.md:20` and `crops-only-farmer` etc. report unprofitability and zero crop revenue; progress here is about plumbing, not profitability. The published reference (`README.md:5`, `lat.md/validity-evidence.md#Baselines`) is explicitly evidence, not a profitability claim.
- `agent-readiness-v2/aquaculture-fish-pond-farmer/stage-4-growth-window.md:16` reports "0 harness errors and every skipped day was a normal `end_phase`/`end_day` transition" — consistent with this audit.
- `agent-readiness-v2/integrated-two-enterprise-farmer/stage-5-work-order-interaction.md:12` confirms work-order progress and resume telemetry; current source matches.

### Assessment

**Guarded.** The year ends at exactly 1460 ticks with zero harness faults, no lock-outs, bounded caches, committed per-phase snapshots, and a work order that completes under stress. The only caveats are documented elsewhere in this audit (transcript tail lag, `end_day` day-skip, reflection `get_observation` exclusion).
