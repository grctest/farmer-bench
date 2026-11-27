# Stage 1 — Identity, catalog and discovery

Verdict: **Fully functional**. The single `forage_cutter` entry carries every advertised literal, is validated by the catalog loader, and its acquisition/configure tools are provider-visible with a single registry entry.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | One `forage_cutter` machine row; four capabilities present in `EQUIPMENT_OPERATIONS`; acquisition tools registered once (`TOOL_BY_NAME` asserts uniqueness) |
| Reachable | Pass | `providerVisibleTools()` includes machinery entries (none marked `placeholder`); phase `M/A/E` for buy/lease/sell |
| Executed | Pass | Handlers resolve catalog entry by `equipmentId` via `context.catalog.equipment.machines` |
| Effective | Pass | Catalog values drive price, lead time, capability, crop scope and rate |
| Observable + recoverable | Pass | `get_machinery_status` reports `equipmentId`, condition, hours, valuation |
| Settled + durable | Pass | Purchase posts once through `applyEffects`; asset added with unique `machineId` |
| Repeatable + economical | Pass (source) | `parseEquipmentCatalog` is deterministic; ID uniqueness enforced |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Catalog id/name/class/tier | `src/farmbench/catalog/data/equipment.json:626-629` | `id=forage_cutter`, `name=Forage cutter/mower`, `kind=mower`, `tier=T1`, `mount=tractor` | source-verified |
| 75 hp requirement, 4.6 m, 5.5 ac/h | `equipment.json:632-635` | `required_power_hp=75`, `working_width_m=4.6`, `acres_per_hour=5.5` | source-verified |
| Four operations, exact crop scope | `equipment.json:643-649` | capabilities `harvest, terminate_cover, mow_forage, rake_forage`; `crop_scope=[alfalfa, cover_mix]` (not `any`) | source-verified |
| Price triplet and 7-day lead | `equipment.json:640-642,654` | purchase 1,200,000¢; used 630,000¢; lease 27,000¢/month; `lead_time_days=7` | source-verified |
| Operations enum admits all four | `src/farmbench/catalog/equipment.ts:8-29` | `harvest`(17), `terminate_cover`(14), `mow_forage`(23), `rake_forage`(24) in `EQUIPMENT_OPERATIONS`; no shadow alias | source-verified |
| Single validated entry, no duplicate IDs | `equipment.ts:164-197` (`parseEquipmentCatalog`), `equipment.ts:170-176` | duplicate-id and orphan-implement checks fail closed | source-verified |
| Compatibility graph enforced | `equipment.ts:224-266` (`assertNoOrphanImplements`, `assertOperationCoverage`) | tractor-mounted implements require a ≥ hp tractor; every enum operation has a chain | source-verified |
| Provider-visible machinery surface | `src/farmbench/tools/registry/machinery.ts:180` (`machineryToolEntries`), `src/farmbench/tools/registry.ts:380-444,520-522,586-609` | `TOOL_REGISTRY` built once, duplicate names throw, `providerVisibleTools()` hides only `placeholder===true` | source-verified |
| Schema parity | `registry.ts:392-427`, `src/farmbench/tools/input-schema-fallbacks.ts:573-590` | generated closed schemas with `additionalProperties:true`; see FC-14 for undeclared keys | source-verified |

## Full trace

1. **Public tool/action + schema.** `buy_machine` (`registry/machinery.ts:309-314`, domain `machinery`, action `buy`, phase `M/A/E`); `lease_machine` (`registry/machinery.ts:683-688`); `sell_machine` (`registry/machinery.ts:511-514`); `get_machinery_status` (`registry/machinery.ts:184-188`, phase `*`). Schemas are generated via `fallbackInputSchema` because these entries omit `inputSchema` (`registry.ts:392-402`); declared keys come from `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:573-590`).
2. **Registration / availability.** `machineryToolEntries` (`registry/machinery.ts:180`) is spread into `orderedTools`; `TOOL_REGISTRY` sorts by `order`, wraps dry-run domains, asserts unique names (`registry.ts:380-441`). `providerVisibleTools()` (`registry.ts:520-522`) and `exportToolSchemas()` (`registry.ts:586-609`) publish them; `availableToolsForState()` (`registry.ts:498-517`) filters by phase/prerequisite (machinery entries declare no state predicate).
3. **Handler.** `invokeTool` (`src/farmbench/runner/dispatcher.ts:798-879`, validation at 1169-1179, normalization at 1385-1387 via `normalizeToolArgKeys`) → handler resolve by `equipmentId` (`registry/machinery.ts:318-320`, `692-694`).
4. **Engine mutation.** No mutation in stage 1; catalog is read-only authority (`loadEquipmentCatalog`, `equipment.ts:156-161`).
5. **Scheduler / Night caller.** None in stage 1. Delivery notices run at Night (`machinery-system.ts:843-860`, 312-314) but are stage 2.
6. **Persisted state + invariants.** Catalog identity is copied into `MachineState.equipmentId` at acquisition (`registry/machinery.ts:432`, `787`); ID uniqueness via `nextMachineId` (`registry/machinery.ts:83-90`) and `DUPLICATE_MACHINE` guard (`:359-363`, `:729-733`).
7. **Observation / alert.** `get_machinery_status` exposes `equipmentId`, condition, `hoursUntilService`, grounded, delivered, resale/full-condition/book/sale values (`registry/machinery.ts:239-300`); `buildObservation` publishes a machinery view (`observe.ts`, `observe-views.ts:1211`).
8. **Ledger / NAV settlement.** Not in stage 1; pricing enters at buy/lease (stage 2) and NAV at `scoreFarmRun` machinery bucket (`scoring.ts:461-464`).
9. **Exact symbols / evidence class.** All above are **source-verified**; catalog literals are also **committed-artifact** (shipped JSON).

## Findings

FC-14 (Low) concerns undeclared but tolerated schema keys; it does not break identity/discovery. See `findings-and-fixes.md`.
