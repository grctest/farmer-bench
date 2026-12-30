# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional for the hopper bin; each failure has a specific non-destructive code and a recovery path. Guard gaps are listed below.**

## Failure-mode matrix

| Failure | Code | Non-destructive | Recovery path | Source | Evidence |
|---|---|---|---|---|---|
| Overfill | `UNSAFE_STORAGE` (with `capacityShortfallBu`) | yes, state unchanged | `build_structure` / move lot | `storage.ts:2903-2921` | source-verified |
| >2 pt mixing spread | `BIN_MOISTURE_SPREAD` | yes | separate bin / re-dry | `storage-logistics.ts:1331-1378` | source-verified |
| handling-class mismatch | `BIN_HANDLING_CLASS_MISMATCH` | yes | separate bin | `:1344-1357` | source-verified |
| unsafe entry | `ENTRY_DENIED` / `STORAGE_ENTRY_REFUSED` (+ reasons) | yes, notice only | harness/observer/clean; `assign_bin_observer` | `drying.ts:1946`; `bin-entry.ts:207` | source-verified |
| failed bin (`grain_bin`) | `STRUCTURE_FAILED` on store; 1.25× Night shrink | yes | `repair_infrastructure_asset` / `repair_structure` | `storage.ts:2684`; `infrastructure-assets.ts:1387` | source-verified |
| failed silo | observable asset failed; **no storage effect** | n/a | repair | `infrastructure-assets.ts:1399-1425` | source-verified (F-02) |
| silo heating | `SILO_HEATING` notice + loss | loss is intentional | `aerate`, `move`, `dry` | `market-system.ts:660-716` | source-verified |
| storm | condition drop + `stormDamagePct` | yes | `repair_structure` (after construct) | `infrastructure-assets.ts:1495` | source-verified |
| flood | condition drop | yes | `protect_flood_assets` | `infrastructure-assets.ts:1865`, `:2057` | source-verified |
| sale of already-disposed structure | `UNKNOWN_STRUCTURE` | yes | — | `structures.ts:250-256` | source-verified |
| double sale / double grain | `structureInUse` on sale; lot removed on sale | yes | — | `structures.ts:60-116` | source-verified |

## Invariant coverage

| Invariant | Enforces | Source |
|---|---|---|
| `assertStructures` | no duplicate ids, valid capacity/condition/resale | `invariants.ts:885-916` |
| `assertStorageAssignments` | stored lot references an existing structure, matching unit, occupancy ≤ capacity, coherent wet clock | `invariants.ts:919-1025` |
| `assertBinPrepRecord` | paired, bounded prep record; boolean bait | `invariants.ts:797-820` |
| `assertStateInvariants` at post-invoke | runs from `runner/dispatcher.ts:1660` | source-verified |

## Gaps

- The invariant hub does **not** assert "no lot stored in a failed structure at
  healthy rates"; the refusal is at the tool gate only, so a save loaded with a
  failed asset would rely on the Night 1.25× multiplier rather than an
  invariant. Recorded as an observation; the prompt's claim is only partly met.
- The failed `silo` asset never touches storage (F-02).

## Notes

- Every rejection above returns the input `state` unchanged (plus at most a
  notice), so cash, condition and inventory are untouched.
