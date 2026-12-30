# Stage 1 — Identity and catalog

**Stage verdict: Fully functional (source-verified).** `skid_loader_blade` is a
distinct, validated T1 `construct` machine separate from `skid_loader`, and the
status read inherits it row by row. No runtime probe was performed.

Seed `1`, ruleset `realism_v1`, opening scenario `buildStartingState`, horizon
365 days (1,460 ticks).

## Requirement

`skid_loader_blade` / "Skid loader blade" / `kind: loader` / `T1` /
`mount: self_propelled` / 2.1 m working width / 180,000¢ new / 90,000¢ used /
4,800¢ per month / 0-day lead; `construct` in `EQUIPMENT_OPERATIONS`;
`parseEquipmentCatalog` admits it; `get_machinery_status` exposes it separately
from `skid_loader`.

## Evidence matrix

| Gate | Status | Class | Exact source |
|---|---|---|---|
| Catalog row exists once | pass | source-verified | `src/farmbench/catalog/data/equipment.json` (`skid_loader_blade`) |
| Row shape (kind, tier, mount) | pass | source-verified | same row: `kind: "loader"`, `tier: "T1"`, `mount: "self_propelled"` |
| Published economics | pass | source-verified | same row: `purchase_price_cents: 180000`, `used_price_cents: 90000`, `lease_cents_per_month: 4800`, `lead_time_days: 0` |
| Working width + rating | pass | source-verified | same row: `working_width_m: 2.1`, `ratedLoadT: 1.2`, `suitableConstructTasks: ["grade"]` |
| Loader family fuel seam | pass | source-verified | same row: `fuel_l_per_hour: null`, `fuel_capacity_l: null`; `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` stamps 70 L (`defaultFuelCapacityL('loader')`) and summer diesel at acquisition |
| `construct` operation listed | pass | source-verified | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` contains `'construct'` |
| Schema admits the row | pass | source-verified | `src/farmbench/catalog/equipment.ts#MachineSchema` (`suitableConstructTasks`, `ratedLoadT` optional, `capabilities` non-empty) |
| Parser admits the row | pass | source-verified | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (unique id via `byId`, `validateMachine` passes: not `header`, not `mount: tractor`) |
| Operation coverage | pass | source-verified | `src/farmbench/catalog/equipment.ts#assertOperationCoverage` — the loader family supplies `construct` as a direct capability |
| Status exposes it separately | pass | source-verified | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` returns one `machines[]` row per owned machine (including `equipmentId`, `attachmentId`, `configure`) and the full `equipmentCatalog` row per catalog id |
| Uniqueness | pass | source-verified | `src/farmbench/tools/registry.ts#TOOL_BY_NAME` and `src/farmbench/engine/state/invariants.ts` `UNIQUE_ID_COLLECTIONS` (`machine`) |
| Read tool phase/visibility | pass | source-verified | `machineryToolEntries`, `get_machinery_status` phase `'*'`, no `available` gate; exported by `exportToolSchemas` (verified keys: identity/filter only) |

## End-to-end trace

- **Exposed** — one registry entry `get_machinery_status` (order 43,
  `machineryToolEntries`), one catalog row, one `equipmentId`. `TOOL_BY_NAME`
  throws on duplicates at module load.
- **Reachable** — `get_machinery_status` is phase `'*'` and needs no
  prerequisite domain; the blade row appears in `equipmentCatalog` before
  purchase and as a `machines[]` row after acquisition.
- **Executed** — the read handler maps `state.machinery.machines` 1:1 and
  publishes `capabilities`, `powerRequirementHp`, `workingWidthM`,
  `workingSpeedKph`, `acresPerHour`, `leadTimeDays` and prices from the catalog.
- **Effective** — identity fields drive the rest of the loop:
  `equipmentId` feeds `machineCapabilityVerdict`, `ratedLoadT` feeds
  `constructAttachmentGate`, `capabilities: ['construct']` feeds the per-machine
  capability gate, `lead_time_days: 0` feeds `machineDelivered`.
- **Observable** — condition, engine hours, service clock, attachment/configure
  state, fuel/cold regime and resale quotes are all on the same row.
- **Settled and durable** — catalog identity is immutable (`parseEquipmentCatalog`
  returns validated data; `hashCatalogBundle` folds it into the run hash); the
  owned machine persists in `FarmState.machinery.machines` and passes
  `assertStateInvariants`.
- **Repeatable** — catalog identity is static; ownership repeatability is
  covered in Stage 2.

## Notes

- The base `skid_loader` and the three attachments share `kind: loader` and
  `mount: self_propelled`, but differ by id, width, price and
  `suitableConstructTasks`; nothing collapses them.
- No runtime probe was performed; all claims above are `source-verified`.
