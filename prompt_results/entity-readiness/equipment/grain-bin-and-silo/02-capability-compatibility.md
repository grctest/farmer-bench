# Stage 2 — Capability and compatibility

**Stage verdict: Partially functional.** Capacity, grain-only intake, moisture-spread and handling-class gates are live and derive from persisted state. The hopper bin and silo are not distinct *storage* capabilities (no silo structure exists), and the opening hopper bin is not linked to its `grain_bin` asset, so a caller cannot choose a failed bin and be refused, and silo-specific heating is silently applied to the hopper bin.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Capacity reads persisted 1000 bu and refuses overfill | `storage-logistics.ts#storageCapacityAvailable:762-767`; `storage.ts#store_grain:2530-2534, 2635-2651` | source-verified |
| Only grain/oilseed lots with a handling profile enter a bu bin | `storage.ts#store_grain:2448-2477` | source-verified |
| Two-point mixing spread and handling-class mismatch gate entry | `storage-logistics.ts#BIN_MOISTURE_SPREAD_LIMIT_PCT:1153`, `#binMixingDecision:1168-1211`; `storage.ts:2662-2702` | source-verified |
| Bin-entry physical gate (O2, crusting, harness, observer) | `drying.ts#binEntryAllowed:1863-1877`; `bin-entry.ts#performBinEntry:207-215` | source-verified |
| Silo and bin are distinct kinds in infrastructure only | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:162-179`; `scenario.ts#STRUCTURES:113-162` | source-verified |
| Opening hopper bin has no `infrastructureAssetId` link | `scenario.ts#STRUCTURES:131-137` vs `#OPENING_INFRASTRUCTURE:190-196` | source-verified |
| Caller capacity/structure-id values cannot invent state | `storage.ts#store_grain:2416-2434, 2499-2511`; `structures.ts#build_structure:450-468` | source-verified |

## Complete trace

- **Exposed.** `store_grain` (storage domain), `manage_storage` (actions `prep_bin`, `bait`, `bin_prep_status`, `enter_bin`, `aerate`, `move`, `dry_batch`) and `build_structure` are registered in `storageToolEntries` and `structuresToolEntries` (`storage.ts:2344-2406`; `structures.ts:187-193`) — source-verified.
- **Reachable.** Storage domain active at opening (`active-domains.ts:22-24`). A correct agent needs a harvested grain lot with `unit: 'bu'`, a grain-handling profile and a structure with `capacityUnit: 'bu'`; all resolved from state/catalog, not caller labels (source-verified).
- **Executed.** Overfill returns `UNSAFE_STORAGE` with `capacityShortfallBu` and `queued:false`/`build_structure` (`storage.ts:2635-2651`, `#storageCapacityWorkOrderBlock:131-143`); state is unchanged on rejection (source-verified). `enter_bin` resolves safety from persisted probe/harness/worker state and ignores caller attestations (`bin-entry.ts#resolveBinEntrySafety:61-126`, `#performBinEntry:207-215`) — source-verified.
- **Effective.** `storageCapacityAvailable` bounds real bushels; `binMixingDecision` refuses >2-point spread or cross-class co-storage at fresh entry (source-verified). The >2-point penalty is reachable through `manage_storage move`, which does **not** re-run the mixing gate (`storage.ts#moveStorageLot:1868-2096`), so Night `binMixingSpoilageShare` can price a spread created by a move (source-verified).
- **Observable and recoverable.** `get_storage_status` publishes `free`, `used`, `condition`, `prepFreshDaysRemaining`, `riskSummary` and `enablingTool` (`observe-views-slices.ts:127-165`); `binSafetyStatus` publishes advisory/loss-risk and enabling tool (`bin-entry.ts#binSafetyStatus:294-341`) (source-verified).
- **Settled and durable.** Overfill/unsafe/mismatch rejections return the original `state`, leaving cash, condition and inventory unchanged (`storage.ts:2635-2651, 2687-2702`) — source-verified.
- **Repeatable and economical.** The opening bin is reusable across years; no second bin can mint under the same id (`structures.ts:462-468`). Economics not probed.

## Gaps

**GB-OPEN-BIN-FAIL-LINK (High).** `failedStorageSpoilageFactor(state, structureId)` looks up the asset by `structure.infrastructureAssetId ?? structureId` (`infrastructure-assets.ts:1207-1225`). The opening `grain_bin_hopper` has no link, so the lookup key is `'grain_bin_hopper'`, which does not match the `grain_bin` asset id `'grain_bin'`. Result: factor is always 1 for the persona's bin. `store_grain`'s `STRUCTURE_FAILED` guard (`storage.ts:2435-2445`) and the Night `.25` step (`market-system.ts:630-632`) therefore cannot fire for grain in the opening bin. A caller also cannot "choose" a failed bin and be refused. See [findings-and-fixes.md](findings-and-fixes.md).

**GB-SILO-SEAM (High).** No silo structure means `structureId: 'silo'` resolves nowhere in `store_grain`; silo heating (`siloHeatingRisk` at `market-system.ts:654-662`) is instead applied to any wet lot in any bin, so the hopper bin silently inherits "silo" heating (source-verified).

Back to the [index](README.md).
