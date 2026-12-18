# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional** (economic caveat FC-USED-NAV, tracked in findings-and-fixes.md)

## Claim under test

The catalog resolves `field_cultivator_15ft` exactly once as a tillage T1 `till` implement (1,200,000¢ new / 630,000¢ used / 27,000¢ lease, 0-day lead, 150 hp floor, 4.6 m); a used purchase arrives at condition 58 / 2,000 h and the opening fleet unit is condition 60 with a 600,000¢ resale anchor; `buy_machine`/lease debit cash once and make the cultivator immediately available.

## Evidence matrix

| Aspect | Finding | Exact source symbol / file | Evidence class |
|---|---|---|---|
| Catalog ID/name/kind/tier/capability | `field_cultivator_15ft`, "Field cultivator (15 ft)", `tillage`, `T1`, `capabilities: ["till"]`, `mount: tractor`, `crop_scope: []` | `src/farmbench/catalog/data/equipment.json` (machine row ~L331) | committed-artifact + source-verified |
| Prices / lead / power / width | `purchase_price_cents:1200000`, `used_price_cents:630000`, `lease_cents_per_month:27000`, `lead_time_days:0`, `required_power_hp:150`, `working_width_m:4.6`, `fuel_capacity_l:null` | same catalog row | committed-artifact |
| `till` is a published operation | `EQUIPMENT_OPERATIONS` includes `'till'` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Loader validates exactly one row, no duplicate IDs | `parseEquipmentCatalog` throws on duplicate machine ID; `validateMachine` requires a tractor-mounted implement to have `required_power_hp`; `assertNoOrphanImplements` needs a ≥150 hp tractor | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage` | source-verified |
| Schema admits the row | `MachineSchema` requires positive `required_power_hp` for tractor mount, integer prices, `lead_time_days` 0..365 | `src/farmbench/catalog/equipment.ts#MachineSchema` | source-verified |
| Starting unit | condition 60, `engine_hours:null`, `resale_value_cents:600000` | `src/farmbench/catalog/data/equipment.json` (starting_fleet ~L1057) | committed-artifact |
| Starting unit mint | full-condition basis = 600000×100/60 = 1,000,000; persisted resale via `withRecomputedResale`; invariant `resaleValueCents ≤ anchor` | `src/farmbench/engine/scenario.ts#createInitialFarm` (fleet map ~L587-640) | source-verified |
| Idempotent cash-accurate buy | `buy_machine` posts one `equipment` debit / `cash` credit via `applyEffects`, then `buyMachine(... cashAlreadyPosted:true)`; replay marker returns `idempotentReplay` | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`buy_machine` ~L831-1311) | source-verified |
| Immediate availability | 0-day lead → `leadTimeDays === 0`, `availableDay` stamp omitted, `machineDelivered` returns true | same `buy_machine`; `src/farmbench/engine/machinery.ts#machineDelivered`, `#equipmentLeadTimeDays` | source-verified |
| Used unit arrives worn | `condition:58`, `engineHours:2000`, `lastServiceEngineHours:2000`; minted resale via `realisticResaleValueCents` (sale-quote basis) | `src/farmbench/tools/registry/machinery.ts` (~L1162-1196); `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION`, `#realisticResaleValueCents` | source-verified |
| Lease price | `leaseMachineCostCents(monthly, 12) = monthly×12`; `lease_machine` tool debits and stamps expiry | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`; `src/farmbench/tools/registry/machinery.ts` (`lease_machine` ~L1742-1923) | source-verified |
| Second buy refused | `duplicateEquipmentAcquisition` refuses any existing `equipmentId` with `DUPLICATE_EQUIPMENT` + `sell_machine` | `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition` (~L593), used at ~L963 | source-verified |
| `recommendationId` admitted | fallback schema admits `buy_machine` keys incl. `recommendationId` (snake alias normalized) | `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (~L1366) | source-verified |

## Full trace

- **Public tool / schema.** `buy_machine` (domain `machinery`, action `buy`, phase `M/A/E`); hand-written input schema plus generated fallback keys `options`, `optionIds`, `used`, `recommendationId`. `lease_machine` (action `lease`). Provider schema exposes `purchasePriceCents/usedPriceCents/leaseCentsPerMonth/workingWidthM/powerRequirementHp/leadTimeDays` through `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, ~L638-720).
- **Registration/availability.** One `machineryToolEntries` array is spread once into `orderedTools` (`src/farmbench/tools/registry.ts` ~L189); `TOOL_REGISTRY` asserts unique tool names at construction (~L908-917); `providerVisibleTools()` filters placeholders/agentSafe; `availableToolsForState` applies phase + prerequisite + `available` predicates.
- **Handler → engine mutation.** Buy resolves the catalog row, tier gate (`machineTierAllowedFor`), used/new price, factory options, lead time, owner hours, financing; mints a `MachineState`; posts one balanced ledger line; `buyMachine` adds the asset and records purchase basis. Lease mints a leased machine with expiry stamps and debits `monthly × 12`.
- **Scheduler/Night.** Delivery notices are emitted by `applyDeliveryNotices` on the machine's available ordinal, but 0-day lead makes the cultivator immediately bound (`machineAvailableOrdinal` null → `machineDelivered` true). `applyMachineOdometer` runs the unconditional Night pass (F-EQ-02 resolved).
- **Persisted state / invariants.** Machine stored in `state.machinery.machines`; `assertStateInvariants` checks unique machine ids, referenced structures, and finite resale (`src/farmbench/engine/state/invariants.ts` ~L1363, ~L1568-1575). Dispatcher runs it on post-invoke state (`src/farmbench/runner/dispatcher.ts#invokeToolCore` ~L1620).
- **Observation.** `get_machinery_status` publishes identity, prices, width, power, capability; `NOTICE-MACHINE-DELIVERED` enables `get_machinery_status`.
- **Ledger/NAV.** Purchase posts `equipment`/`cash` once; NAV machinery bucket = Σ `machine.resaleValueCents` (`src/farmbench/engine/scoring.ts` ~L780-781).
- **Recovery.** `INSUFFICIENT_CASH` names `borrow_operating_line`; `DUPLICATE_EQUIPMENT` names `sell_machine`; `LEAD_TIME_EXCEEDS_HORIZON` is not reachable for a 0-day item.

## Rejection codes verified

`UNKNOWN_EQUIPMENT`, `CATALOG_UNAVAILABLE`, `TIER_NOT_QUALIFIED` (`manage_workforce`/certify), `USED_UNAVAILABLE`, `VALIDATION_ERROR` (factory option / recommendationId mismatch), `DUPLICATE_MACHINE`, `DUPLICATE_EQUIPMENT` (`sell_machine`), `NO_OPERATOR`, `LOAN_LIMIT_EXCEEDED`, `INSUFFICIENT_CASH` (`borrow_operating_line`), `STALE_ADVICE`, `LEAD_TIME_EXCEEDS_HORIZON`. Each returns `state` unchanged on refusal.

## Caveat (not a loop blocker)

FC-USED-NAV (Medium): the used mint is now sale-quote-consistent, but 630,000¢ paid yields ~261,000¢ NAV. Quantified in findings-and-fixes.md; stage 10 carries the disposal side.

Back to [index](README.md).
