# Stage 8 — Evidence and settlement

A fixed-seed year produces real LOD and delta evidence at the engine level, but the agent sees only a generic notice. `[SOURCE][RUNTIME]`

## Observable

- Bounded ladder and non-null warnings (`probeA.ts`, stage 3).
- Deterministic, checksummed codec with tamper rejection (stage 6).
- Forced coarsened persisted replay with matching checksums (stage 7).
- Named suite `bun test tests/unit/engine/grid-tick-wiring.test.ts` → 17 pass / 0 fail (8,246 expects). `[RUNTIME]`

## Not observable / open

- No structured `lodDegraded`, `dirtyCount`, `estMB`, ladder, or delta checksums in `buildObservation` or `get_grid_status` (F3).
- `enforceLOD`/`lodBriefingWarning` are uncalled by production (F1).
- `computeDirtyChunks` is bench/test-only (F2).
- Bench projection uses 12 layers instead of the live 27 (F4).

## Fix order

F3 (telemetry) → F1 (helper wiring/doc) → F2 (codec label) → F4 (bench constant). See [findings-and-fixes.md](findings-and-fixes.md).
