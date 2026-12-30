# 01 — Identity, catalog and discovery

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Single catalog row with the exact literals | `src/farmbench/catalog/data/equipment.json` (`id: "roller"`) | source-verified | PASS — one row: name `Roller`, kind/tier `roller`/`T1`, `mount: "tractor"`, `required_power_hp: 75`, `working_width_m: 6.1`, `capabilities: ["roll"]`, `purchase_price_cents: 700000`, `used_price_cents: 367500`, `lease_cents_per_month: 15750`, `lead_time_days: 0` |
| 2 | No duplicate / shadow catalog row | `parseEquipmentCatalog` (`Duplicate machine ID`) | source-verified | PASS — exactly one machine with `id: "roller"`; the second literal hit is the `kind: "roller"` field of the same row |
| 3 | `roll` is a first-class operation | `EQUIPMENT_OPERATIONS` (`src/farmbench/catalog/equipment.ts`) | source-verified | PASS — `'roll'` is a literal; `assertOperationCoverage` requires some machine chain for it (the roller row satisfies it) |
| 4 | `roll` is a first-class work-order operation | `WORK_ORDER_OPERATIONS` (`src/farmbench/engine/scheduler/work-orders.ts`) | source-verified | PASS — `'roll'` is enumerated, not a stub |
| 5 | Catalog validation runs on load | `parseEquipmentCatalog` → `validateMachine`, `assertNoOrphanImplements`, `assertOperationCoverage` | source-verified | PASS — `required_power_hp` enforced for tractor mounts; a compatible 75 hp tractor exists (`utility_tractor_75`) so the orphan check passes |
| 6 | Prices consumed as price / residual / lease | `buy_machine`, `lease_machine`, `auctionRealisedGrossCents` | source-verified | PASS — `purchase_price_cents` is the cash price, `used_price_cents` is the used price, `lease_cents_per_month` is the monthly lease |
| 7 | Provider-visible registration | `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`) → `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts`) → `providerVisibleTools` | source-verified | PASS — none of the machinery entries is a placeholder or `agentSafe: false` |
| 8 | Status read names the implement | `get_machinery_status` (`machineryToolEntries`, order 43, phase `*`) | source-verified | PASS — the response carries `equipmentCatalog[]` with `equipmentId`, `name: "Roller"`, tier, hp requirement, width, prices and `capabilities: ["roll"]`, plus per-machine rows keyed by `equipmentId` |
| 9 | No silent tier upgrade | `machineTierAllowedFor` (`src/farmbench/engine/equipment-acquisition.ts`) | source-verified | PASS — T1 returns `true` without a qualification gate, so the 75 hp class is neither upgraded nor gated |
| 10 | `get_crop_guide` / field status does not collapse the machine | `get_machinery_status`, `get_field_status` | source-verified | PASS — the machinery read names the roller row; the field read publishes soil/trafficability and crust fields, not a generic roller alias |

## Trace

- **Public tool / action / schema.** `get_machinery_status` — domain `machinery`, action `status`, phase `*`,
  registry order 43, no `inputSchema` (generated closed fallback schema, `additionalProperties: false`).
  The catalog rows are published through the response, not a separate discovery tool.
- **Registration and availability predicate.** `machineryToolEntries` is spread into `TOOL_REGISTRY`
  (`src/farmbench/tools/registry.ts`); `isAgentAdmitted` returns `tool.placeholder !== true && tool.agentSafe !== false`;
  `availableToolsForState(state, phase)` filters by phase and by `tool.available`/`tool.prerequisite`
  (neither is set → reachable in every phase).
- **Handler.** `src/farmbench/tools/registry/machinery.ts` `get_machinery_status` handler
  (line ~650) reads `state.machinery.machines` and `context.catalog.equipment.machines`.
- **Engine mutation.** None — read-only.
- **Scheduler / Night caller.** None — read-only.
- **Persisted state and invariants.** Reads `state.machinery.machines`, `state.finance.cashCents`,
  `state.clock`. Catalog row is validated at load by `parseEquipmentCatalog`.
- **Observation / alert.** `get_machinery_status` is the canonical machine read; the
  `equipmentCatalog` block is always included.
- **Ledger / NAV settlement.** None on read. The three price literals are consumed later by
  `buy_machine` (`purchase_price_cents` / `used_price_cents`), `lease_machine`
  (`lease_cents_per_month`) and `sell_machine` / auction valuation (`resaleValueAtCondition` from
  `fullConditionValueCents`).
- **Exact source symbols.** `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`,
  `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`,
  `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`,
  `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`,
  `src/farmbench/tools/registry.ts#providerVisibleTools`.
- **Evidence class:** `source-verified` throughout.

## Findings raised

None.
