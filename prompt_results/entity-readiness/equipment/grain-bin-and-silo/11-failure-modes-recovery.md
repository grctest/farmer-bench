# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Overfill, over-large mixing spread, unsafe entry, failed asset, heating, storm/flood and double sale each have specific non-destructive codes and recovery tools. Two gaps remain: invariants do not reject a lot held in a failed bin at healthy rates, and — because of the missing opening-bin link — the failed-structure rejection/spoilage path never triggers for the persona's bin.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Failure | Code / guard | Source symbol | Evidence class |
|---|---|---|---|
| Overfill | `UNSAFE_STORAGE` + `capacityShortfallBu`, state unchanged | `storage.ts:2635-2651` | source-verified |
| Mixing spread >2 pt | `BIN_MOISTURE_SPREAD` / `BIN_HANDLING_CLASS_MISMATCH` | `storage.ts:2687-2702`; `storage-logistics.ts#binMixingDecision:1168-1211` | source-verified |
| Unsafe entry | `ENTRY_DENIED` + `BIN_ENTRY_DENIED` notice, no incident debit | `bin-entry.ts:242-263` | source-verified |
| Failed bin/silo | `STRUCTURE_FAILED` on store; `.25` Night factor | `storage.ts:2435-2445`; `market-system.ts:630-632` | source-verified (dead for opening bin) |
| Heating | `SILO_HEATING` notice + real loss | `market-system.ts:688-699` | source-verified |
| Storm/flood | `stormDamagePct`, `floodProtected`; `protect_flood_assets` | `infrastructure-assets.ts:1307-1365, 1670-1735` | source-verified |
| Double sale | `UNKNOWN_STRUCTURE` after removal; `structureInUse` guard | `structures.ts:208-244` | source-verified |
| Invariant coverage | no failed-bin rate check | `invariants.ts#assertStorageAssignments:809-901` | source-verified |

## Complete trace

- **Exposed.** All recovery tools are registered: `manage_storage` (aerate/move/bait/prep), `repair_structure`, `repair_infrastructure_asset`, `protect_flood_assets`, `sell_structure`, `build_structure` (source-verified).
- **Reachable.** Each rejection returns `state` unchanged and an actionable `enablingTool` or structured disclosure (source-verified).
- **Executed.** Overfill/mixing/unsafe-entry rejections return before any mutation (`storage.ts:2635-2651, 2687-2702`; `bin-entry.ts:242-263`). Dispatcher runs `assertStateInvariants` on post-invoke state (`dispatcher.ts:1620`), and `runTick` runs invariants post-tick (`tick.ts:116-118`) (source-verified).
- **Effective.** Heating/flood/storm mitigations change persisted state and ledger (source-verified). Failed-structure spoilage is effective **only** for linked structures (`infrastructure-assets.ts:1216-1225`); the opening bin is unlinked (source-verified).
- **Observable and recoverable.** Notices carry codes and enabling tools (`WET_HOLDING_LIMIT`, `SILO_HEATING`, `BIN_ENTRY_DENIED`, `BIN_DUST_FIRE_LOSS`, infrastructure due/failure notices). Recovery paths: aerate, re-bin (`move`), repair, protect, re-list (`build_structure`) — source-verified.
- **Settled and durable.** Rejected ops return the original state object (no double cash/condition/inventory change) (source-verified). Bushel conservation is enforced by capacity/quantity invariants (`invariants.ts:881-899`).
- **Repeatable and economical.** Guard paths are deterministic predicates on persisted state (source-verified). Economics not probed.

## Gaps

**GB-INVARIANT-FAILED-BIN (Medium).** `assertStorageAssignments` checks lot↔structure existence, unit match, wet-clock pairing, occupancy and capacity, but never calls `failedStorageSpoilageFactor` or inspects `infrastructureAssetId`/asset `failed`. A lot in a failed bin at healthy prep rates passes the invariant even if a caller or migration produced it. Fix and paired scenarios in [findings-and-fixes.md](findings-and-fixes.md).

**GB-OPEN-BIN-FAIL-LINK (High).** `store_grain`'s `STRUCTURE_FAILED` guard and Night `.25` step are dead for `grain_bin_hopper` because the asset lookup key never matches `grain_bin` (source-verified). See stage 6 and [findings-and-fixes.md](findings-and-fixes.md).

Back to the [index](README.md).
