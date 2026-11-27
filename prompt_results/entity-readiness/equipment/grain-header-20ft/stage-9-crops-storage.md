# Stage 9 — Interaction with crops, livestock and storage

**Verdict:** Partially functional. Harvest lots carry crop identity, moisture, grade and header-attributable loss; moisture/bin-safety gates are live. The advertised 18% mismatch loss is not reachable through the dispatcher path.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `harvest_field` (`input-schema-fallbacks.json#harvest_field` incl. `headerId`, settings); `manage_storage` actions `store_grain`, `dry_batch`, `bin_entry` (`tools/registry/storage.ts:1018+`; schema keys `lotId`, `bushels`, `destinationStructureId`, `moisturePct`, `oxygenPct`, `harnessUsed`, `standbyObserver`, `crustedGrain`) | source-verified |
| Registration / availability | `storageToolEntries` (`storage.ts`), `fieldWorkToolEntries`; domain `storage`/`field_work`, phase `M/A/E`; `TOOL_REGISTRY` unique | source-verified |
| Handler | `harvest_field` gate chain (`registry-work-order-harvest.ts`); storage bin capacity gate (`storage.ts:711-717,1128-1156`); `bin_entry` safety gate (`tools/registry/operations.ts:476`, `engine/bin-entry.ts:77`) | source-verified |
| Engine mutation | `harvestToInventory` (`engine/harvest.ts:418-...`) creates lot with quantity/value/moisture/grade; `applyHarvestWorkOrderCompletion` (`crop-completion.ts:1152-1214`); `storageCapacityAvailable` (`storage-logistics.ts`), `binEntryAllowed` (`engine/drying.ts:740-751`); `advanceWetHoldingClocks` (`engine/market-system.ts:233`) | source-verified |
| Scheduler / Night caller | scheduler completion (`scheduler/index.ts:1674`); market-system night pass advances wet holding (`market-system.ts:233`); `applyCombineLoss` machinery tick (`machinery-system.ts:298`) | source-verified |
| Persisted state + invariants | inventory lot `cropId`, `quantity`, `moisturePct`, `grade`, `testWeight`, `combineLossApplied`, `harvestReport` (`harvest.ts:41-90`; `crop-completion.ts:1152-1214`); integer quantity assert (`harvest.ts:438-440`) | source-verified |
| Observation / alert | `get_observation` storage view (`observe.ts:1013-1014` wetHoldingHours), lot grade/condition (`observe.ts:1533`), bin dust risk (`observe.ts:1453-1457`) | source-verified |
| Ledger / NAV settlement | lot value from crop price × settledValueFactor (`crop-completion.ts:1182-1184`); graded sale via `sell_spot`→`sellSpotLot` (`engine/markets.ts`); storage spoilage through storage-logistics | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Delivered lots carry crop identity, moisture, grade, header loss | `harvestToInventory` input fields (`harvest.ts:41-90`) and `harvestReport` (`crop-completion.ts:1185-1214`) | source-verified | Effective | PASS |
| `applyCombineLoss` / `combineLossFromSettings` debit integer bushels | `harvest.ts:434-440` rounding + safe-int; `crop-completion.ts:995-999,1155-1160`; `machinery-system.ts:796-808` | source-verified | Effective | PASS (live debit via `combineLossFromSettings`; tick path bypassed for flagged lots — F-06) |
| `storageCapacityAvailable` and `binEntryAllowed` gate wet/unsafe lot | `storage.ts:711-717,1128-1156` capacity; `drying.ts:740-751` safety (oxygen/crust/harness/observer) with live callers `bin-entry.ts:77`, `operations.ts:476` | source-verified | Reachable | PASS for stored/entered lots; note harvest lots are minted into inventory directly by completion, before `store_grain`. |
| `advanceWetHoldingClocks` starts for above-safe-moisture grain | live call `market-system.ts:233` with elapsedHours; gate derived from moisture | source-verified | Executed | PASS |
| Corn header on soybeans = real 18% loss via `headerMismatchOutcome`, not a notice | constant `HEADER_MISMATCH_LOSS_PCT=18` (`harvest.ts:263`), pricing `:280-294`, applied in `harvestToInventory` when `headerMismatch===true` (`:430-437`). **No writer sets `headerMismatch:true`**: live path rejects mismatch at order creation (`registry-work-order-harvest.ts:123-139,144-159`) and activation (`machine-capability.ts:169-200`), only reporting `mismatchLossPct` in rejection data. | source-verified | Effective | **FAIL (F-05)** |
| Grain not duplicated between bin and livestock ration | `consumeInventoryQuantity` single-source inventory consumption (`engine/storage-logistics.ts`), feed paths consume lots; no second mint on this path | source-verified | Settled | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (F-05) · Observable PASS · Settled PASS · Repeatable PARTIAL.

## Findings
F-05 (High), F-06 (Medium). See `findings-and-fixes.md`.
