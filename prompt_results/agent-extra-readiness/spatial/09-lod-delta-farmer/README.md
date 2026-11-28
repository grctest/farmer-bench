# README — LOD-delta farmer

Scope: one narrow systems lens — **is LOD coarsening bounded, warned, and replayable, with dirty-chunk delays kept deterministic?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PASS on the core; PARTIAL on agent observability and dead helpers.**

`decideLOD` only steps `1 → 5 → 10` and always carries a non-null warning when degraded; `grid-tick.ts` stores that warning and emits a `GRID_LOD_DOWNGRADE` notice. A forced 1 m → 10 m field was snapshotted, committed to SQLite, and replayed with matching checksums in this re-run — the stale "not runtime-probed" item is resolved.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` probe (`/tmp/opencode/probe-b21/probeA.ts`, `probeCoarse.ts`, `bun test` suites).
- `[ARTIFACT]` — checked-in file or named test.

## Stage documents

1. [Orientation](01-orientation.md) — cellM and downgrade warning visibility.
2. [Memory estimate](02-memory-estimate.md) — `estimateGridMB` and the 27-layer count.
3. [Bounded coarsening](03-bounded-coarsening.md) — the `1 → 5 → 10` ladder.
4. [Warning reach](04-warning-reach.md) — notice path and the dead `enforceLOD` helper.
5. [Dirty chunks](05-dirty-chunks.md) — `DirtyChunks` versus bench `computeDirtyChunks`.
6. [Delta determinism](06-delta-determinism.md) — `encodeDelta`/`decodeDelta` sorting and checksum.
7. [Round-trip](07-round-trip.md) — forced coarsened persisted replay (now runtime-probed).
8. [Evidence and settlement](08-evidence-and-settlement.md) — telemetry gaps.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 3 Medium, 1 Low.

## Now-resolved since the stale audit

- Forced coarsened persisted replay is runtime-confirmed: `maxGridMB:0.01` coarsened a seed-1 field to 10 m with a non-null warning, the snapshot committed to an in-memory SQLite store, and replay restored checksum `95b3b00d` on both sides with the mutated moisture cell preserved. `[RUNTIME]`

## Probe commands

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeA.ts
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeCoarse.ts
/workspace/.bun/bin/bun test tests/unit/engine/grid-tick-wiring.test.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.
