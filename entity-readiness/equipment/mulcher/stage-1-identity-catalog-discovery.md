# Stage 1 — Identity, catalog and discovery

The mulcher must exist as exactly one catalog row with the advertised T1 / 75 hp /
4.6 m / 8 ac/h identity, both `mulch` and `terminate_cover` operations, and three
live price figures. This stage is `source-verified`; the catalog JSON is a
`committed-artifact`.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| One `mulcher` row; name `Mulcher`, kind `mulcher`, tier `T1`, mount `tractor` | `src/farmbench/catalog/data/equipment.json:491-495` | committed-artifact | Exposed |
| `required_power_hp: 75`, `working_width_m: 4.6`, `acres_per_hour: 8`, `lead_time_days: 0` | `equipment.json:497-500`, `:513` | committed-artifact | Exposed / Reachable |
| Capabilities `mulch`, `terminate_cover` | `equipment.json:508` | committed-artifact | Exposed |
| Prices 1,200,000 / 630,000 / 27,000 cents | `equipment.json:505-507` | committed-artifact | Effective |
| Both operations in the closed operation enum | `src/farmbench/catalog/equipment.ts:8-29` | source-verified | Exposed |
| Loader validates schema, rejects duplicate ids, orphan implements and uncovered operations | `equipment.ts#parseEquipmentCatalog` (164-197), `#assertNoOrphanImplements` (224-242), `#assertOperationCoverage` (245-266) | source-verified | Exposed |
| `machineryToolEntries` published into `TOOL_REGISTRY` exactly once | `src/farmbench/tools/registry/machinery.ts:180`; `tools/registry.ts:60,169,380-429`; name index `432-441` | source-verified | Exposed |
| No shadow alias of `mow_forage` | `equipment.ts:23-24` lists both `mulch` and `mow_forage` as distinct literals; no handler aliases them | source-verified | Exposed |

## Full trace

- **Public tool/action + exact schema.** Discovery read is `get_machinery_status`
  (`domain: machinery`, `action: status`, `phase: '*'`, generated closed schema
  `get_machinery_status` key set in `tools/input-schema-fallbacks.json`). Catalog
  identity is consumed by `buy_machine`, `lease_machine`, `configure_machine`,
  `start_work_order` and `terminate_crop` (phase `M/A/E`); each has a generated
  closed schema admitting `equipmentId`, `used`, `financed`, `operation`,
  `attachmentId`, `machineId` (`tools/input-schema-fallbacks.json` per-tool
  entries).
- **Registration / availability predicate.** `TOOL_REGISTRY` is built once,
  sorted, name-uniqueness asserted (`registry.ts:380-441`);
  `providerVisibleTools()` (520-522) excludes only `placeholder` tools — none of
  the mulcher tools are placeholders. `availableToolsForState()` (498-517)
  filters by phase and open domain prerequisites; machinery tools have no herd
  prerequisite, so an opening farm sees them.
- **Handler.** `get_machinery_status` handler at `machinery.ts:190-303` reads
  persisted machine fields; it does not invent catalog literals. `buy_machine`
  (315-505) and `lease_machine` (689-838) resolve the row through
  `context.catalog.equipment.machines.find(...)` (318-320, 692-694).
- **Engine mutation.** None at this stage; catalog load is read-only.
- **Scheduler / Night caller.** `createMachinerySystem` receives the catalog
  view (`machinery-system.ts#createMachinerySystem`, 144-147) and publishes it
  via `registerEquipmentView` (77-81) for fuel-rate reads.
- **Persisted state + invariants.** `MachineState.equipmentId` stores the catalog
  id (`state/land-state.ts`); `assertStateInvariants` checks machine-id uniqueness
  and non-negative money (`state/invariants.ts:795,896-903`).
- **Observation / alert.** `get_machinery_status` returns `equipmentId`,
  `condition`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`
  (`machinery.ts:239-300`).
- **Ledger / NAV settlement.** Not applicable to identity; the three prices are
  live inputs to stages 2 and 11 (source-verified).
- **Exact symbols:** `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`,
  `machineryToolEntries`, `TOOL_REGISTRY`, `providerVisibleTools`,
  `availableToolsForState`, `get_machinery_status`.
- **Evidence class:** committed-artifact for literals; source-verified for all
  plumbing.

## Gate results

Exposed PASS · Reachable PASS · Executed PASS (catalog load) · Effective PASS ·
Observable PASS · Settled PASS (no cash at this stage) · Repeatable PASS.

**Stage verdict: fully functional.** No finding is raised at this stage.
