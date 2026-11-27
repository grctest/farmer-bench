# 7 — Run-state effect

Both close paths are pure benchmark computations: they do not touch canonical run state.

- `[PROBE]` `createRun({seed:'1'})` → `stateHash = 09ca647bb41fbcf671229a7354e047f840e884fe3b3b52cbc787a3c84e720f26`. After `nightCloseSync(input)` and `nightCloseShardedInline(input)`, the hash is byte-identical (`unchangedByCloses: true`). After one `endPhase(run)`, it becomes `b136acec276bdacba7285a58659c3efc21d4914b54deb6c08a2d08631570bfe3` (`changedByTick: true`). The synthetic raster and herd arrays were unchanged (0 differing values).
- `[SOURCE]` `NightCloseInput`/`NightCloseResult` (`pool.ts:23-37`) carry only arrays and scalars; no `FarmState`, store, or world is passed. The only state-writing path is `applyGridTickToState` (`grid-tick.ts:809-971`), which writes `gridQuality` and notice arrays and is invoked from `agronomy.ts:1652` — disjoint from the parity helpers.
- `[SOURCE]` `lat.md/spatial-realism.md#Parallel determinism and caching:25-29` describes sharded Night close as if it were the live Night close; the source contradicts that framing.

**Works:** parity is genuinely non-mutating, so it cannot corrupt a run. **Broken for an agent:** a divergence in these paths could never change NAV, settlement, observation, or a tool branch; parity is a metric that cannot change a decision. **Fix:** either route the selected close into tick-time settlement so divergence has an observable effect, or relabel the helper as bench-only and remove publication language from `lat.md/validity.md#Performance profile evidence`.
