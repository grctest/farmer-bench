# Cell-kernel-close farmer — readiness audit index

Scope: one narrow systems lens — **does the live `closeDayCell` kernel close `q_day` with product-of-quality sensitivities and a zero-GDD thermal fallback, not the diagnostic helper?** Verdict: **PASS on the kernel, PARTIAL on observability**. The live Night path calls `closeDayCell`, writes `qDay`, zeroes accumulators and clears dirty bits; product vs arithmetic and the zero-GDD fallback were runtime-probed. `qDayForCell` (equal 1/6 defaults) has no production caller. `get_grid_status` omits `lastNightClosed` and the `q_day` checksum.

## Probe setup (all probes actually run)

`PATH=/workspace/.bun/bin:$PATH`, `FARMBENCH_DATA_DIR=/tmp/opencode/probe-b21`, Bun 1.4.5. `[SOURCE]` = direct read; `[PROBE]` = executed.

| Probe | Command | Observed |
|---|---|---|
| Seed smoke | `bun run farmbench smoke --seed 1` | 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` |
| Seed realism tick | `createRun({seed:'1',realism_v1})` + `endPhase` | phase afternoon, tick 1, `lastGridTickStats()` reported `F-001`, `stateHash` changed |
| Kernel probe | inline bun `closeDayCell` with six channels | `DEFAULT_SENSITIVITIES` sums to 1; zero-GDD product `0.225067289061092` (finite) vs arithmetic blend `0.745`; with-GDD `0.2969780683723206`; no-unweighted-samples `0`; `qDayForCell` equal-weight value `0.9121587193141124` |
| Wiring test | `bun test tests/unit/engine/grid-tick-wiring.test.ts` | 17 pass, 0 fail, 8,246 expects |
| Grid tool | source read of `tools/registry/grid.ts` | exposes `cellM/checksum/moistureMm/zoneMoistureMm`, no `lastNightClosed` or `qDay` checksum |

## Stage documents

1. [Orientation](01-orientation.md) — geometry, quality channels, last closed day.
2. [Tick accumulation](02-tick-accumulation.md) — six channels and thermal fallback arrays.
3. [Night close](03-night-close.md) — the live `closeNightChunks` loop.
4. [Sensitivity product](04-sensitivity-product.md) — product-of-means vs arithmetic blend.
5. [Zero-GDD fallback](05-zero-gdd-fallback.md) — frozen-day probe.
6. [Clean-up](06-cleanup.md) — accumulator/weight zeroing and dirty-clear.
7. [Live versus diagnostic](07-live-versus-diagnostic.md) — `closeDayCell` vs `qDayForCell`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — q_day reaching zone means/NAV.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Medium** — `get_grid_status` does not surface `lastNightClosed`, closed per-zone q-day means, or a `q_day` checksum; `liveGrid.checksum` is a whole-raster digest conditional on hidden context (`tools/registry/grid.ts:39-75,143-180`).
2. **Medium** — the prompt's cited `src/farmbench/tools/registry/observability.ts#get_grid_status` is stale; the tool is in `tools/registry/grid.ts:78-183`.
3. **Low** — `qDayForCell` (equal 1/6 defaults, geometric blend) is a diagnostic with no production caller; it is not read by settlement (verified by repo-wide grep), so the suspected "settlement reads a diagnostic" seam is absent.

## Documentation grounding

Read all non-test `lat.md/*.md` docs plus root `README.md`. Anchors: `lat.md/spatial-internals.md#Cell kernels:7-13`, `lat.md/spatial-realism.md#Grid truth:15-21`, `lat.md/simulation.md#Phase clock:9-15`, `lat.md/engine-support.md#Zones and spatial readers:67-73`, `lat.md/spatial-internals.md#Cell nutrient and spray health:55-61`.
