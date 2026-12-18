# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** The machine loads once with the published identity/tier/capabilities and the three prices and 35-day lead are enforced at the handler, but a used purchase mints a NAV ~59% below the 7,350,000¢ price (SP-01).

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Single catalog row | `src/farmbench/catalog/data/equipment.json` (`sprayer_self_propelled`: name `Self-propelled sprayer`, `kind:sprayer`, `tier:T3`, `capabilities:["spray","transport_machine"]`, prices 14,000,000 / 7,350,000 / 315,000, `lead_time_days:35`, `fuel_l_per_hour:12`, `fuel_capacity_l:400`, width 36.6 m, 14 ac/h) | Confirmed — `source-verified` |
| Parse + uniqueness | `catalog/equipment.ts#parseEquipmentCatalog` (#191) throws on duplicate machine id; `EquipmentCatalogSchema` validates the row | Confirmed — `source-verified` |
| Operations list | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` (#8) contains both `spray` and `transport_machine` | Confirmed — `source-verified` |
| Validate machine | `catalog/equipment.ts#validateMachine` (#227) imposes no header/tractor-only constraint on a `self_propelled` sprayer | Confirmed — `source-verified` |
| Status read | `tools/registry/machinery.ts#machineryToolEntries` → `get_machinery_status` (order 43, phase `*`) publishes `condition`, `engineHours`, `hoursUntilService`, `grounded`, `delivered`, `fuelTankL`, `fuelCapacityL` (#638–739) | Confirmed — `source-verified` |
| Tier gate | `engine/equipment-acquisition.ts#machineTierAllowedFor` (#33) allows T3 only with persisted `operatorQualifiedTiers` or an employed hand holding `equipment_training`; `registry/machinery.ts:853` returns `TIER_NOT_QUALIFIED` naming `manage_workforce certify equipment_training` | Reachable with gates — `source-verified`. The credential is earnable (`engine/workforce.ts#CERT_EXAM_IDS` #1180 includes `equipment_training`; `attemptCertification` #1032 requires an employed worker) — no owner-side writer exists for `operatorQualifiedTiers` (only the type at `state/types.ts:383` and the reader). |
| Prices, used mint, lead | `registry/machinery.ts#buy_machine` (#831): `costCents` = used/new catalog price (#890-892); `leadTimeDays = used ? 0 : equipmentLeadTimeDays(...)` (#893); `condition: used ? USED_MACHINE_CONDITION(58) : 100`, `engineHours: used ? 2000 : 0` (#1169-1171) | Confirmed — `source-verified` |
| Lead cannot be bypassed | `engine/machinery.ts#machineAvailableOrdinal`/`machineDelivered` (#699–718) gate binding; `machine-capability.ts#machineCapabilityVerdict:234` refuses undelivered kit; `buy_machine` refuses an order arriving past day 365 with `LEAD_TIME_EXCEEDS_HORIZON` (#970–985) | Confirmed — `source-verified` |
| Cash/inventory/NAV post once | `registry/machinery.ts:1250-1270` posts one balanced `equipment`/`cash` ledger entry via `applyEffects`, then `buyMachine(..., {cashAlreadyPosted:true})` adds the machine; `withEquipmentOrderMarker` + `equipmentOrderKey` make replay idempotent (#916–957) | Confirmed — `source-verified`. NAV discontinuity at mint: SP-01. |

## Complete trace

- **Public tool / schema.** `buy_machine` at order 44, phase M/A/E, generated/fallback schema admits `equipmentId`, `used`, `options`/`optionIds`/`option_ids`, `recommendationId` (`tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` #1365), with `recommendation_id → recommendationId` alias (`registry-types.ts:313`); `get_machinery_status` at order 43 is phase `*`.
- **Registration / availability.** Single name index `tools/registry.ts#TOOL_BY_NAME` throws on duplicates (#908–912); no sprayer-specific `prerequisite`, so both tools are provider-visible in their phases; tier gate is the additional acquisition predicate above.
- **Handler → engine mutation.** `buy_machine` → validation gates (catalog, tier, options, late-window, duplicate, cash) → `applyEffects` ledger post → `equipment-acquisition.ts#buyMachine` → `recordPurchaseBasis`.
- **Scheduler / Night caller.** None for acquisition; the 35-day availability stamp is consumed by `machineDelivered` at work-order activation and dispatch; `machinery-system.ts#applyDeliveryNotices` emits the once-keyed `MACHINE_DELIVERED` notice.
- **Persisted state / invariants.** `state.machinery.machines[]` gains one record with `fullConditionValueCents`, `resaleValueCents`, `purchaseCostCents`, `availableDay`/`availableYearIndex`; `state/invariants.ts` checks unique machine ids (#1363), resale/purchase non-negative (#1568) and work-order machine references (#934).
- **Observation / alert.** `get_machinery_status` publishes delivery/lead/queue state; `TIER_NOT_QUALIFIED` names the enabling certification and tool.
- **Ledger / NAV settlement.** One `equipment`/`cash` posting; NAV bucket `scoring.ts#computeNav` folds each machine's `resaleValueCents` (#780–781).
- **Exact source symbols.** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`; `engine/equipment-acquisition.ts#machineTierAllowedFor`, `#buyMachine`; `tools/registry/machinery.ts#buy_machine`, `#get_machinery_status`; `engine/machinery.ts#machineDelivered`, `#realisticResaleValueCents`.

## Findings and resolution notes

- **SP-01 (Medium, open)** — used purchase at 7,350,000¢ mints `resaleValueCents` ≈ **3,045,000¢**: `fullConditionValueCents` is stamped at the *new* 14,000,000¢ (`registry/machinery.ts:1163`), then `realisticResaleValueCents` applies condition 0.58, hours wear `min(0.6,2000/5000)=0.4`, age `floor(2000/1000)=2 → 0.1`, and 0.25 haircut: `14,000,000×0.58×(1−0.4−0.1)×0.75 = 3,045,000` (`engine/transaction-friction.ts#appraisalResaleCents`, `engine/machinery.ts#machineAgeYears`). `source-verified` arithmetic.
- **Resolved since prior audit:** `COMMON-06` (recommendationId absent from buy schema) — resolved; `fallbackArgKeysFor` admits `recommendationId` and `registry-types.ts#TOOL_ARG_ALIASES` normalizes `recommendation_id` (`source-verified`). The tier gate is not a dead seam: `equipment_training` is earnable by an employed worker (`source-verified`), though it requires hiring first (agent friction, not a blocker).
