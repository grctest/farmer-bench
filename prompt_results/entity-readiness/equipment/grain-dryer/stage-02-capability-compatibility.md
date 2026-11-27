# Stage 2 — Capability and compatibility

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; all claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: grain-only handling profiles and a confined-space bin-entry gate exist in adjacent tools, but `dry_batch` itself does not refuse an already-dry lot, a wrong crop, or an unsafe/full destination; a non-bushel lot reaches a raw `RangeError` (harness fault). Controller coordination is real but asset-agnostic.
- Economic result: grader/price gates are live at sale; entity profitability **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Dryer accepts wet grain lots only, not roots/livestock products | source-verified | `dryGrainLot` refuses `lot.unit !== 'bu'` with `RangeError` `engine/drying.ts:344-346`; no crop-class check in `dryBatch` `tools/registry/storage.ts:377-424` | partial (unit check throws, crop check absent — DRYER-010) |
| Dryer gate accepts only lots above `safeStorageMoisture` | committed-artifact intent vs source | prompt §3.2 vs `dryBatch` `storage.ts:397-424` (no pre-gate; `estimateDrying` no-op for dry lots `drying.ts:92-95`) | **fail**: no specific refusal code for already-dry lot |
| `storageCapacityAvailable` gates the dried destination | source-verified | used by `store_grain` `storage.ts:1128-1131,1156-1159` and `estimateStorage` `:936-944`; **not** called by `dryBatch` `:377-595` | partial (DRYER-008) |
| `binEntryAllowed` gates the destination | source-verified | `engine/bin-entry.ts:77-84` called by `performBinEntry` from `enter_bin` `storage.ts:367-374`; checks oxygen/crust/harness/observer, **not** moisture/grade | partial |
| `grain_dryer_controller` automates only batches state supports | source-verified | `autoGrainDrying` selects any `unit==='bu' && moisture>15` lot `engine/automation-effects.ts:369-375`; no capacity/asset gate | **fail** (DRYER-004) |
| `storageToolEntries` exposes compatible handoff | source-verified | `storageToolEntries` `tools/registry/storage.ts:1014-1503` (`manage_storage`, `store_grain`, `store_root_crop`); handoff via `store_grain` capacity check + mixing gate `:1221-1246` | pass |

## Full trace

- **Public tool/action + exact schema** — `manage_storage` action `dry_batch`/`dry`, phase `M/A/E`, schema keys include `action`, `lotId`, `targetMoisturePct`, `availableHours`, `dryingTempC`, `exposureHours`, `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu` (`tools/input-schema-fallbacks.json`). `manage_storage enter_bin` requires `oxygenPct`, optional `crustedGrain`/`harnessUsed`/`standbyObserver` (`tools/registry/infrastructure.ts:42-56`). `store_grain` accepts `lotId`/`structureId` (`storage.ts:1045-1052`) [source-verified].
- **Registration / availability predicate** — one `manage_storage` entry (`storage.ts:1014-1043`), one `store_grain` (`:1044-1326`), one `store_root_crop` (`:1327-1503`), assembled via `TOOL_REGISTRY` `tools/registry.ts:380-429` with uniqueness `:432-441`; `availableToolsForState` `:498-517` has no dryer-specific availability predicate [source-verified].
- **Handler** — `manage_storage.invoke` dispatches by `action` (`storage.ts:1024-1041`); `dryBatch` resolves the lot, profile, target moisture and rate (`:383-405`); `enterBin` calls `performBinEntry` (`:361-374`); `store_grain` checks profile, unit, capacity, mixing and wet-holding (`:1053-1323`) [source-verified].
- **Engine mutation** — `dryBatch` replaces the lot with a dried/graded copy and posts a `storage`/`cash` fee pair (`storage.ts:460-486`, `:531-575`); `performBinEntry` records a `BinEntryState` and may post a dust/fire loss (`engine/bin-entry.ts:94-120`, `:204-260`); `store_grain` assigns `storageStructureId` (`:1301-1312`) [source-verified].
- **Scheduler / Night caller** — none for dry_batch (synchronous tool); controller dries at Night via `runNightAutomations` (`engine/automation.ts:518-550`); wet holding advances in market Night pass (`engine/market-system.ts:233`) [source-verified].
- **Persisted state + invariants** — lot `moisturePct`/`grade`/`wetHoldingHours`/`storageStructureId` in `InventoryLotState` (`engine/state/storage-state.ts:21-49`); `assertStateInvariants` checks wet-clock pairing `:380-401`, structure/unit match `:406-420`, safe-integer quantities `:892-902` [source-verified].
- **Observation / alert** — `get_storage_status` publishes per-lot moisture, wet clock, mycotoxin and sample-grade suspicion (`tools/registry/observability.ts:123-177`); `get_bin_safety_status` publishes dust/fire risk (`tools/registry/infrastructure.ts:250-305`) [source-verified].
- **Ledger / NAV settlement** — drying fee posts `storage` debit / `cash` credit (`storage.ts:460-474`); grade affects sale quote (`tools/registry/markets-tool-sell-spot.ts:391-432`) [source-verified].
- **Exact source symbols** — `dryBatch` (`tools/registry/storage.ts:377-595`); `dryGrainLot` (`engine/drying.ts:335-376`); `performBinEntry`/`binEntryAllowed` (`engine/bin-entry.ts:62-121`, `engine/drying.ts:740-754`); `storageCapacityAvailable` (`engine/storage-logistics.ts:229-234`); `autoGrainDrying` (`engine/automation-effects.ts:364-441`); `storageToolEntries` (`storage.ts:1014-1503`); `assertStateInvariants` (`engine/state/invariants.ts:370-425`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `manage_storage`/`store_grain` registered once with correct phase/domain [source-verified] |
| Reachable | Partially | lots/bins reachable; no dryer asset prerequisite; non-bu lot crashes [source-verified] |
| Executed | Pass | handler mutates lot and posts ledger [source-verified] |
| Effective | Partially | drying/grading real; destination not gated by dry_batch (DRYER-008) |
| Observable + recoverable | Pass | status tools and specific codes for storage/mixing; no already-dry code (DRYER-010) |
| Settled + durable | Pass | fee posts once; grade persists on lot [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-004 (High), DRYER-008 (Medium), DRYER-010 (Medium). See `findings-and-fixes.md`.
