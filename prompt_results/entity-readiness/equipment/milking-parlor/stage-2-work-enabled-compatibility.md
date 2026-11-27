# Stage 2 — Work enabled and compatibility

**Stage verdict: Not functional for the parlor.** A `construct` operation exists in both the equipment and work-order operation enums, but no tool creates a `construct` work order and no handler binds a parlor to a milking action. Actual milking is an instant `manage_livestock action=collect` whose only machine check is "delivered". `checkMachineConfigure` validates implements/headers and never binds a parlor, operator or herd.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| `construct` catalog capability | Exactly one capability on the parlor row | `src/farmbench/catalog/data/equipment.json:844` | source-verified |
| `construct` work-order operation | Enumerated but with no creating tool or completion handler | `src/farmbench/engine/scheduler/work-orders.ts:32`; no `construct` hit in `src/farmbench/tools/**` | source-verified (defect MP-01) |
| Collect machine gate | `hasParlor` = any machine with `equipmentId === 'milking_parlor'` and delivered; no skill/stalls/condition/outOfService check | `src/farmbench/tools/livestock/registry-livestock.ts:723-743` | source-verified (defect MP-01) |
| `checkMachineConfigure` scope | Validates power hp, implement capability, header crop scope and switch hours only | `src/farmbench/engine/machinery.ts:463-524`; `src/farmbench/tools/registry/machinery-configure.ts:143-160` | source-verified (defect MP-06) |
| 6-stall cap | "6-stall" is a display-name string; no stall field, no concurrency check; dairy housing cap is species-level 40 | `src/farmbench/catalog/data/equipment.json:828`; `src/farmbench/engine/livestock-constants.ts:7-15` | source-verified (defect MP-08) |
| Operator-hours | `collectLivestock` reads no worker, hours or capacity; product units come from the night tick | `src/farmbench/tools/livestock/registry-livestock.ts:664-1002,244-271` | source-verified (defect MP-01) |
| Over-capacity path | No over-capacity code exists on the milking path; guard paths are withdrawal/SCC/temperature only | `registry-livestock.ts:787-882` | source-verified |
| Schema for cow ids/frequency | `animalIds` is in the broad validation set and in `COMMON_TOOL_ARG_KEYS`; `stalls`/`cowIds`/`milkingFrequency` are in neither | `src/farmbench/tools/input-schema-fallbacks.ts:336,414-465`; `src/farmbench/tools/registry.ts:221-240` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock` (`livestock`, `manage`, `M/A/E`) action `collect` with `product: 'milk'`, optional `unit`, `animalIds`, `tankTempC`; generated closed provider schema from `src/farmbench/tools/input-schema-fallbacks.json` (`manage_livestock`), broad dispatch schema from `VALIDATION_ARG_KEYS` (`registry.ts:221-240,315-324`). No public tool accepts `stalls`, `cowIds` or a parlor `machineId` for milking. `configure_machine` accepts `machineId`, `attachmentId`, `headerId`, `operation`, factory options (`registry/machinery-configure.ts:22-28`).
- **Registration / availability predicate.** `manage_livestock` is registered once (`src/farmbench/tools/livestock/livestock.ts:8-22`) with `available: state.livestock.length > 0` and `prerequisite: 'livestock'`; `availableToolsForState` enforces both (`registry.ts:498-517`). `configure_machine` is registered once (`registry/machinery.ts:679`, `registry/machinery-configure.ts:19`).
- **Handler.** `manageLivestock` dispatches `collect` to `collectLivestock` (`registry-livestock.ts:208`, `664-1002`). The only parlor read is `state.machinery.machines.some(m => m.equipmentId === 'milking_parlor' && machineDelivered(...))` (`723-730`); a serviced robotic milker via `assetForRule(state,'set_milking',herd.id)` is the alternative (`731`).
- **Engine mutation.** On success the handler decrements herd product units, stamps `lastMilkDay`/`lastMilkYear`/`missedMilkings = 0`, mints an inventory lot, and posts a ledger entry (`registry-livestock.ts:930-968`). It never touches `state.machinery`, `state.workOrders`, or labour/capacity.
- **Scheduler / Night caller.** No work order is created or advanced for milking. `productUnitsPerHead` accrues milk at Night from `dailyMilkKg` (`src/farmbench/engine/livestock-tick.ts:1032-1049`; `src/farmbench/engine/livestock-tick-helpers.ts:513-539`), so "collect" merely draws a pre-accrued daily pool.
- **Persisted state + invariants.** Herd product pools and `milkingsPerDay` persist (`src/farmbench/engine/state/herd-state.ts:180-192`); `assertStateInvariants` checks work-order machine/operator binding (`invariants.ts:462-465`) — inapplicable because no milking order exists.
- **Observation / alert.** Missing parlor returns `PREREQUISITE` with `prerequisite: 'milking_parlor'`, `enablingTool: 'buy_machine'` (`registry-livestock.ts:733-741`). `get_machinery_status` is the only condition readout (`registry/machinery.ts:182-303`).
- **Ledger / NAV settlement.** Collect posts inventory debit / livestock_sales credit at catalog value (`registry-livestock.ts:917-929`); no labour or machine cost is posted, so the advertised 2–3 h/40 cows has no cash or capacity consequence.
- **Exact symbols / evidence class.** All **source-verified**; no runtime binding probe was performed.
