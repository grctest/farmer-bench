# 01 — Identity, catalog and acquisition

## Scope

Catalog identity of `combine_class9`, `EQUIPMENT_OPERATIONS`, `validateMachine`,
`get_machinery_status`, and acquisition via `buy_machine` / `lease_machine` at
24,000,000¢ new, 12,600,000¢ used and 540,000¢ lease with a 35-day lead, used
condition 58 / 2,000 engine hours, and the opening fleet omitting the ID.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Identity | `id combine_class9`, `name "Combine (class 9)"`, `kind combine`, `tier T2` | `src/farmbench/catalog/data/equipment.json` | source-verified |
| Operations | `EQUIPMENT_OPERATIONS` includes `harvest`, `unload_grain`, `transport_machine` | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Loader | `parseEquipmentCatalog` validates schema, duplicate IDs, starting-fleet refs, orphan implements, operation coverage | `catalog/equipment.ts#parseEquipmentCatalog` | source-verified |
| Validator | `validateMachine` admits the row (header-mount, power, speed, crop-scope rules) | `catalog/equipment.ts#validateMachine` | source-verified |
| Starting fleet | `starting_fleet` includes `combine_class7`, headers, tractor, truck etc.; `combine_class9` is absent | `catalog/data/equipment.json#starting_fleet` | source-verified |
| Reaches status | `get_machinery_status` (phase `*`) reports owned `machines`; the catalog block lists class 9 pre-purchase | `tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Tank readout | Owned machine record omits `grainTankBu`/`grainTankCapacityBu` | same | source-verified |
| Buy — new | 24,000,000¢, `equipment` debit / `cash` credit once, 35-day `availableYearIndex`/`availableDay`, cap 7 ac/h, 45 L/h, 700 L tank, 420 bu tank | `tools/registry/machinery.ts#buy_machine` | source-verified |
| Buy — used | 12,600,000¢, `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000`, lead 0, immediate | same | source-verified |
| Lease | 540,000¢/month × 12, 35-day lead, first month now + 11 scheduled, no resale value | `tools/registry/machinery.ts#lease_machine` | source-verified |
| Lead enforcement | `machineDelivered` + `MACHINE_NOT_DELIVERED` in capability and configure; `LEAD_TIME_EXCEEDS_HORIZON` refuses orders arriving after day 365 | `engine/scheduler/machine-capability.ts`, `engine/machinery.ts#machineAvailableOrdinal` | source-verified |
| Duplicate guard | `DUPLICATE_EQUIPMENT` blocks a second class-9 acquisition | `tools/registry/machinery.ts#duplicateEquipmentAcquisition` | source-verified |
| T2 gate | `machineTierAllowedFor` requires `operatorQualifiedTiers` (unwritten) or an employed worker with `equipment_training` | `engine/equipment-acquisition.ts#machineTierAllowedFor` | source-verified |
| Acquisition API | `buyMachine` appends the machine + `recordPurchaseBasis`; `leaseMachineCostCents` prices the lease | `engine/equipment-acquisition.ts` | source-verified |
| Cash/NAV | `buy_machine` posts once; `recordPurchaseBasis` stamps tax basis; `collectRawSums` sums `resaleValueCents` into machinery NAV | `engine/scoring.ts#collectRawSums` | source-verified |
| Idempotency | Per-day `equipment_order_marker` replay returns `idempotentReplay: true` | `tools/registry/machinery.ts#equipmentOrderKey` | source-verified |

### Arithmetic (source-derived)

- Opening standard cash is 10,000,000¢ (`scenario.ts#STARTING_CASH_CENTS`);
  the 24,000,000¢ new price and 12,600,000¢ used price are both above cash.
  `dealer_financing` is capped by `equipment_loan.max_cents = 20,000,000`
  (`catalog/data/finance/finance.json`), so financing the full new 24M is
  refused; the used 12.6M is inside the cap, and the 540,000¢/month lease is
  the cheapest opening path.
- Used NAV basis: `fullConditionValueCents = purchase_price_cents = 24M`,
  condition 58 → `resaleValueAtCondition = 13.92M`; `realisticResaleValueCents`
  applies `wear = min(.6, 2000/5000) = .4`, `aging = min(.4, 2 yr × .05) = .1`,
  `haircut .25` → **5,220,000¢** (see C9-01).
- Used unit delivery: `leadTimeDays = used ? 0 : …`; `condition = 58`,
  `engineHours = 2000`, `lastServiceEngineHours = 2000`.
- 35-day lead: `availableOrdinal = today + 35`; an order after day 330 is
  refused `LEAD_TIME_EXCEEDS_HORIZON`.

## Findings

- **C9-01 (Medium):** used NAV basis 5,220,000¢ vs 12,600,000¢ price — booking
  loss of 7,380,000¢ at acquisition.
- **C9-12 (Low):** `operatorQualifiedTiers` has no writer; T2 always requires a
  hired worker who passes the seeded `equipment_training` exam.

## Status

- Identity, catalog, prices, lead time, used mint and starting-fleet omission:
  **source-verified**.
- `get_machinery_status` owned-fleet admission works; the **tank fields are
  not disclosed** (recorded under stage 5, C9-07).
- Runtime: not probed.
