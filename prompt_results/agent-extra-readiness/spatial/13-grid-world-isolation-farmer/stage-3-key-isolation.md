# Stage 3 - Key isolation

Do rasters key by `seed::fieldId` so equal seeds in different worlds cannot collide?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | internal store key |
| Registration/availability | `ensureFieldGrid`, `gridEntryFor`, `snapshotFieldGrid`, `restoreFieldGrid`, `encodeFieldDelta` |
| Handler | `storeKey(seed, fieldId) = \`${seed}::${fieldId}\`` |
| Engine mutation | `store.set(key, entry)` inside the resolved world |
| Scheduler/Night caller | via `applyGridTickToState` |
| Persisted state/invariants | single run per key per world |
| Observation/alert | checksum iterates sorted keys |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#storeKey` (line 322), `#resolveStore` (line 306) |
| Evidence class | source-verified |

## Trace

`storeKey` namespaces every entry by seed and field id (`grid-tick.ts:322-324`). `resolveStore(world)` returns `world.store` when a world is supplied, otherwise the module-global `gridStore` (`grid-tick.ts:306-310`). Because two sessions have distinct `Map` objects, identical `seed::fieldId` keys in different worlds resolve to different entries. Within one world the key is unique per run. `gridLiveChecksum` sorts keys before hashing so cross-session comparison is stable (`grid-tick.ts:252-269`).

Result: **functional**.
