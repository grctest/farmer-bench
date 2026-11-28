# Stage 7 — Round-trip

A forced coarsened field now round-trips through SQLite with matching checksums — the stale Low finding is resolved. `[RUNTIME]`

## Forced-coarsening probe [RUNTIME]

`createRun({seed:'1', rulesetId:'realism_v1', spatial:{cellM:1}})`; `ensureFieldGrid({..., maxGridMB:0.01, world})` produced:

- `cellM: 10`, `cells: 1,620`, warning `"LOD guard: estimated 16.7MB exceeds maxGridMB 0.01MB; cellM 1m → 10m (1,618 cells, 0.2MB). Fidelity reduced — see realism/08."`
- `moistureMm[0] = 77` mutation, then `snapshotFieldGrid` → `checksum 95b3b00d`.
- `commitPhase` into `openRunStore(':memory:')` with a modified clock (to avoid content-addressed reuse).
- `restoreGridSnapshotsForReplay` → `restoredChecksum 95b3b00d` (equal), `replayWorldChecksum === gridLiveChecksum(world) === 08697f4d`, `restoredMoisture0: 77`, strip `Z-01: [{startRow:0, rows:81}]`.

## Verdict

PASS — the delayed/coarsened grid replays bit-identically to the pre-delay state, including the LOD warning marker and a single consistent zone strip.
