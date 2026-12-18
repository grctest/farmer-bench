# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional.** (Economic caveat GH-USED-NAV is reported in `findings-and-fixes.md`; it does not break the acquisition mechanics.)

Persona: seed `grain-header-20ft-audit-2026`, `standard`, opening standing small grain, 365-day / 1,460-tick horizon, second season considered. No runtime probe.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| One unambiguous catalog entry, distinct from `corn_header_8row` | committed-artifact | `catalog/data/equipment.json` `grain_header_20ft` row (id, name, `kind: header`, `mount: combine`, width 6.1, speed 8) | pass |
| Three distinct price figures, not aliases | committed-artifact | same row: `purchase_price_cents: 2800000`, `used_price_cents: 1470000`, `lease_cents_per_month: 63000`, `lead_time_days: 7` | pass |
| Loader rejects duplicate ids / bad fleet ids / header without mount or scope | source-verified | `catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#assertNoOrphanImplements` | pass |
| Grain-handling catalog loads alongside | source-verified | `catalog/grain-handling.ts#loadGrainHandlingCatalog` (bundle member) | pass |
| Opening fleet condition 60 + 800,000¢ anchor persisted | source-verified + committed-artifact | `equipment.json` `starting_fleet` row; `engine/scenario.ts#buildStartingState` lines 587–640 | pass |
| Buy debits cash once, mints uniquely identified header, queues 7-day delivery | source-verified | `tools/registry/machinery.ts#machineryToolEntries` `buy_machine` lines 890–892, 1157–1237, 1250–1280 | pass |
| Second purchase cannot mint an unpriced header or bypass lead time | source-verified | same handler: `nextMachineId(state)` (caller id echoed `ignoredArgs`), `equipmentLeadTimeDays`, `latePlantingWindowVerdict`, `INSUFFICIENT_CASH` | pass |
| Lead time produces a dated delivery notice; availability gates binding | source-verified | `engine/machinery-system.ts#applyDeliveryNotices` (2233), `#machineDelivered` / `#machineAvailableOrdinal` (699–718) | pass |
| `recommendationId` admitted on closed buy schema | source-verified | `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (`buy_machine` → `recommendationId`) | pass (Resolved since prior audit: COMMON-06) |

## Complete trace

- **Exposed:** `buy_machine`, `lease_machine`, `get_machine_status` are single registered entries in `machinery.ts#machineryToolEntries` (orders 44, 68, 43); phase `M/A/E`, `machinery` domain; `TOOL_REGISTRY` asserts name uniqueness (`registry.ts#TOOL_BY_NAME` 908–917); `providerVisibleTools()` filters placeholders/unsafe; `exportToolSchemas()` publishes the closed provider schema.
- **Reachable:** `availableToolsForState` gates by phase/state; tier gate `machineTierAllowedFor` → `TIER_NOT_QUALIFIED`; `INSUFFICIENT_CASH` with enabling `borrow_operating_line`. Used path refuses when `used_price_cents` absent (`USED_UNAVAILABLE`).
- **Executed:** handler computes `costCents` from the exact catalog field (used vs new), `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)`, posts one balanced `equipment`/`cash` ledger pair via `applyEffects`, then `buyMachine(..., cashAlreadyPosted: true)`.
- **Effective:** new header minted at condition 100 / 0 h / resale = purchase; used minted at `USED_MACHINE_CONDITION` (58) / 2,000 h with `fullConditionValueCents = purchase_price_cents` and resale from `realisticResaleValueCents`. Delivery stamps `availableYearIndex`/`availableDay` (7-day queue).
- **Observable / recoverable:** `get_machine_status` publishes `catalogResaleAnchorCents`, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `headerId`, availability; `MACHINE_DELIVERED` notice names the lead time. Rejection codes: `USED_UNAVAILABLE`, `TIER_NOT_QUALIFIED`, `INSUFFICIENT_CASH`, `VALIDATION_ERROR`.
- **Settled / durable:** one ledger post; `assertStateInvariants` (dispatcher post-invoke, `dispatcher.ts#1620`) checks unique machine ids and finite resale (`invariants.ts#1356`, `#1560–1580`).
- **Repeatable / economical:** second purchase allocates a fresh `nextMachineId`, so no id reuse; economics not proven by any runtime run (see stage 12).

Findings touching this stage: GH-USED-NAV (Medium, economic).
