# Gate 6 — Observable and actionable

**Gate verdict: PASS for wet-holding, heating, dust warning, pest, entry and due-inspection alerts; PARTIAL for explosion cleanup and dryer condition.**

## Observation inventory (source-verified)

| Consequence | Observation | Fields | Source |
|---|---|---|---|
| Wet holding limit | `WET_HOLDING_LIMIT` notice | lot, limit hours, action | market-system |
| Heating | `SILO_HEATING` notice with realized loss cents and `manage_storage` | lot, bushels, cents | market-system |
| Dust | `STORAGE_DUST_WARNING` at ≥40, refusal at ≥60 | structure, load, enabling tool | infrastructure Night |
| Explosion | `STORAGE_EXPLOSION` notice with condition points, lot loss, cleanup instructions | full | `applyStorageExplosion` |
| Entry refusal | `BIN_ENTRY_DENIED` notice with reasons | lot, reasons | [[src/farmbench/engine/bin-entry.ts#performBinEntry]] |
| Pest spread | `STORAGE_PEST_SPREAD` notice; buyer refusal at sale | structure/lot | storage-logistics |
| Infra due | due notices for day 160/210; status tool | asset, due | infrastructure |
| Prep freshness | `bin_prep_status` action in `manage_storage` | structure, fresh days | storage tool |
| Dryer | persisted condition shown only in dryer status; **no service action** | n/a | infrastructure |
| Dryer derate | **no caller** | n/a | `dryerServiceAdjustedBatch` |

## Gaps

- The explosion notice names `cleanStorageStructure`, which no tool exposes (P6-01).
- Dust load can only rise; the warning never resolves.
- The dryer condition/derate is not surfaced because there is nothing to surface at open.

## Evidence

Source-verified. Whether agents notice: **not re-probed**.
