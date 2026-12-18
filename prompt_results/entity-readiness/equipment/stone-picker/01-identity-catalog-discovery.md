# Stage 1: Identity, catalog and discovery

**Stage verdict: Fully functional.** Evidence class **source-verified** + **committed-artifact**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | One registry entry for each machinery tool; catalog row published through `get_machinery_status.equipmentCatalog`; no placeholder/shadow picker |
| Reachable | PASS | `machinery` domain active when the opening fleet is present; `get_machinery_status` is phase `*` and unguarded |
| Executed | PASS | `parseEquipmentCatalog` validates the row and the operation graph at load; the status tool maps catalog fields to provider-visible data |
| Effective | PASS | `stone_pick` is a real `EQUIPMENT_OPERATIONS` member and a `WORK_ORDER_OPERATIONS` member |
| Observable and recoverable | PASS | status publishes ID, name, kind, tier, prices, lead time, width, hp and capability list |
| Settled and durable | PASS | catalog is immutable after load; no state mutation in discovery |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Public tool/action/schema:** `get_machinery_status` (phase `*`, domain `machinery`, action `status`), defined in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (line 638). Its provider-visible `equipmentCatalog` array maps `equipmentId`, `name`, `kind`, `tier`, `leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `leaseCentsPerMonth`, `cropScope`, `powerRequirementHp`, `workingWidthM`, `workingSpeedKph`, `acresPerHour`, `capabilities` (lines 673–690).
- **Registration/availability:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 844) sorts `machineryToolEntries`; `#providerVisibleTools` (line 968) filters placeholders/agentSafe; `#availableToolsForState` (line 1054) admits the machinery domain when `state.machinery.machines.length > 0` (`src/farmbench/engine/active-domains.ts` lines 19–20), true in the opening scenario. `#exportToolSchemas` (line 1157) publishes the same admitted set.
- **Handler → engine mutation:** `parseEquipmentCatalog` (`catalog/equipment.ts` line 191) validates via `EquipmentCatalogSchema`, rejects duplicate machine IDs (line 199), calls `validateMachine` (line 227), `assertNoOrphanImplements` (line 262) and `assertOperationCoverage` (line 283) — the last requires a machine chain for every member of `EQUIPMENT_OPERATIONS`, including `stone_pick` (line 21).
- **Catalog literals (committed-artifact):** `catalog/data/equipment.json` lines 609–634: `id: "stone_picker"`, `name: "Stone picker"`, `kind: "stone_picker"`, `tier: "T1"`, `mount: "tractor"`, `required_power_hp: 75`, `working_width_m: 2.4`, `acres_per_hour: 3`, `purchase_price_cents: 1500000`, `used_price_cents: 787500`, `lease_cents_per_month: 33750`, `capabilities: ["stone_pick"]`, `lead_time_days: 0`, `fuel_capacity_l: null`. `working_speed_kph` is null (no published field speed; travel falls back to 8 kph — see Stage 3).
- **No duplicate/shadow:** grep of `equipment.json` for `stone_pick` returns only this row's `id`, `kind` and sole capability; no generic cultivator or second implement claims the operation. `EquipmentKindSchema` includes a dedicated `stone_picker` literal (`equipment.ts` line 50); T1/75 hp are not silently upgraded by any loader path.
- **Scheduler/Night caller:** none for discovery; the catalog is read by `get_machinery_status`, buy/lease handlers and capacity planning.
- **Persisted state/invariants:** none (read-only). `TOOL_BY_NAME` asserts unique tool names at construction (`registry.ts` lines 908–917).
- **Observation/alert:** `buildObservation` (`observe.ts` line 4013) aggregates status views; the price triplet is exposed for agent reasoning.
- **Ledger/NAV settlement:** none at discovery.

## Entity-specific checks

- `parseEquipmentCatalog` loads exactly one `stone_picker` entry with all prompt literals — **PASS** (committed-artifact + source-verified).
- `EQUIPMENT_OPERATIONS` exposes `stone_pick` as a real operation — **PASS**; also mirrored in `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts` line 83).
- `machineryToolEntries` publishes the picker provider-visible via `get_machinery_status.equipmentCatalog` — **PASS**.
- No T1→T2/T3 upgrade, no 75 hp inflation, no price-triplet collapse — **PASS**.
- `stone_picker` absent from `starting_fleet` (lines 1001+), so acquisition is genuinely required — **PASS**.

## Findings

None stage-specific. Pack-wide findings are in [findings-and-fixes.md](findings-and-fixes.md).

## Resolved since prior audit

Prior audit reported no stage-1 finding. `TOOL_BY_NAME` uniqueness and the alias-expanded schema export are current source-verified facts; no re-report needed.

Back to the [pack index](README.md).
