# 1 — Orientation (seed 1)

Under `--seed 1` the agent sees the field and its briefing, but the resolved ruleset/spatial configuration is not a first-class observation field and only `--cellM` is publicly settable.

- `[PROBE]` `bun run farmbench smoke --seed 1` → `smoke_completed`, 4 phases, final clock day 2 / morning / tick 4, `stateHash e4f7b0d0…`; its notice explicitly says it "does not run farm mechanics and is not a scored benchmark run". A full run with `bun run farmbench run --seed 1` is the real seeded surface (README:42-45).
- `[SOURCE]` `src/farmbench/cli/commands/run.ts:62-69` registers `--ruleset standard|realism_v1` and `--cellM 1|5|10`; there are no `--zonesEnabled` or `--gridEnabled` flags. At `:268-270` the CLI builds `spatial = { cellM: parseSpatialCellM(cellM) }` only. Full `SpatialConfig` objects (`STANDARD_SPATIAL`, `REALISM_SPATIAL` in `src/farmbench/engine/run-config.ts:62-80`) are reachable only by programmatic API.
- `[SOURCE]` `state.runConfig` holds the resolved config on any non-canonical run (`run-config.ts:247-311`); standard canonical runs deliberately omit the stamp (`facade.ts:158-163`). `src/farmbench/engine/observe.ts#buildObservation` has no dedicated `runConfig`/spatial section, so the agent cannot read back the resolved ruleset from its briefing.
- `[SOURCE]` `src/farmbench/tools/input-schema-fallbacks.json` accepts `cellM`, `zoneId`, `zoneIds` on many work-order tools, so the *arguments* are normalized; that is not the same as seeing resolved config.

**Works:** the agent can pass a fixed seed, `--ruleset`, and `--cellM`; grid and field reads are exposed (`tools/registry/grid.ts`). **Broken for an agent:** it cannot observe the resolved ruleset/spatial flags nor set the boolean flags through the public surface. **Fix:** add a `ruleset` and `spatial` block to `buildObservation` and expose `--zones`/`--grid` (or a single `--spatial standard|realism`) on the CLI.
