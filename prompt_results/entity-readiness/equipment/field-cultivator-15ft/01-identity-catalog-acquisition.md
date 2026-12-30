# 1. Identity, catalog and acquisition

## Scope

The catalog ID is `field_cultivator_15ft`, display name "Field cultivator
(15 ft)", a tillage T1 implement with `till` in `EQUIPMENT_OPERATIONS`. Verify
`parseEquipmentCatalog` loads exactly one entry with 1,200,000¢ new, 630,000¢
used, 27,000¢ lease and a 0-day lead, that a used purchase arrives at
condition 58 with 2,000 hours while the starting fleet unit is condition 60
with a 600,000¢ resale anchor, and that `buyMachine`/lease debit cash once and
make the cultivator available immediately.

## Verdict

**Partially functional** — identity, catalog validation, pricing/lead and both
acquisition paths are live and reachable. FC-02 (used-acquisition NAV basis)
and FC-06 (stale FC-03 acceptance expectation) reduce the stage.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Catalog row identity | `get_machinery_status` equipmentCatalog (`get_machinery_status` has no input schema) | `machineryToolEntries`, domain `machinery`, phase `*`; visible in every phase | reads `catalog.equipment.machines` | row `id: field_cultivator_15ft`, `name: "Field cultivator (15 ft)"`, `kind: tillage`, `tier: T1`, `mount: tractor`, `required_power_hp: 150`, `working_width_m: 4.6`, `capabilities: ["till"]`, `lead_time_days: 0`, `fuel_capacity_l: null` | `equipmentCatalog[]` publishes equipmentId, name, kind, tier, leadTimeDays, prices, powerRequirementHp, workingWidthM, workingSpeedKph (null), acresPerHour (null), capabilities | n/a | `src/farmbench/catalog/data/equipment.json:330-354`; `src/farmbench/tools/registry/machinery.ts:645-705` | `source-verified` |
| Catalog load/validation | n/a (bootstrap via `loadCatalogBundle`) | `parseEquipmentCatalog` called by catalog loader | dedupes IDs, validates mount/power/kind, `assertNoOrphanImplements` (150 hp ≤ 150 hp tractor), `assertOperationCoverage` (`till` implement present) | throws on duplicate id, missing tractor ≥ 150 hp, or uncovered operation | n/a | n/a | `src/farmbench/catalog/equipment.ts:191-244`; `EQUIPMENT_OPERATIONS` at `:10-32` includes `till` | `source-verified` |
| New purchase | `buy_machine` `{equipmentId, used?, machineId?, …}` — closed TypeBox schema plus `fallbackArgKeysFor` aliases (`recommendationId`) | domain `machinery`, phase `M/A/E`; `machineTierAllowedFor` passes (T1 always true); no availability predicate | `buy_machine` handler: unknown equipment → `UNKNOWN_EQUIPMENT`; duplicate → `DUPLICATE_EQUIPMENT`; debit `purchase_price_cents` (1,200,000) via `applyEffects` cash credit; `buyMachine` appends the machine (cash already posted) | machine `condition: 100`, `engineHours: 0`, `purchaseCostCents: 1,200,000`, `fullConditionValueCents: 1,200,000`, `resaleValueCents: 1,200,000` (new units keep purchase value until a recompute); `availableYearIndex/day` absent because lead 0 → delivered immediately | response returns `machineId`, `code: 'OK'`, price breakdown; status lists the new machine | one `cash` credit of 1,200,000 debited to `equipment`; `recordPurchaseBasis` stamps the tax basis; no second cash leg (`cashAlreadyPosted: true`) | `src/farmbench/tools/registry/machinery.ts:872-1300`; `src/farmbench/engine/equipment-acquisition.ts:50-77` (`buyMachine`) | `source-verified` |
| Used purchase | same `buy_machine` with `used: true` | same | `usedPrice = used_price_cents` (630,000); `condition: USED_MACHINE_CONDITION` (58), `engineHours: USED_MACHINE_ENGINE_HOURS` (2000); lead still 0; `fullConditionBasisCents = equipment.purchase_price_cents` (1,200,000); `resaleValueCents = realisticResaleValueCents(...)` | `resaleValueCents` = 1,200,000 × 0.58 × (1 − 0.4 − 0.1) × 0.75 = **261,000** (FC-02); machine is delivered immediately | status shows condition 58, 2,000 h, resale 261,000 | one 630,000 cash credit; NAV −369,000 on the same call | `src/farmbench/tools/registry/machinery.ts:1125-1240`; `src/farmbench/engine/machinery.ts:560-586`, `:493-541` | `source-verified` (arithmetic) |
| Lease | `lease_machine` `{equipmentId, …}` | phase `M/A/E`; `machineTierAllowedFor` T1 passes; `lease_cents_per_month` 27,000 | `leaseMachineCostCents(27000, 1)` = 27,000 due now; 11 monthly payments scheduled; `leased: true`, `leaseExpiryYearIndex/day` stamped; lease id issued by `nextMachineId` (never caller-controlled) | leased unit `leased: true`, `resaleValueCents: 0`, `leaseExpiryDay`; Night `machineryLeaseNight` repossesses at expiry and emits `LEASE_RETURN` | response echoes ignored `machineId`; status reports `leased`, expiry and remaining days | day-0 `cash` credit 27,000; 11 future obligations; lease return removes the asset with no sale proceeds | `src/farmbench/tools/registry/machinery.ts:1802-2000`; `src/farmbench/engine/equipment-acquisition.ts:157-162`; `src/farmbench/engine/finance/obligations-night.ts:504+` | `source-verified` |
| Starting fleet unit | `get_machinery_status` machines[] | `buildStartingState` | `catalog.equipment.starting_fleet` row (`condition: 60`, `engine_hours: null`, `resale_value_cents: 600,000`) → `fullConditionValueCents = 1,000,000` → `withRecomputedResale` → `resaleValueCents = 450,000` (25 % haircut, zero hours) | `fullConditionValueCents` 1,000,000; `resaleValueCents` 450,000; invariant asserts persisted resale never exceeds the condition-adjusted anchor (600,000) | status publishes `catalogResaleAnchorCents: 600,000` and the appraisal quote; `get_machinery_status` lives at `:645` | NAV counts 450,000; the anchor is not cash | `src/farmbench/engine/scenario.ts:567-640`; `src/farmbench/engine/machinery.ts:550-586` | `source-verified`; committed test FC-03 expects 600,000 (FC-06) |
| Duplicate acquisition | `buy_machine` / `lease_machine` | same | `duplicateEquipmentAcquisition(state, 'field_cultivator_15ft')` → `DUPLICATE_EQUIPMENT` with `enablingTool: 'sell_machine'` | refusal returns the input state unchanged (no cash, no machine) | response names the duplicate and the enabling tool | no ledger movement | `src/farmbench/tools/registry/machinery.ts:600-607`, `:1006-1012`; `:1870-1877` | `source-verified`; resolved per prompt note COMMON-01 |

## Trace

1. **Load.** `parseEquipmentCatalog` validates the row through
   `MachineSchema` (kind `tillage`, mount `tractor`,
   `required_power_hp: 150` required for tractor-mount, `capabilities`
   non-empty and unique). The 150 hp `row_crop_tractor_150` satisfies
   `assertNoOrphanImplements`; `till` is covered by the cultivator so
   `assertOperationCoverage` passes.
2. **Exposure.** `TOOL_REGISTRY` exports one `buy_machine`, one
   `lease_machine`, one `get_machinery_status`; no shadow registration and
   no placeholder flag. `availableToolsForState` admits them in M/A/E (and
   `*` for status).
3. **Acquire.** `buy_machine` resolves `equipmentId` from the catalog, maps
   `used` to the pre-worn profile, debits cash once through `applyEffects`
   and appends the machine through `buyMachine` with
   `cashAlreadyPosted: true`. The 0-day lead means
   `machineDelivered(machine, clock)` is true in the same tick, so
   `activate_work_order` and dispatch can bind it immediately.
4. **Lease.** `lease_machine` charges the first month, stamps the 12-month
   term and the expiry date, and sets `leased: true`. Leased kit is worth
   zero in NAV and refused by `sell_machine` / `list_machine_auction`; the
   Night sweep returns it.
5. **Idempotency / double-charge.** A second acquisition of the same
   equipment id is refused before cash is touched. The purchase call's
   cash leg is posted once (the engine helper sees `cashAlreadyPosted`).
6. **NAV.** The opening fleet unit carries a 600,000¢ anchor, a 1,000,000¢
   full-condition basis and the same-day appraisal quote of 450,000¢;
   `scoreFarmRun` sums `machine.resaleValueCents` into machinery NAV.

## Gaps

- **FC-02 (Medium).** The used purchase basis uses the *new* list price and
  then applies condition, hours/age and the 25 % haircut on top, so a
  630,000¢ condition-58/2,000 h unit is booked at 261,000¢ — a 369,000¢
  same-tick NAV loss.
- **FC-06 (Low).** The committed acceptance test
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`
  (`FC-03`) still asserts `resaleValueCents === 600_000` for the opening unit;
  current source arithmetic gives 450,000 (post-F49-02 unified appraisal).
- **FC-04 (Low).** The duplicate guard lives only in the tool handler; the
  engine `buyMachine` will append a second cultivator if called directly.

## Evidence classes

- `source-verified`: catalog row, schema, pricing, handler flow, ledger
  posts, scenario fleet mapping.
- `committed-artifact`: 33 tests in
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`.
- `runtime-probed`: none.

