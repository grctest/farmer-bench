# 8 — Evidence and settlement

The bounded ladder and delta determinism are runtime-proven; the warning and replay verdict are only partly agent-observable.

- `[PROBE]` Evidence collected: LOD ladder outputs (1m/1m/5m with non-null warning at 1e7 cells), `enforceLOD` decisions, delta `[0,6]`/`23441a3e` determinism and round-trip, and `bun test tests/unit/engine/grid-tick-wiring.test.ts` (17 pass, 8,246 expects). The `realism_v1` seed-1 field stayed at 1 m / 16.7 MB, so no live `GRID_LOD_DOWNGRADE` notice was observed — that path is source-verified only.
- `[PROBE]` Not run: a forced big-field 5 m persisted replay; the prompt's "replay dirty-chunk deltas from a delayed point" was verified at codec level and via the persisted 18-layer commit probe in prompt 08, not by a 365-day delayed season.
- `[SOURCE]` `lat.md/spatial-internals.md#Level of detail:37` claims the grid tick calls "this guard" (`enforceLOD`) before allocation; the live call is `decideLOD` (`grid-tick.ts:392`), and `lodBriefingWarning` has no caller.
- `[SOURCE]` `lat.md/design-decisions.md#Evidence over claims:51-57` requires executable evidence; the bounded-ladder and delta codecs satisfy that, the "warning surfaces via lodBriefingWarning" claim does not.

**Works:** bounded, warned-in-state, deterministic, replayable mechanics. **Broken for an agent:** no structured LOD/dirty/delta telemetry in observation, and two doc-named helpers are dead. **Fix:** wire `enforceLOD`, add an `lod` observation block and delta/telemetry fields to `get_grid_status`, and add a regression test for a forced downgrade notice end-to-end.
