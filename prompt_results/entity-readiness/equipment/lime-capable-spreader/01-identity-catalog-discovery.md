# Stage 1 — Identity, catalog and discovery

**Status: Fully functional (source-verified).** Exactly one catalog row carries
the identity; the row parses through the shared catalog validator and its
literals reach the provider-visible surface. No duplicate ID is possible.

## Reality check

- `src/farmbench/catalog/data/equipment.json` carries exactly one row with
  `"id": "lime_capable_spreader"`:
  `name: "Lime-capable spreader"`, `kind: "spreader"`, `tier: "T1"`,
  `mount: "tractor"`, `required_power_hp: 75`, `working_width_m: 12.2`,
  `purchase_price_cents: 2400000`, `used_price_cents: 1260000`,
  `lease_cents_per_month: 54000`, `capabilities: ["fertilize"]`,
  `lead_time_days: 7`. `power_hp`, `working_speed_kph`, `acres_per_hour`,
  `fuel_l_per_hour` and `fuel_capacity_l` are `null` (a mounted implement; it
  draws from the tractor).
- `parseEquipmentCatalog` (`src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`)
  rejects duplicate machine IDs before returning the validated catalog, and
  `assertOperationCoverage` proves `fertilize` has a machine chain (the spreader
  is the tractor-mount provider, `mount: "tractor"`, so it joins the `implement`
  set).
- `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`)
  lists `'fertilize'` (and the spreader's capability is validated against that
  union via `OperationSchema`).
- `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`)
  publishes `get_machinery_status`, whose `equipmentCatalog` projection copies
  `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`,
  `powerRequirementHp`, `workingWidthM` and `capabilities` from the catalog, so
  the 7-day lead, the price triplet and the width are observable **before**
  purchase.
- `buy_machine` / `lease_machine` read the same catalog rows and use
  `equipmentLeadTimeDays` (7 for this row) and the three price fields.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `equipment.json` one row; `parseEquipmentCatalog` duplicate-ID reject; `machineryToolEntries` projection; `EQUIPMENT_OPERATIONS` includes `fertilize` | source-verified |
| Reachable | `get_machinery_status` published `equipmentCatalog` slice | source-verified |
| Executed | `buy_machine`/`lease_machine` read the same row | source-verified |
| Effective | 7-day lead, 2400000/1260000/54000 triplet consumed | source-verified |
| Observable | status exposes lead/price/width pre-purchase | source-verified |
| Settled | n/a at discovery stage | — |
| Repeatable | one row, deterministic lookup by id | source-verified |

## Trace

- Registry: `TOOL_REGISTRY` → `machineryToolEntries` → `get_machinery_status`
  (`order: 43`, domain `machinery`, phase `*`). `availableToolsForState` admits
  it in every phase; no `available` predicate blocks it.
- Handler: `get_machinery_status.invoke` builds `equipmentCatalog` from
  `context.catalog.equipment.machines`.
- Persistence: none (read-only).
- Ledger/scoring: none.

## Residual notes

- `working_speed_kph` is `null`; a fertilize/lime order therefore uses the
  published fallback `PUBLISHED_WORK_SPEED_KMH = 6` in
  `src/farmbench/tools/registry-work-orders.ts` when the spreader row is the
  capacity row (`working_width_m` 12.2 supplies the width). This is a legitimate
  fallback, not a missing literal.
- No duplicate second entry exists.
