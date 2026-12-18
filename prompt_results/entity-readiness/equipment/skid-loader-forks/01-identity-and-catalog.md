# Stage 1 — Identity and catalog

**Stage verdict: Fully functional.** Evidence class: **source-verified** / **committed-artifact** (catalog row). No runtime probe.

Public tool/action: `get_machinery_status` (status, phase `'*'`, domain `machinery`). Registration: one `machineryToolEntries` entry (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, order 43, `name: 'get_machinery_status'`); imported once into `src/farmbench/tools/registry.ts#orderedTools` (line 189), folded into `TOOL_REGISTRY` (line 844) with duplicate-name throw (line 908–917). Provider visibility: `providerVisibleTools` (line 968) filters only `placeholder === true`/`agentSafe === false`; this entry sets neither. Schema: generated closed fallback schema via `fallbackInputSchema`/`canonicalizeProviderSchema`, read tool narrowed to identity/filter keys by `fallbackArgKeysFor` + `isReadTool`; `exportToolSchemas` (line 1157) emits it with `schemaVersion = TOOL_SCHEMA_VERSION`. Availability: phase `'*'`, no `available`/`prerequisite` predicate, so `availableToolsForState` (line 1054) admits it in every phase on any farm.

Handler: `get_machinery_status` invoke (`machinery.ts:644–825`). It publishes `equipmentCatalog` by mapping **every** catalog row (`item.id`, `name`, `kind`, `tier`, `lead_time_days`, `purchase_price_cents`, `used_price_cents`, `lease_cents_per_month`, `capabilities`) and `machines` by mapping each owned machine record with `machineId` and `equipmentId` (line 691–693). `skid_loader_forks` therefore appears separately from `skid_loader`; the two ids are distinct catalog rows and distinct `machineId` records.

Catalog load: `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191) validates `EquipmentCatalogSchema` then rejects duplicate machine ids (line 199–201), validates each machine (line 227) and checks operation coverage (line 282). `EQUIPMENT_OPERATIONS` (line 8–30) includes `'construct'` (line 28). `assertOperationCoverage` classifies non-tractor-mounted capability as `direct`, so the self-propelled forks row satisfies `construct` directly. `buildCatalogBundle` cross-references starting-fleet ids; forks is *not* in `starting_fleet` (equipment.json line 1001–1062), so it must be acquired during play — there is no free opening label.

Exact `skid_loader_forks` row (`src/farmbench/catalog/data/equipment.json:499–526`): `kind: loader`, `tier: T1`, `mount: self_propelled`, `working_width_m: 1.2`, `purchase_price_cents: 165000`, `used_price_cents: 82500`, `lease_cents_per_month: 4400`, `capabilities: ['construct']`, `ratedLoadT: 1.0`, `suitableConstructTasks: ['lift','carry']`, `lead_time_days: 0`, `fuel_l_per_hour: null`, `fuel_capacity_l: null`. All published prompt numbers match.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | exactly one `get_machinery_status` entry; provider-visible; generated closed schema; no placeholder/shadow registration |
| Reachable | PASS | phase `'*'`; no domain/state predicate; catalog read available on opening farm |
| Executed | PASS | handler maps catalog rows and owned machine records directly |
| Effective | PASS | renders id, prices, lead time, width, capabilities and per-machine state separately for forks vs loader |
| Observable and recoverable | PASS | read tool; no rejection path needed; id is the entity key |
| Settled and durable | PASS | no mutation; NAV/settlement shown in stage 8 |
| Repeatable and economical | NOT VERIFIED | source-only; no fixed-seed run |

## Trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeTool` → `get_machinery_status` invoke → `context.catalog.equipment.machines` + `state.machinery.machines` → observation of `equipmentId: 'skid_loader_forks'`. No scheduler/Night caller for a read tool. Invariants run on post-invoke state in `dispatcher.ts#invokeToolCore` (line 1620) but no state changes here. Evidence class: **source-verified** + **committed-artifact** for the JSON row.

Back to the [pack index](README.md).
