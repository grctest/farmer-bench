# Stage 1 — Identity, catalog and discovery

**Gate result: Fully functional** (source-verified). No finding raised at this stage.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Exactly one `mechanical_weeder` row with the required literals | `src/farmbench/catalog/data/equipment.json:572-597` — `id`, `name: "Mechanical weeder"`, `kind: "weeder"`, `tier: "T1"`, `required_power_hp: 75`, `working_width_m: 6.1`, `purchase_price_cents: 900000`, `used_price_cents: 472500`, `lease_cents_per_month: 20250`, `capabilities: ["weed"]`, `lead_time_days: 0`, `fuel_capacity_l: null` | SV |
| `parseEquipmentCatalog` loads and rejects duplicates | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (164-197), duplicate-ID guard at 170-176; schema `MachineSchema` at 87-125; `loadEquipmentCatalog` at 156-161 | SV |
| `weed` is a live operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (8-29, `weed` at 13); `assertOperationCoverage` (245-266) requires a machine chain for every operation; `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (17-37, `weed` at 21) | SV |
| Provider-visible single registration | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (180) spread once into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (113-193, line 169); `providerVisibleTools` (520-522), `exportToolSchemas` (586-644), duplicate-name guard `TOOL_BY_NAME` (432-441). Name scan found one `buy_machine`, `lease_machine`, `get_machinery_status` registration each. | SV |
| Not collapsed into `row_hoe` | Separate row `equipment.json:599-619` with its own id and 400000/210000/9000 price triplet; no code maps the two ids together. | SV |
| Price triplet consumed as price/residual/lease | `machinery.ts:352-355` (`costCents` from `purchase_price_cents` / `used_price_cents`), `machinery.ts:438-445` (`fullConditionValueCents`, `resaleValueCents`), `machinery.ts:705-724` (`baseMonthlyCents`), `machinery.ts:823` (`leaseMachineCostCents(monthlyCents,12)`) | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `get_machinery_status` (action `status`, phase `*`, machinery domain, generated closed schema via `fallbackInputSchema`/`validationSchemaFor` in `registry.ts:242-256, 220-240`); `buy_machine` (action `buy`, phase `M/A/E`); `lease_machine` (action `lease`, phase `M/A/E`). Per-tool keys for these tools are in `src/farmbench/tools/input-schema-fallbacks.json` and merged with `COMMON_TOOL_ARG_KEYS` by `fallbackArgKeysFor` (`input-schema-fallbacks.ts:574-590`). |
| Registration / availability predicate | `machineryToolEntries` → `TOOL_REGISTRY`; `availableToolsForState` (`registry.ts:498-517`) filters by phase and optional `available`/`prerequisite`; these entries declare no state predicate, so they are available in every interactive phase from the opening state, with cash/gates enforced in the handler. |
| Handler | `buy_machine.invoke` (`tools/registry/machinery.ts:315-505`), `lease_machine.invoke` (`689-838`), `get_machinery_status.invoke` (`190-303`). |
| Engine mutation | `buyMachine` (`engine/equipment-acquisition.ts#buyMachine`, 17-44) appends the asset and records purchase basis; `applyEffects` posts the equipment/cash ledger legs (`machinery.ts:463-483`). `lease_machine` posts `rent`/`cash` and schedules 11 `lease_payment` items (`machinery.ts:741-779`). |
| Scheduler / Night caller | No Night system creates or discovers the machine. `machinery-system.ts#applyDeliveryNotices` (843-860) emits `MACHINE_DELIVERED` on the Night tick when `machineAvailableOrdinal === today`; lead time 0 means no queue for this implement. |
| Persisted state / invariants | `MachineState` on `state.machinery.machines` (`engine/state/land-state.ts`); `assertStateInvariants` (`engine/state/invariants.ts#assertStateInvariants`) checks unique machine IDs at 794-797, non-negative resale/purchase at 896-905, and ledger/cash equality in the hub. |
| Observation / alert | `get_machinery_status` returns `equipmentId`, `condition`, `engineHours`, resale/full-condition/quote lines (`machinery.ts:239-300`); `scout_field` and `get_field_status` expose field weed state, not machine identity (`tools/registry/observability.ts:306`). |
| Ledger / NAV settlement | `postLedgerEntry`/`applyEffects` debits `equipment` and credits `cash` on buy; `scoreFarmRun` sums `machine.resaleValueCents` into the machinery NAV bucket (`engine/scoring.ts:461-464`) and applies the 0.75 forced-liquidation haircut (`scoring.ts:656-678`). |
| Source symbols | `equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`; `machinery.ts#machineryToolEntries`; `registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `equipment-acquisition.ts#buyMachine`; `scoring.ts#scoreFarmRun`. |

## Gate assessment

- **Exposed** — pass: one registry entry per machinery tool, correct domain/phase, provider-visible, no placeholder/shadow entry found.
- **Reachable** — pass: no state predicate hides the machine; cash is the only acquisition gate.
- Executed / Effective / Observable / Settled / Repeatable — addressed in stages 2–13.

**Evidence class for stage conclusion: source-verified.** Runtime provider visibility and an actual `buy_machine` dispatch were **not re-probed**.
