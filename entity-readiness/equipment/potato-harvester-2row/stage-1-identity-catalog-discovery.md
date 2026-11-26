# Stage 1 — Identity, catalog and discovery

**Stage verdict:** Functional. All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, canonical opening day 1, 365-day / 1460-tick horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Exactly one catalog entry with the literals: `potato_harvester_2row`, "Potato harvester (2-row trailed)", `specialist`/`T2`/`tractor`, `required_power_hp=150`, `working_width_m=1.8`, `acres_per_hour=2`, capabilities `['harvest']`, `crop_scope=['potato']`, 6,800,000 / 3,570,000 / 153,000¢, `lead_time_days=35`, `fuel_capacity_l=null` | `catalog/data/equipment.json#machines[id=potato_harvester_2row]` | `source-verified` | Exposed | Pass — one entry; beet lifter is a distinct T3/`sugar_beet` entry (42-day lead) |
| Loader rejects duplicates, validates numeric ranges and tractor power, enforces operation coverage | `catalog/equipment.ts#parseEquipmentCatalog:164-197`, `#validateMachine:200-221`, `#assertNoOrphanImplements:224-242`, `#assertOperationCoverage:245-266`, `#EQUIPMENT_OPERATIONS:8-29` | `source-verified` | Exposed | Pass — `harvest` is in the closed operation union; `mount:'tractor'` requires `required_power_hp` (present: 150) and a ≥150 hp tractor exists (`row_crop_tractor_150`) |
| Provider-visible machinery surface, one registration, no placeholder/shadow | `tools/registry/machinery.ts#machineryToolEntries:180`; `tools/registry.ts#TOOL_REGISTRY:380-429`, duplicate guard `:432-441`, `#providerVisibleTools:520-522`, `#PLACEHOLDER_TOOL_NAMES:565-568`, `#exportToolSchemas:586-644` | `source-verified` | Exposed | Pass — `get_machinery_status`, `buy_machine`, `lease_machine`, `sell_machine` each appear once |
| Discovery readouts expose identity, scope and price triplet | `tools/registry/machinery.ts#get_machinery_status:184-305` (`equipmentId:241`, `resaleValueCents:291`, `fullConditionValueCents:292`, `saleQuoteCents:294`, `conditionAtResaleCents:296-299`); `engine/scoring.ts:461-462` | `source-verified` | Observable | Pass for identity; `coldStartRiskPct` readout defect is `PH2-004` (stage 9) |
| `acres_per_hour` consumed by catalog economics only, not work-order planning | `catalog/economics.ts#representativeMachineHoursPerHa:148-163` vs `tools/registry-work-orders.ts:317-319`; no `acres_per_hour` reader in `engine/scheduler` | `source-verified` | Effective | **Partial — `PH2-002` (High)** |

## Full end-to-end trace

- **Public tool / exact schema:** `get_machinery_status` (action `status`, phase `*`, generated closed schema derived from `tools/input-schema-fallbacks.json`); `buy_machine` / `lease_machine` / `sell_machine` (actions `buy`/`lease`/`sell`, phase `M/A/E`, generated closed schemas admitting `equipmentId`/`equipment_id`, `machineId`/`machine_id`, `used`, `financed`, `options`/`optionIds`/`option_ids`). Dispatch validation at `runner/tool-validation.ts#validateToolArgs:39`; alias mirroring at `tools/registry-types.ts#normalizeToolArgKeys:276-304`, applied at `runner/dispatcher.ts:1385-1389`.
- **Registration / availability predicate:** single `machineryToolEntries` spread at `tools/registry.ts:169`; no machinery `available`/`prerequisite` in `availableToolsForState:498-517`; provider visibility at `:520-522`; schemas exported at `:586-644`.
- **Handler:** `get_machinery_status` projects catalog-derived machine facts; no handler mints `potato_harvester_2row` values that are not in the catalog.
- **Engine mutation:** none (read-only tool). Acquisition mutations are stage 2.
- **Scheduler / Night caller:** identity is consumed by `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-220`) and `engine/scheduler/index.ts:691-710`; no Night mutation of catalog identity.
- **Persisted state + invariants:** `machine.equipmentId` stamps the catalog id; unique IDs checked by `engine/state/invariants.ts:795-805`, money/condition by `:896-905` and `#assertSafeInteger`.
- **Observation / alert:** `get_machinery_status` plus `buildObservation` machine slice (`engine/observe-views.ts:1208-1215`); no cure/grade-risk readout (`PH2-010`).
- **Ledger / NAV settlement:** identity feeds `engine/scoring.ts:461-462` machinery NAV bucket.
- **Callers / rollback / duplicates / units:** catalogue loader fails closed on duplicate or orphan; no duplicate tool registration; no caller-controlled price at discovery. Source-only: no runtime probe.

## Finding references

- `PH2-002` — catalog 2 ac/h / 1.8 m never reach work-order physics (High; stages 3/6/13).
- `PH2-004` — cold-start status readout fault (High; stage 9).
- `PH2-010` — cure/grade risk not observable (Medium; stage 10).
