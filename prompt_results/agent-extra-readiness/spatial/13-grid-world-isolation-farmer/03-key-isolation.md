# Stage 3 — Key isolation

`src/farmbench/engine/spatial/grid-tick.ts#storeKey:281-283` returns `` `${seed}::${fieldId}` ``; every store read/write goes through it (`gridEntryFor:442-448`, `ensureFieldGrid:387`, `snapshotFieldGrid:1073`, `restoreFieldGrid:1113,1128`). `[SOURCE]`

## Consequence

Equal seeds in different worlds cannot collide because each world has its own `Map` (stage 2). Even if two worlds allocate the same `seed::fieldId` key, their entries are distinct objects with distinct rasters. `gridLiveChecksum:209-230` hashes `${key}:${live}` over sorted keys so a dropped or colliding write changes the digest. `[SOURCE]`

## Verdict

PASS — key construction and per-world storage jointly provide run-scoped isolation.
