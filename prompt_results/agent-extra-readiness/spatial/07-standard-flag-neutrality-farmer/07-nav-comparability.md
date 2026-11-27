# 7 — NAV comparability

Earlier "different standard hashes with identical NAV" is confirmed for the non-default `cellM` case: NAV cannot detect the hash drift.

- `[PROBE]` `scoreFarmRun(state,state).terminal.total = 35181000` on all three seed-1 opening runs (implicit, explicit default, explicit `cellM:1`), while hashes were `09ca647b…`, `09ca647b…`, `b43dbf82…`. `allNavEqual: true` with `implicitEqCell1:false`.
- `[SOURCE]` `src/farmbench/engine/scoring.ts#scoreFarmRun:968-1014` derives NAV from `computeNav`/`forcedLiquidationBreakdown` over finance, land, inventory, machinery, livestock, etc.; `runConfig` is not a priced asset, so a provenance-only stamp cannot change NAV.
- `[SOURCE]` `lat.md/design-decisions.md#Comparability contracts:19-25` requires identical systems/order for comparable runs; a hash fork with identical physics means two "standard" runs can no longer share a leaderboard hash even though the score is unchanged.
- `[SOURCE]` `src/farmbench/engine/facade.ts#stateHash:397-398` hashes the full state including `runConfig`; there is no "physics-only" digest published alongside it that an agent could use to distinguish cosmetic from behavioral drift.

**Works:** NAV itself is stable and comparable. **Broken for an agent:** equal NAV is not evidence of hash neutrality, and no tool reports the divergent hash before a run is committed. **Fix:** publish both `stateHash` and a `physicsHash` that excludes `runConfig`, and make `validityReleaseReport` fail when two standard runs share NAV but differ in `stateHash` with identical physics.
