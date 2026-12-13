# Stage 5 - Bin entry

Persona gates confined-space entry into grain bins. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Path | Source | Phase |
| --- | --- | --- |
| `bin_entry` | `src/farmbench/tools/registry/operations.ts:632-676` | `M/A/E` |
| `manage_storage action=enter_bin` | `src/farmbench/tools/registry/storage.ts:2374-2376` -> `enterBin` (`1017-1046`) | `M/A/E` |
| `manage_storage action=assign_bin_observer` | `storage.ts:1055-1106` | `M/A/E` |
| `get_bin_safety_status` | `src/farmbench/tools/registry/infrastructure.ts:479-570` | `*` |
| Shared engine | `src/farmbench/engine/bin-entry.ts#performBinEntry` (`181-300`), `#recordBinEntry` (`353-450`), `#resolveBinEntrySafety` (`63-128`) | - |
| Caller-shape validation | `src/farmbench/tools/registry/infrastructure.ts#resolveBinEntryInput` (`76-120`) | - |
| Atmosphere gate | `src/farmbench/engine/drying.ts#binEntryAllowed` (`1860-1881`) | - |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | both handlers registered once; `bin_entry` schema admits `lot_id` | pass | registry entries | source-verified |
| Exposed | `manage_storage` schema admits `lot_id` for `enter_bin` | **fail** - `lot_id` is dropped from the provider schema (WS-07, Medium) | `mutationToolArgKeys` | source-verified |
| Reachable | lot must exist with quantity > 0; gates enforced | pass | `performBinEntry` (`195-220`) | source-verified |
| Executed | one shared consequence path for both handlers | pass | `performBinEntry` | source-verified |
| Effective | caller oxygen/harness/observer/crusting attestations ignored and echoed | pass | `resolveBinEntrySafety` (`103-113`), `resolveBinEntryInput` | source-verified |
| Effective | oxygen authority | **partial** - no writer ever persists an oxygen probe; always the 21% default (WS-08, Medium) | `BIN_ENTRY_SAFE_OXYGEN_PCT` (`38`), no `binEntrySafety.oxygenPct` writer | source-verified |
| Effective | harness and observer come from persisted state | pass | `76-102` | source-verified |
| Effective | dust/fire consequence: risk > 60 -> 10% value + 2% quantity loss, `smoke_damaged`, balanced `losses`/`inventory` | pass | `recordBinEntry` (`397-449`) | source-verified |
| Observable | denied entry is recorded with reasons | pass (notice `BIN_ENTRY_DENIED`) | `250-271` | source-verified |
| Observable | tool description matches behavior | **fail** - `bin_entry` says a denied entry records a safety incident; the code deliberately does not book the incident cost (WS-06) | `operations.ts:639-640` vs `bin-entry.ts:250-252` | source-verified |
| Effective | same lot/day previews the same risk on both paths | **fail** - `bin_entry` uses `tMaxC`, `manage_storage enter_bin` and `get_bin_safety_status` use the mean of `tMinC/tMaxC` (WS-05, Medium) | `operations.ts:652-662`, `storage.ts:1033-1034`, `infrastructure.ts:506-521`, `storage-logistics.ts:286-316` | source-verified |
| Settled | one balanced ledger posting per loss | pass | `412-420` | source-verified |
| Durable | 40-entry cap, unique ids, validated fields | pass | `recordBinEntry` (`367-389`), `assertBinEntryState` (`453-481`), `invariants.ts:208` | source-verified |

## Trace

1. **Boundary.** `resolveBinEntryInput` refuses malformed attestations (non-numeric `oxygenPct`, non-boolean flags) but otherwise replaces them with state-derived values; `resolveBinEntrySafety` echoes supplied keys as `ignoredArgs`.
2. **Safety sources.** Oxygen: persisted `binEntrySafety.oxygenPct` if a finite 0-100 number exists, else 21. Harness: an inventory lot whose product id is the persisted harness lot or matches `/harness/i`, or a stocked `fall_harness` PPE line with at least one allocated unit. Observer: `binEntrySafety.standbyObserverId` must be an employed, uninjured, un-ill, non-resigned, not-on-time-off, non-owner worker with fatigue < 90 (`bin-entry.ts:88-102`).
3. **Observer writer.** `manage_storage action=assign_bin_observer` is the only writer of `binEntrySafety` (`storage.ts:1096-1099`); there is no writer for `oxygenPct` or `harnessLotId`.
4. **Gate.** `performBinEntry` validates the lot, derives crusting from the persisted wet-holding limit, calls `binEntryAllowed` (oxygen < 19.5, crusted, no harness, no observer), persists the lot's grain temperature/humidity if unrecorded, and records the entry (allowed or denied).
5. **Consequence.** An allowed entry with risk > 60 loses `min(quantity, round(quantity*0.02))` bushels plus 10% of lot value, stamps grade `smoke_damaged`, posts `losses` debit / `inventory` credit, and files `BIN_DUST_FIRE_LOSS`. The loss is deterministic per entry, not once-keyed by lot/day.
6. **Parity.** Both public handlers call the same `performBinEntry`, so gates and consequences agree; only the air source differs (tMax versus mean) and the provider schema differs (lot addressable only through `bin_entry`).
7. **Invariants.** `assertBinEntryState` bounds the record list at 40, requires non-blank ids, valid day/year and a bounded risk index (`453-481`), and is invoked by `assertStateInvariants` (`invariants.ts:208`).

## Notes

- Because the loss is deterministic and not once-keyed, re-entering the same high-risk bin repeatedly burns 10% of the remaining lot value each time.
- `performBinEntry`'s `recorded` flag matches on `lotId` and `day` without the year index (`bin-entry.ts:290-293`), so an entry from the same day of a prior year would read as recorded today.
