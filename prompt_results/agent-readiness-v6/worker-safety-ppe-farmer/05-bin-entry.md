# 05 — Bin entry

## Persona intent checked here

Gate confined-space grain-bin entry on oxygen, crusting, harness and a live standby observer, record denied entries safely, price dust/fire loss, and keep both public entry surfaces at parity.

## Tools, schema and registration

| Public tool / action | Provider schema keys | Phase | Handler |
|---|---|---|---|
| `bin_entry` | `lot_id`/`lotId`, `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver`, `grainTemperatureC`, `structure_id`, … | M/A/E | `operationsToolEntries` (`tools/registry/operations.ts:727`) |
| `manage_storage action=enter_bin` | same shared keys plus `action` | M/A/E | `storageToolEntries` (`tools/registry/storage.ts:2593`, `enterBin` at 1039) |
| `manage_storage action=assign_bin_observer` | `worker_id`/`workerId` | M/A/E | `assignBinObserver` (`storage.ts:1135`) |
| `get_bin_safety_status` | `lot_id`/`lotId`, `structure_id` | `*` | `infrastructureToolEntries` (`infrastructure.ts:539`) |

## Shared engine path

- `resolveBinEntryInput` (`tools/registry/infrastructure.ts:92`) validates caller attestation shapes for both tools, then `resolveBinEntrySafety` (`engine/bin-entry.ts:62`) derives `oxygenPct` from a persisted probe or the fresh-air default `21`, harness from a persisted harness lot or `fall_harness` PPE stock, and the observer from the persisted `standbyObserverId` (must be an available, non-owner employed hand). Caller `oxygenPct`/`crustedGrain`/`harnessUsed`/`standbyObserver` are echoed in `ignoredArgs`, never trusted.
- `binEntryAllowed` (`engine/drying.ts:1946`) denies oxygen < 19.5 %, crusted grain, missing harness or missing observer; `performBinEntry` (`bin-entry.ts:177`) derives crusting from the lot's `wetHoldingHours > wetHoldingLimitHours`, persists the entry atmosphere, emits a `BIN_ENTRY_DENIED` notice on refusal (not a `recordSafetyIncident` charge) and records the attempt via `recordBinEntry` (`bin-entry.ts:345`).
- `recordBinEntry` allocates a per-day sequence id `BIN-ENTRY-<year>-<day>-<n>`, caps history at `MAX_BIN_ENTRIES = 40`, and when the dust/fire index exceeds `60` destroys 2 % of bushels and 10 % of lot value, regrades `smoke_damaged`, and posts a balanced `losses`/`inventory` ledger entry. `binDustFireRisk` (`bin-entry.ts:158`) reuses the mycotoxin moisture/temperature/wet-hours curve with a humidity multiplier.
- `assertBinEntryState` (`bin-entry.ts:445`) is registered in `assertStateInvariants` (`engine/state/invariants.ts:227`) and runs after every tool mutation and tick.

## Parity defect

- **F-01**: `manage_storage action=enter_bin` calls `authorizeStorageEntry` (`engine/infrastructure-assets.ts:2335`) for lots that carry a `storageStructureId` — refusing at/above `STORAGE_DUST_REFUSAL_THRESHOLD` and warning when advisory — before entering `performBinEntry`. The `bin_entry` handler jumps straight to `performBinEntry`, so the structure dust-load gate and dust warning are **not** enforced on that surface. Everything else (safety resolution, record, loss, invariant) is shared.
- **F-08**: the `bin_entry` tool description says "a denied entry records a safety incident", but the engine deliberately records a denial notice without calling `recordSafetyIncident` (no incident increment and no 5,000c cost). `get_safety_status.recentNotices` also filters out `BIN_ENTRY_DENIED` and `BIN_DUST_FIRE_LOSS`.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| Caller oxygen/harness/observer attestations are ignored and echoed | `engine/bin-entry.ts#resolveBinEntrySafety` (62) | source-verified |
| Oxygen/gate thresholds (21 % default, <19.5 deny) | `engine/bin-entry.ts#BIN_ENTRY_SAFE_OXYGEN_PCT`, `engine/drying.ts#binEntryAllowed` | source-verified |
| Both tools share `performBinEntry` / `recordBinEntry` | `operations.ts` (727), `storage.ts` (1039), `engine/bin-entry.ts` (177, 345) | source-verified |
| `manage_storage` alone applies the structure dust gate | `storage.ts#enterBin` (1039) → `infrastructure-assets.ts#authorizeStorageEntry` (2335) | source-verified |
| Dust/fire loss threshold, shares and ledger posting | `engine/bin-entry.ts#recordBinEntry` (345) | source-verified |
| Bin-entry invariants are registered | `engine/state/invariants.ts` (227) | source-verified |
| Denied entry is a notice, not a `security` incident | `engine/bin-entry.ts#performBinEntry` (177) | source-verified |

## Stage assessment

- **Exposed / reachable**: pass for both handlers.
- **Executed / effective**: pass on the safety gates and loss path; **partial parity** because of F-01.
- **Observable / recoverable**: partial — denials name `manage_storage`, but `get_safety_status` does not surface them and the tool description overclaims an incident (F-08).
- **Settled / durable**: pass — balanced ledger entry, bounded state, invariant coverage.
- **Runtime**: not probed.

## Post-remediation status (2026-12-31)

The Stage assessment above is the pre-remediation snapshot. F-01 is implemented and verified: both `bin_entry` and `manage_storage action=enter_bin` call the shared `gateAndPerformBinEntry` authority, so the structure dust-load gate applies to both surfaces. F-08 is implemented and verified: the `bin_entry` description now describes the safe-denial `BIN_ENTRY_DENIED` notice rather than a safety incident, and `get_safety_status` surfaces the notice.

