# Stage 1 — Identity, catalog and discovery

Verdict: **Not functional**. No `flower_cutter` catalog row exists, `EQUIPMENT_OPERATIONS` has no cut action, and the nearest mower row (`forage_cutter`) is scoped to `alfalfa`/`cover_mix`; the machinery tool group therefore has no flower-cut entry to expose.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No `flower_cutter` row in the equipment catalog; no `cut_flowers`/`cut_stems` literal in `src/farmbench/catalog/equipment.ts:8-29` |
| Reachable | Fail | No catalog id for a handler to resolve; `machineryToolEntries` cannot publish an entry for a row that does not exist |
| Executed | Fail | No handler branch can resolve `equipmentId:'flower_cutter'` |
| Effective | Fail | No class/hp/width/rate/price triplet to price or schedule a stem cut |
| Observable and recoverable | Fail | `get_machinery_status` has no cutter to report; no enabling tool can be named |
| Settled and durable | Fail | No asset id is minted; no NAV bucket or ledger posting is possible |
| Repeatable and economical | Fail | Nothing repeatable exists; catalog validation is deterministic but validates only shipped rows |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Operations enum has no flower cut | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS:8` | 19 literals: `till … mow_forage, rake_forage, bale_forage, haul, transport_machine, construct`; no `cut_flowers`/`cut_stems` | source-verified |
| Catalog loader validates only shipped rows | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog:176` | Parses equipment JSON against the enum; adds no synthesized machine | source-verified |
| Nearest analog is a forage mower | `src/farmbench/catalog/data/equipment.json:709-739` | `forage_cutter`, `kind:mower`, `required_power_hp:75`, `acres_per_hour:5.5`, `crop_scope:[alfalfa,cover_mix]`, prices 1,200,000/630,000/27,000¢, `lead_time_days:7` | source-verified |
| No `flower_cutter` row anywhere in catalog data | `src/farmbench/catalog/data/equipment.json` (full file search) | Zero matches for `flower_cutter`, `cut_flowers`, `sunflower_flowers`, `florist` | source-verified |
| Crop vocabulary cannot express the scope | `src/farmbench/catalog/schemas.ts#CROP_IDS:43` | 15 grain/forage ids; no `cut_flowers` or `sunflower_flowers` | source-verified |
| Machinery tools are exposed once, generically | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:690` | Buy/lease/sell/status entries exist for catalog rows; no flower entry | source-verified |
| One registry, no shadow | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#providerVisibleTools:736`, `#exportToolSchemas:802` | Duplicate names throw; visibility hides placeholders only; no cutter row to register | source-verified |
| Design intent names machinery generically | `lat.md/machinery-labor.md:11` | Wear, resale, acquisition and calibration are documented; no flower implement | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Intended actions would be `buy_machine`, `lease_machine`, `sell_machine` and `get_machinery_status` from `src/farmbench/tools/registry/machinery.ts#machineryToolEntries:690`, with `equipmentId:'flower_cutter'`. No such argument value is admitted by any catalog row; the exported schema view (`registry.ts#exportToolSchemas:802`) therefore cannot advertise the cutter.
2. **Registration / availability.** `registry.ts#TOOL_REGISTRY:578` builds one ordered registry and `#providerVisibleTools:736` hides only `placeholder` entries; `availableToolsForState` (`registry.ts:714`) filters by phase/state. The machinery entries are registered once, but there is no flower-specific registration and no shadow registration to hide.
3. **Handler.** Dispatch resolves tools by name through `registry.ts#TOOL_BY_NAME:635` and `src/farmbench/runner/dispatcher.ts#invokeTool:832`. Any handler lookup by `equipmentId` resolves only against loaded catalog rows; the lookup cannot succeed for the cutter.
4. **Engine mutation.** None for the cutter. `src/farmbench/engine/equipment-acquisition.ts#buyMachine:53` and `#leaseMachineCostCents:107` operate on catalog prices and lead times that this entity never supplies.
5. **Scheduler / Night caller.** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16` has no flower-cut operation, so no Night pass can dispatch the cutter.
6. **Persisted state + invariants.** `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` enforces unique bound machine ids; with no row, no cutter id can be minted or validated.
7. **Observation / alert.** `src/farmbench/engine/observe.ts#buildObservation:2280` publishes a machinery view built from owned machines; the cutter is absent, so no condition, hours-until-service or acquisition hint is disclosed.
8. **Ledger / NAV settlement.** No purchase ledger post occurs; `src/farmbench/engine/scoring.ts#computeNav:757` counts owned machines and structures, neither of which can contain this cutter.
9. **Exact symbols / evidence class.** All rows above are **source-verified** from the current tree; the design-doc row is **committed-artifact** intent only. No row is **runtime-probed**.

## Findings

FCUT-01 (Critical) and FCUT-02 (Critical) apply directly; FCUT-11 (Medium) covers the schema consequence. See `findings-and-fixes.md`.
