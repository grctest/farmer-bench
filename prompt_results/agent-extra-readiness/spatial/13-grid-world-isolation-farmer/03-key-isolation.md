# Stage 3 — Key isolation

Question: do rasters key by `seed::fieldId` so equal seeds in different worlds cannot collide?

## What the source shows

- `storeKey(seed, fieldId)` returns `` `${seed}::${fieldId}` `` (`src/farmbench/engine/spatial/grid-tick.ts:350-352`), and every entry write/read goes through `resolveStore(world).get/set(storeKey(...))` (`grid-tick.ts:324-330`, `453-540`, `1110-1120`).
- The key is only unique **within** one `Map`. Each `GridWorld` owns its own `Map` (`grid-tick.ts:305-315`), so two sessions with seed `1` and field `F-001` occupy the same key in two different maps and cannot collide.
- Within a single world the key assumes one run per key ("single run per key", `grid-tick.ts:317`); a world is per session, so that holds.

## Verdict

**PASS.** Key format plus per-world maps give full isolation; no shared map is reachable from the session path.
