# Stage 1 — Identity and catalog

**Verdict: Fully functional.** `skid_loader_blade` is a distinct T1 `construct` catalog machine with a 0-day lead and `get_machinery_status` exposes each acquired unit separately from the base `skid_loader`.

**Persona:** seed `3`, `standard`, fresh opening farm, 365-day horizon. **Runtime:** not re-probed; all claims source-verified.

## Evidence matrix

| Gate | Public tool / action & schema | Registration & availability | Handler / engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_machinery_status` (domain `machinery`, phase `*`, read-only; schema from fallback keys) | `machineryToolEntries` order 43; single registration (`TOOL_BY_NAME` throws on dup) | Maps every machine record with `equipmentId` | n/a (read) | Reads `state.machinery.machines` | `equipmentCatalog` list incl. width/prices/lead; `machines` list | `resaleValueCents`, `fullConditionValueCents` per machine | `registry/machinery.ts#get_machinery_status` (638–826) | source-verified | Pass |
| Catalog identity | No tool; catalog bundle | `parseEquipmentCatalog` validates schema + ids + operation coverage | `validateCatalogValue` → `MachineSchema`; duplicate-id reject | n/a | `LoadedCatalogBundle` immutable | exposed in status `equipmentCatalog` | n/a | `catalog/data/equipment.json#skid_loader_blade` (470–497), `catalog/equipment.ts#parseEquipmentCatalog` (191), `#EQUIPMENT_OPERATIONS` (28) | source-verified / committed-artifact | Pass |
| Distinct from loader | `get_machinery_status` returns one row per machine id | base `skid_loader` is a separate row (412–439) | purchase mints a separate machine record | wear/activation resolve by `machineId`/`equipmentId` | `machinery.machines[]`, unique `machineId` invariant (`invariants.ts#assertUnique`, 1363) | rows carry `equipmentId` | NAV sums each machine's resale separately (`scoring.ts#computeNav`, 780) | `equipment.json#skid_loader` (412), `registry/machinery.ts#buy_machine` (1165) | source-verified | Pass |

## Complete trace

- **Catalog row (source-verified).** `id: skid_loader_blade`, `name: Skid loader blade`, `kind: loader`, `tier: T1`, `mount: self_propelled`, `working_width_m: 2.1` (the widest of the three loader attachments — bucket 1.8 m, forks 1.2 m), `purchase_price_cents: 180000`, `used_price_cents: 90000`, `lease_cents_per_month: 4800`, `capabilities: ["construct"]`, `suitableConstructTasks: ["grade"]`, `ratedLoadT: 1.2`, `lead_time_days: 0`, `fuel_l_per_hour: null`, `fuel_capacity_l: null`. `power_hp`/`required_power_hp` are null — no separate power requirement.
- **Parser (source-verified).** `MachineSchema` admits the row (`nullable number` fields, `capabilities` from the closed `EQUIPMENT_OPERATIONS` union). `parseEquipmentCatalog` rejects duplicate ids, validates per-machine ranges (`validateMachine`), checks tractor-implement orphaning (`assertNoOrphanImplements`, irrelevant to `self_propelled`) and requires every operation to have a chain (`assertOperationCoverage`). `construct` is covered by direct/self-propelled loaders. No special-case or shadow entry for the blade exists.
- **Exposed surface (source-verified).** `get_machinery_status` at order 43 returns `equipmentCatalog[]` with `equipmentId`, `tier`, `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `workingWidthM`, `capabilities`, and `machines[]` keyed by persisted `machineId` with the same `equipmentId`. An agent can therefore distinguish a blade from a base loader by `equipmentId` and read its 2.1 m width and published prices.
- **Distinctness (source-verified).** Acquisition mints a new `machineId` via `nextMachineId` (caller `machineId` echoed in `ignoredArgs` at 905/913); the blade never becomes a label on the loader. `configure_machine#resolveFleetBinding` requires an owned machine record matching `machineId`/`equipmentId`, so a blade must be acquired before it can be bound.
- **Persistence / NAV (source-verified).** Each machine record contributes its own `resaleValueCents` to NAV; `invariants.ts` checks unique machine ids and non-negative resale/purchase values.
- **Recovery / failure modes:** an unknown equipment id returns `UNKNOWN_EQUIPMENT` / `CATALOG_UNAVAILABLE`, non-destructive and specific.

**Finding(s):** none. **Resolved-since-prior:** catalog identity was never disputed; see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit-do-not-re-report-as-open) for the other resolved items.

Back to the [pack index](README.md).
