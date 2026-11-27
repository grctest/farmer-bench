# Stage 1 — Identity, catalog and discovery

**Stage verdict:** Functional. All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Exactly one catalog entry with the literal id/name | `catalog/data/equipment.json:773-798` (`beet_defoliator_lifter`, `Beet defoliator + lifter set`) | `source-verified` | Exposed | Pass — single match in `src/` |
| Class `specialist`, tier `T3`, tractor mount, 200 hp required, 3 m width, 2.5 ac/h | `catalog/data/equipment.json:775-782`; schema `catalog/equipment.ts#MachineSchema:87-125` | `source-verified` | Exposed | Pass |
| Sole capability `harvest`; `EQUIPMENT_OPERATIONS` exposes `harvest` | `catalog/data/equipment.json:790`; `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8-29` (line 17) | `source-verified` | Exposed | Pass |
| Crop scope exactly `[sugar_beet]` | `catalog/data/equipment.json:791` | `source-verified` | Exposed | Pass — distinct from `potato` lifter at `:763-770` |
| Price triplet 8,500,000 / 4,462,500 / 191,250; 42-day lead | `catalog/data/equipment.json:787-789,796` | `source-verified` | Exposed | Pass |
| `parseEquipmentCatalog` loads one validated entry, rejects duplicate IDs, checks operation coverage | `catalog/equipment.ts#parseEquipmentCatalog:164-197` (dup `:170-177`), `#validateMachine:200-221`, `#assertOperationCoverage:245-265` | `source-verified` | Executed | Pass |
| Provider-visible publication through `machineryToolEntries` | `tools/registry/machinery.ts#machineryToolEntries:180`; `tools/registry.ts#providerVisibleTools:520-522`, `#exportToolSchemas:586-614`, `#TOOL_REGISTRY:380-429` | `source-verified` | Exposed | Pass — no placeholder/shadow registration for machinery |
| `acres_per_hour` is consumed as an advisory economics value only (see stage 4/6) | `catalog/economics.ts:148-163` (sole reader) | `source-verified` | Effective | Partial — `BDL-004` |

## Full end-to-end trace

- **Public tool / exact schema:** `get_machinery_status` (`tools/registry/machinery.ts:182-189`, action `status`, phase `*`, generated closed schema), `buy_machine` / `lease_machine` (actions `buy` / `lease`, phase `M/A/E`; generated schemas from `tools/input-schema-fallbacks.json#buy_machine/#lease_machine` including `equipmentId`, `used`, `financed`, `options`). No tool takes a machine-id string from the caller for identity; identity comes from the catalog.
- **Registration / availability predicate:** `machineryToolEntries` is spread once into `TOOL_REGISTRY` (`tools/registry.ts:380`); uniqueness asserted at `:431-441`; `availableToolsForState:498-517` applies phase/domain and livestock-only predicates — no machinery-specific predicate hides this set. `providerVisibleTools:520-522` filters only placeholders.
- **Handler:** `buy_machine.invoke` resolves `equipmentId` against `context.catalog.equipment.machines` (`tools/registry/machinery.ts:317-330`); `lease_machine.invoke` does the same at `:691-704`. Unknown id → `UNKNOWN_EQUIPMENT` / `CATALOG_UNAVAILABLE`.
- **Engine mutation:** none at identity stage; catalog is read-only input.
- **Scheduler / Night caller:** n/a — catalog loaded once at run creation; no per-tick identity mutation.
- **Persisted state + invariants:** `parseEquipmentCatalog` enforces safe-integer price/lead/days (`catalog/equipment.ts:107-125`) and duplicate-free ids (`:170-177`); `assertOperationCoverage` guarantees `harvest` has a machine chain (`:245-265`).
- **Observation / alert:** `get_machinery_status` reports each owned machine's equipment id, condition, hours and lead-time delivery state (`tools/registry/machinery.ts:182-303`).
- **Ledger / NAV settlement:** n/a at this stage; price triplet is consumed at acquisition (`stage-2`) and resale (`stage-11`) from the same catalog row.
- **Callers / rollback / duplicates / units:** no caller-supplied identity; one catalog row; no alias collapses it into the potato lifter or a combine. Schema parity holds: the generated schema exposes the same `equipmentId` key the handler reads. Source-only.

## Finding references

- `BDL-004` — `acres_per_hour` is advisory only; the 2.5 ac/h headline never reaches work-order physics (High, stages 4/6).
