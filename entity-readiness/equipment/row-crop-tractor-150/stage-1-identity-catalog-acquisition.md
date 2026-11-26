# Stage 1 — Identity, catalog and acquisition

**Stage verdict:** Functional for identity and the three price paths; Partially functional for NAV basis and lease state. Evidence `source-verified` / `committed-artifact`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `row_crop_tractor_150` loads once, T2 / 150 hp / 14 L/h / 250 L / 7-day lead | `catalog/data/equipment.json:31-57` (id at `:32`, name `:33`, tier `:35`, power `:37`, fuel `:42`, prices `:46-48`, lead `:55`, tank `:56`); `catalog/equipment.ts#parseEquipmentCatalog:164-197` (duplicate-id throw `:172-174`); `loadEquipmentCatalog:156-161` | `source-verified` + `committed-artifact` | Exposed | Pass |
| `EQUIPMENT_OPERATIONS` lists `transport_machine`; `validateMachine` admits it | `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8-29` (`transport_machine` at `:27`); `#validateMachine:200-221`; `#assertOperationCoverage:245-266` | `source-verified` | Exposed | Pass |
| `get_machinery_status` exposes condition, hours, delivered, service clock, resale/sale quote | `tools/registry/machinery.ts#get_machinery_status:184-305` (fields `:239-300`); registered once in `machineryToolEntries:180` and `registry.ts:169` | `source-verified` | Observable | Pass (cold-start field inverted — `RC150-002`) |
| `buy_machine` 7,000,000¢ new / 3,675,000¢ used / 157,500¢ lease; prices from catalog | `catalog/data/equipment.json:46-48`; `tools/registry/machinery.ts#buy_machine:309-506` (cost `:352-354`); `#lease_machine:683-840` (monthly `:705-725`, 12 payments `:763-779`) | `source-verified` | Executed / Effective | Pass |
| Used minted at condition 58 / 2000 h, not a caller value | `engine/machinery.ts#USED_MACHINE_CONDITION:335`; `machinery.ts:434-445` (`condition: used ? 58 : 100`, `engineHours: used ? 2000 : 0`, `lastServiceEngineHours` likewise) | `source-verified` | Executed | Pass |
| 7-day lead actually delays availability | `equipmentLeadTimeDays:348-365` (catalog value wins over T2 fallback 14); `machinery.ts:355,425-429` stamps `availableYearIndex/Day`; `machineDelivered:390-398`; `applyDeliveryNotices:machinery-system.ts:843-860` | `source-verified` | Effective | Pass |
| Cash, inventory and NAV post once | `applyEffects` posting at `machinery.ts:463-483` (`equipment`/`cash`); `equipment-acquisition.ts#buyMachine:17-44` (`cashAlreadyPosted`); `scoring.ts:461-464` NAV sums `resaleValueCents`; `ledger.ts#postLedgerEntry:132` | `source-verified` | Settled & durable | Pass |
| Used-mint NAV basis is condition-only, missing the 25% haircut | `machinery.ts:438-445` (no `realisticResaleValueCents`); `engine/machinery.ts#realisticResaleValueCents:305-315`, `#USED_MACHINE_SALE_HAIRCUT_PCT:1143` | `source-verified` | Settled | **Fail** — 3,675,000 × 58/100 = 2,131,500¢ minted vs haircut basis ≈1,598,625¢ (`RC150-009`) |
| Leased tractor is not stamped `leased`, so the auction guard is dead and repair basis collapses to 1¢ | `machinery.ts:785-811` (no `leased` on the machine object; `leased: true` only in returned `data` at `:821`); `machinery-auction.ts:44-49` checks `machine.leased === true`; `MachineState.leased?` at `state/land-state.ts:40` | `source-verified` | Effective | **Fail** (`RC150-010`) |

Source-derived arithmetic (no runtime implication): used 150-hp tractor condition-only mint `3,675,000 × 0.58 = 2,131,500¢`; engine sale-quote basis `appraisalResaleCents` with 25% haircut ≈ `2,131,500 × 0.75 = 1,598,625¢` before hours/age factors. Lease totals `157,500 × 12 = 1,890,000¢`, first month posted now and 11 scheduled at 30-day intervals (`machinery.ts:763-779`; settled by `finance/obligations-night.ts#machineryLeaseNight:335`).

## Full end-to-end trace

- **Public tool / exact schema:** `buy_machine` (`action: buy`, phase `M/A/E`, generated closed schema admits `equipmentId`/`equipment_id`, `machineId`/`machine_id`, `used`, `financed`, `options`/`optionIds`/`option_ids` — `tools/input-schema-fallbacks.json#tools.buy_machine`); `lease_machine` (`action: lease`, same phase, `equipmentId`, `used` n/a, `options`); `get_machinery_status` (`action: status`, phase `*`).
- **Registration / availability predicate:** each appears exactly once in `TOOL_REGISTRY` (`registry.ts#TOOL_REGISTRY:380-429`, `machineryToolEntries` spread at `:169`); uniqueness asserted at `registry.ts:431-441`; `providerVisibleTools:520-522` and `exportToolSchemas:586-615` publish them. `availableToolsForState:498-517` has no machinery predicate, so all three are always available in their phases.
- **Handler:** `buy_machine` invoke `machinery.ts:315-505`; `lease_machine` invoke `:689-838`; status invoke `:190-303`.
- **Engine mutation:** buy appends a `MachineState` with catalog-derived `equipmentId`, `purchaseCostCents`, condition/hours, lead stamp; lease appends a zero-basis machine plus 11 `lease_payment` scheduled rows; `buyMachine`/`sellMachine` in `equipment-acquisition.ts:17-68`.
- **Scheduler / Night caller:** `applyDeliveryNotices` (`machinery-system.ts:843-860`) surfaces `MACHINE_DELIVERED` on the Night tick; `machineDelivered` gates binding (`scheduler/machine-capability.ts:93-104`); `machineryLeaseNight` (`finance/obligations-night.ts:335`) settles lease payments.
- **Persisted state + invariants:** `machine.availableYearIndex/availableDay`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`; `assertStateInvariants` checks unique ids (`state/invariants.ts:795`) and safe-integer money (`state/invariants.ts:896-905`); `runTick` validates after every tick (`engine/tick.ts:102-104`).
- **Observation / alert:** status fields at `machinery.ts:239-300`; `MACHINE_DELIVERED` notice is **passive** (no `NOTICE_TOOL_BY_CODE` entry — `observe-alerts.ts:1495-1547`, `RC150-007`).
- **Ledger / NAV settlement:** `equipment`/`cash` debit/credit at `machinery.ts:463-480`, `applyEffects` recomputes `cash`; `scoring.ts:461-464` adds `resaleValueCents` to machinery NAV with 0.75 forced-liquidation haircut (`scoring.ts:658`).
- **Callers / rollback / duplicates / units:** catalog lookup fails `CATALOG_UNAVAILABLE`/`UNKNOWN_EQUIPMENT` (`:321-330`); duplicate id → `DUPLICATE_MACHINE` (`:359-363`); insufficient cash → `INSUFFICIENT_CASH` (`:418-424`) with unchanged state; integers from catalog; no caller-supplied price.

## Finding references

- `RC150-002` — cold-start risk inverted in status (High).
- `RC150-009` — used-mint NAV basis missing haircut (Medium).
- `RC150-010` — leased state not persisted; dead auction guard and 1¢ repair basis (Medium).
- `RC150-007` — delivery notice passive (Medium).
