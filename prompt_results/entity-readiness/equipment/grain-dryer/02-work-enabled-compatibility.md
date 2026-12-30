# 02 — Capability and compatibility

## Scope

Wet grain-only acceptance, refusal codes for already-dry/non-grain lots, the
destination capacity/safety gate, `binEntryAllowed`'s intended boundary, the
controller's dryable-batch gate and the storage handoff surface.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Grain-only | `manage_storage action=dry_batch` (`lotId`) | `storageToolEntries` 25, `M/A/E` | `dryBatch` | rejects `lot.unit !== 'bu'` with `NON_GRAIN_LOT`; missing handling profile with `GRAIN_HANDLING_PROFILE_UNAVAILABLE`; `moisturePct <= target` with `ALREADY_DRY` | no mutation on reject | `get_storage_status` `lots` | none | `src/farmbench/tools/registry/storage.ts#dryBatch` | `source-verified` |
| Destination capacity | `dry_batch` optional `structureId` | same | `dryBatch` | `storageCapacityAvailable(used, destination.capacity)`; `safeStorageMoisture` | lot unchanged on reject | `dryingRows`, `store_grain` | none | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | `source-verified` |
| Bin-entry safety | `manage_storage action=enter_bin` | same | `enterBin` | `binEntryAllowed` (oxygen, crusting, harness, observer) | worker-safety stamp | `get_bin_safety_status` | none | `src/farmbench/engine/drying.ts#binEntryAllowed` | `source-verified` |
| Controller batch gate | `buy_automation` + `set_automation`; Night | `automation-effects.ts` | `autoGrainDrying` | requires persisted dryer, serviced, `unit === 'bu'`, `moisture > safeMax`; `planDryerBatch` | batch queue, lot moisture | `AUTOMATION_GRAIN_DRIED` notice | fuel_expense/cash once-key | `src/farmbench/engine/automation-effects.ts#autoGrainDrying` | `source-verified` |
| Storage handoff | `store_grain` (`lotId`, `structureId`) | `storageToolEntries` 26 | `store_grain` handler | counts bushel occupancy, `storageCapacityAvailable` | `storageStructureId`, `storageQuality` | `get_storage_status` | none | `src/farmbench/tools/registry/storage.ts#storageToolEntries` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | yes | `manage_storage`, `store_grain`, `get_storage_status` visible |
| Reachable | yes | M/A/E, no domain prerequisite, no hidden state |
| Executed | yes | distinct specific refusal codes; no state on reject |
| Effective | yes | destination overfill and unsafe target refused with `UNSAFE_STORAGE` |
| Observable | yes | codes carry `reason`/`redirect`; `store_grain` handoff |
| Settled / durable | n/a | lot records persist |
| Repeatable | yes | `ALREADY_DRY` on a second pass |

## Boundary note

`binEntryAllowed` is a confined-space human-entry guard and, by documentation
(`lat.md/machinery-labor.md`), intentionally does **not** decide lot intake;
`storageCapacityAvailable` is the produce gate. The prompt's phrasing
("`storageCapacityAvailable` and `binEntryAllowed` gate the destination") is
satisfied in the documented sense (capacity gates; entry safety is separate).

## Status

- Outcome: **Functional** (core gates). The controller is reachable but its
  purchase gate is GD-11.
