# 09 — LOD-delta farmer (agentic-readiness audit)

Lens: **LOD coarsening is bounded, warned, and keeps dirty-chunk delays replayable** for a 365-day, fixed-seed (`--seed 1`) AI farmer using only the public tool surface.

Audit mode: **source-only** (per `_rerun/RULES.md`). No app, dispatcher probe, full test suite or live model provider was run; runtime behavior is **not re-probed**. Every finding below cites a file/symbol pair and its live-caller chain.

## Verdict

**NOT READY for this lens.** The LOD guard and delta codec are implemented and wired into the live grid tick and CLI replay, but:

- the `1 → 5 → 10` downgrade branch is **unreachable in shipped runs** (per-field 1 m estimate never crosses the 256 MB cap at the largest 240-acre parcel, and no run-config/CLI/tool knob exposes `maxGridMB`);
- the `GRID_LOD_DOWNGRADE` warning is a **passive notice** that the 100-notice observation slice may silently drop;
- `computeDirtyChunks` has **no live caller**, and the persisted "delta" is layered on top of a full base snapshot, so it saves no bytes and replay does not depend on it.

Severity counts: **2 high, 3 medium, 3 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Memory estimate | [02-memory-estimate.md](02-memory-estimate.md) |
| 3. Bounded coarsening | [03-bounded-coarsening.md](03-bounded-coarsening.md) |
| 4. Warning reach | [04-warning-reach.md](04-warning-reach.md) |
| 5. Dirty chunks | [05-dirty-chunks.md](05-dirty-chunks.md) |
| 6. Delta determinism | [06-delta-determinism.md](06-delta-determinism.md) |
| 7. Round-trip | [07-round-trip.md](07-round-trip.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-internals.md#Level of detail`, `#Delta encoding`
- `lat.md/spatial-realism.md#Grid truth`
- `lat.md/simulation.md#Phase clock`
- `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md#get_grid_status entry`
- `README.md`
