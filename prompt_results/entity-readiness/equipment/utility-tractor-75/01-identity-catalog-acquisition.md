# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** (technical mechanics wired; used-market valuation misleading). Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

| Knob | Value |
|---|---|
| Seed | `ut75-audit-2026` (fixed for arithmetic only; nothing was executed) |
| Ruleset | `realism_v1` (the only ruleset `resolveRunConfig` resolves) |
| Opening scenario | Canonical `standard` opening (`CANONICAL_OPENING_ID`), which already carries `utility_tractor_75` at condition 65 / 3,200 h |
| Horizon | 365 days = 1,460 ticks (one crop year), with year-2 persistence reasoned about where relevant |
| Probe | None authorised; runtime behaviour is **not re-probed** |

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | One catalog row and one tool registration per action; `get_machinery_status` is phase `'*'` and provider-visible. |
| Reachable | PARTIAL | Prices and lead time are reachable only while the farm owns no `utility_tractor_75`: `duplicateEquipmentAcquisition` refuses a second unit (`DUPLICATE_EQUIPMENT`). The canonical opening already owns one. |
| Executed | PASS | `buy_machine`/`lease_machine` handlers run the documented engine writers; no caller price is read. |
| Effective | PARTIAL | Acquisition posts cash once, but a used unit is minted at NAV 609,000c against a 1,470,000c price (UT-H3). |
| Observable and recoverable | PASS | Status exposes condition, hours, fuel, grounded, delivered, lease expiry; refusals carry enabling tools. |
| Settled and durable | PASS | Ledger postings are balanced; machine records persist; invariants cover ids, condition and money. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed; economic result is negative on source arithmetic for the used option. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `buy_machine` (`machineryToolEntries`, order 44, action `buy`, phase `M/A/E`); `lease_machine` (order 68, action `lease`); `sell_machine` (order 45, action `sell`); `get_machinery_status` (order 43, action `status`, phase `'*'`). Generated provider schemas come from `TOOL_ARG_KEYS_BY_NAME` plus `DEALER_HANDLER_ARG_KEYS`: `equipmentId`/`equipment_id`, `used`, `financed`, `options`/`optionIds`/`option_ids`, `recommendationId`, plus the shared `machineId`/`machine_id` (echoed as ignored), `dry_run` (machinery is a `DRY_RUN_DOMAINS` member). |
| Registration and availability predicate | `TOOL_REGISTRY` holds exactly one entry per name (checked by name count across `src/farmbench/tools`); `availableToolsForState` has no `available()` predicate on these entries, so they are visible whenever the phase matches. `hire_contractor` is the only machinery entry with an availability gate (`externalLaborAllowed`). |
| Handler | Inline `invoke` in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy at the order-44 entry, sell at order 45, lease at order 68, status at order 43). |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` appends the `MachineState` and records tax basis; `#leaseMachineCostCents` prices the lease; `#sellMachine` removes the asset. The buy handler mints `condition: used ? USED_MACHINE_CONDITION : 100` and `engineHours: used ? 2000 : 0`, with `lastServiceEngineHours` equal to the same hours. |
| Scheduler/Night caller | Delivery notices in `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices`; lease payments and repossession in `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight`; a second repossession path `src/farmbench/engine/machinery-system.ts#repossessExpiredLeases`. |
| Persisted state and invariants | `state.machinery.machines[]` (`MachineState`), `programsState.funds` tax-basis entries, `state.scheduled[]` `lease_payment` items, `state.machineAuctions[]`. Invariants: unique machine ids, condition 0..100 (`assertConditions`), non-negative resale/purchase values, lay-up structure references. |
| Observation | `get_machinery_status` rows (condition, engine hours, hours/km to service, fuel, cold risk, lease expiry, configure, resale/sale quote); acquisition result payloads; `EQUIPMENT_ACQUISITION` notice only when the optional acquisition seam exists. |
| Ledger/NAV settlement | Buy: `equipment` debit / `cash` credit. Lease: `rent` debit / `cash` credit for month 1 and each scheduled month. Sale: `cash` debit, `equipment` credit, `other_income` or `equipment_disposal_loss` balancing. NAV machinery bucket = Σ `machine.resaleValueCents` in `src/farmbench/engine/scoring.ts#collectRawSums`. |
| Exact source symbols | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`; `src/farmbench/catalog/data/equipment.json` row `utility_tractor_75`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, `#USED_MACHINE_CONDITION`, `#realisticResaleValueCents`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight`. |
| Evidence class | Source-verified (catalog row read directly; no runtime probe). |

## Entity-specific checks

- **Identity loads once.** `equipment.json` has exactly one `machines[]` row with id `utility_tractor_75`: name `Utility tractor (75 hp)`, kind `tractor`, tier `T1`, mount `self_propelled`, `power_hp` 75, `working_speed_kph` 30, `fuel_l_per_hour` 7, `fuel_capacity_l` 70, `capabilities: ["transport_machine"]`, `crop_scope: []`, `lead_time_days: 0`, prices 2,800,000 / 1,470,000 / 63,000. `parseEquipmentCatalog` rejects duplicate ids, and `validateMachine` passes it (positive power, non-header, no tractor-mount requirement).
- **Starting fleet.** The same id appears in `starting_fleet` at condition 65, 3,200 h, catalog resale anchor 1,800,000c. `buildStartingState` (via `withRecomputedResale`) persists the appraisal quote, not the anchor: full-condition basis 2,769,231c, then condition 65 × hours wear 0.6 × age 3 y aging 0.15 × 0.75 haircut = **337,500c**. The catalog anchor is therefore not the opening NAV.
- **Lead time.** `equipmentLeadTimeDays` returns the catalog `0` for new and lease paths; the used path is explicitly forced to `0`. All three are yard-immediate, so `availableYearIndex/Day` are not stamped.
- **Used mint.** `used` is a caller market choice, but condition (58) and engine hours (2,000) are engine constants, never caller values. `fullConditionValueCents` for a used unit is stamped from the **new** price (2,800,000c), not from the used price.
- **Lease recurrence.** `lease_machine` posts month 1 and schedules months 2–12 as `lease_payment` items at 30-day spacing; `machineryLeaseNight` settles each due item once with `settlement:machinery-lease:<item>:<year>` and removes it. Twelve payments × 63,000c = 756,000c. NAV for the leased unit is 0 (`realisticResaleValueCents` returns 0 for leased kit), while `fullConditionValueCents` is stamped at 756,000c for repair-quote purposes.
- **Acquisition gate in the canonical opening.** The opening unit makes `buy_machine`/`lease_machine` for `utility_tractor_75` return `DUPLICATE_EQUIPMENT` (enabling tool `sell_machine`) until it is disposed of, so the headline prices are not reachable at day 1.

## Findings

- UT-H3 (used acquisition mints NAV far below its price) - see [findings-and-fixes.md](findings-and-fixes.md).
- UT-M5, UT-M6 (lay-up paths) only if the unit is acquired, see stage 8.
