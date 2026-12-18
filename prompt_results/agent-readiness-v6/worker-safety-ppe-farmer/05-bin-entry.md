# Stage 5 — Bin entry

**Stage verdict: Partially functional.** Both public paths (`bin_entry` and `manage_storage action=enter_bin`) converge on `engine/bin-entry.ts#performBinEntry`, with state-derived oxygen/harness/observer/crust gates, denial notices, unique entry ids, dust/fire loss posting and an invariant. Two gaps: the two paths feed *different air inputs* into the shared engine (WS-05), and the oxygen gate can never fire from agent-reachable state (WS-10). The `bin_entry` description also overstates the denied-entry consequence (WS-08).

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `bin_entry` registered once, operations domain, order 59.8, M/A/E | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (line 666) | source-verified | pass |
| `manage_storage action=enter_bin` dispatches to the same engine path | `src/farmbench/tools/registry/storage.ts#storageToolEntries` line 2382 → `#enterBin` line 1026 | source-verified | pass |
| Both paths validate caller shapes through `resolveBinEntryInput` before entry | `src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput` (line 83); `operations.ts` line 674; `storage.ts` line 1032 | source-verified | pass |
| Oxygen/crust/harness/observer derives from persisted state; caller attestations ignored and echoed | `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` (lines 61–126), `#BIN_ENTRY_SAFE_OXYGEN_PCT` (line 39) | source-verified | pass |
| Gate implementation requires oxygen ≥19.5%, no crust, harness and standby observer | `src/farmbench/engine/drying.ts#binEntryAllowed` (line 1863) | source-verified | pass |
| Standby observer must be an available, non-owner hired worker; assigned through `manage_storage action=assign_bin_observer` | `src/farmbench/tools/registry/storage.ts#assignBinObserver` (lines 1056–1113) | source-verified | pass |
| Harness gate satisfiable by stocked `fall_harness` PPE (public `buy_ppe`) | `bin-entry.ts#resolveBinEntrySafety` lines 80–85 | source-verified | pass |
| Crusting derived from persisted lot `wetHoldingHours > wetHoldingLimitHours` | `bin-entry.ts#performBinEntry` lines 207–215 | source-verified | pass |
| Denied entry records `BIN_ENTRY_DENIED` notice (no incident cost/count) | `bin-entry.ts` lines 242–263 | source-verified | pass (code) / **WS-08** (doc drift) |
| High-risk allowed entry posts 10% value + 2% bushels loss, regrades `smoke_damaged`, unique id, 40-record cap | `bin-entry.ts#recordBinEntry` (line 344), `#BIN_DUST_FIRE_LOSS_THRESHOLD` (line 143), `#MAX_BIN_ENTRIES` (line 140) | source-verified | pass |
| Invariant validates entry state and is called from the hub | `bin-entry.ts#assertBinEntryState` (line 444); `engine/state/invariants.ts` lines 12, 234 | source-verified | pass |
| `bin_entry` uses live weather `tMaxC` / `relativeHumidityPct` as air | `operations.ts` lines 679–694 | source-verified | **WS-05** |
| `enter_bin` and `get_bin_safety_status` use `storageAirForDay` = mean(tMin,tMax) / weather RH | `storage.ts#enterBin` line 1041; `infrastructure.ts` line 537; `engine/storage-logistics.ts#storageAirForDay` lines 282–312 | source-verified | **WS-05** |
| No public tool writes `binEntrySafety.oxygenPct`; gate always falls back to 21% fresh air | grep of `src/farmbench` finds writers only for `standbyObserverId` (`storage.ts` line 1106); `resolveBinEntrySafety` lines 65–73 | source-verified | **WS-10** |
| `get_bin_safety_status` discloses per-lot pre-entry gates and dust/fire risk | `infrastructure.ts` lines 550–585 | source-verified | pass |

## Complete trace

**Public tool / action + schema.** `bin_entry` (`action:'bin_entry'`, M/A/E; provider keys include `lotId`/`lot_id`, `oxygenPct`, `crustedGrain`, `harnessUsed`, `standbyObserver`, `grainTemperatureC`, `days`, plus generic identity keys). `manage_storage` (`action:'manage'`, order 25, M/A/E) supports `enter_bin`, `assign_bin_observer`, `bin_prep_status` (`storage.ts` line 2353). `get_bin_safety_status` (`*`, keys `lotId`, `structureId`). Exact key lists: `input-schema-fallbacks.json#tools.{bin_entry,manage_storage,get_bin_safety_status}`.

**Registration and availability predicate.** `registry.ts#TOOL_REGISTRY` (line 844), `TOOL_BY_NAME` (line 908), `availableToolsForState` (line 1054). Neither entry has a domain prerequisite; both are admitted in M/A/E. Source-verified.

**Handler.** `operations.ts` line 672 (`resolveBinEntryInput` → `weatherForRunDay` → `performBinEntry`) and `storage.ts#enterBin` line 1026 (`resolveBinEntryInput` → `storageAirForDay({}, storageWeather(...))` → `performBinEntry`). Source-verified.

**Engine mutation.** `performBinEntry` stamps missing grain atmosphere on the lot, emits a denial notice when the gate fails, always calls `recordBinEntry`, and for allowed high-risk entries posts the dust/fire ledger loss and regrades the lot. `recordBinEntry` derives its unique id from the persisted high-water suffix for the year/day. Source-verified.

**Scheduler / Night caller.** No scheduler or Night caller is required: entry is a synchronous tool mutation. Persisted atmosphere is consumed later by Night heating and the sale-grade gate (`bin-entry.ts` lines 222–241 comment; `lat.md/environmental-systems.md` line 49). Source-verified.

**Persisted state and invariants.** `extendedSystems.binEntries` (≤40) and `extendedSystems.binEntrySafety.{oxygenPct,harnessLotId,standbyObserverId}`; `invariants.ts#assertStateInvariants` calls `assertBinEntryState` (line 234). Source-verified.

**Observation / alert.** `get_bin_safety_status` reports `entrySafety` (oxygen source, harness, observer) and per-lot `binEntry` verdict plus dust/fire risk and `enablingTool: 'bin_entry'` (`infrastructure.ts` lines 558–584); denial notice carries `enablingTool: 'manage_storage'`. Source-verified.

**Ledger / NAV settlement.** Dust/fire loss posts `losses` debit / `inventory` credit (`bin-entry.ts` lines 403–411) and reduces lot `quantity`/`valueCents`, so NAV inventory and cash accounts stay reconciled through `ledger.ts#postLedgerEntry` (line 150) / `scoring.ts#scoreFarmRun` (line 1291). Denied entry posts no ledger cost. Source-verified.

**Exact source symbols (index):** `tools/registry/operations.ts#bin_entry`; `tools/registry/storage.ts#enterBin#assignBinObserver#storageToolEntries`; `tools/registry/infrastructure.ts#resolveBinEntryInput#get_bin_safety_status`; `engine/bin-entry.ts#performBinEntry#recordBinEntry#resolveBinEntrySafety#binDustFireRisk#assertBinEntryState`; `engine/drying.ts#binEntryAllowed`; `engine/storage-logistics.ts#storageAirForDay`; `engine/state/invariants.ts#assertStateInvariants`.

## Resolved since prior audit (this stage)

- **Bin-entry parity via `performBinEntry`** — both public handlers now call the same engine function with the same gate resolution. Source-verified. The remaining split is the *air input* passed into that function (WS-05), not the gate logic.
