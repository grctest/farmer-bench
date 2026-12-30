# 1. Identity, catalog and acquisition

## Scope

Catalog ID `sprayer_self_propelled`, display name `Self-propelled sprayer`, sprayer of tier T3: load via `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS` including both `spray` and `transport_machine`, `validateMachine` admission, `get_machinery_status` condition/hours, and the acquisition path at 14,000,000¢ new / 7,350,000¢ used / 315,000¢ lease with a 35-day lead.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` lines ~169–193: `id: sprayer_self_propelled`, `name: Self-propelled sprayer`, `kind: sprayer`, `tier: T3`, `mount: self_propelled`, `purchase_price_cents: 14000000`, `used_price_cents: 7350000`, `lease_cents_per_month: 315000`, `capabilities: ["spray","transport_machine"]`, `lead_time_days: 35`, `fuel_l_per_hour: 12`, `fuel_capacity_l: 400`, `working_speed_kph: null`, `acres_per_hour: 14` |
| Parser | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (schema + unique-id + `validateMachine` + operation coverage) |
| Operations list | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` contains `spray` and `transport_machine` |
| Validator | `src/farmbench/catalog/equipment.ts#validateMachine` — no rule rejects `kind: sprayer` / `mount: self_propelled` / `picked T3`; `working_speed_kph` is null so the positive-speed rule is skipped |
| Operation coverage gate | `assertOperationCoverage` sees `spray` and `transport_machine` from the direct (non-tractor) set |
| Acquisition tool | `buy_machine` (order 44, phase `M/A/E`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`) |
| Acquisition schema | `inputSchema` admits `equipmentId`, `used`, `options`/`optionIds`, `recommendationId`; `fallbackArgKeysFor` admits `recommendationId` and snake_case aliases (`src/farmbench/tools/input-schema-fallbacks.ts`) |
| Handler | `buy_machine` → `equipmentLeadTimeDays` → `dayOrdinal` + lead → `applyEffects` (equipment debit / cash credit) → `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts`) → `recordPurchaseBasis` |
| Lead time | New: `equipment.lead_time_days` = 35; `availableYearIndex/availableDay` stamped; `machineDelivered` gates capacity (`scheduler/capacity.ts`), activation (`machine-capability.ts`), spray creation (`createSprayWorkOrder`) and auto-binding; late arrival past day 365 is refused with `LEAD_TIME_EXCEEDS_HORIZON`. Used: `used_price_cents` exists and `used` sets `leadTimeDays = 0` (documented immediate used delivery, not a bypass of the new lead) |
| Used minting | `condition: USED_MACHINE_CONDITION` (58), `engineHours: USED_MACHINE_ENGINE_HOURS` (2000), `lastServiceEngineHours: 2000`, `fullConditionValueCents: equipment.purchase_price_cents` (14,000,000), `resaleValueCents` via `realisticResaleValueCents` |
| Tier gate | `machineTierAllowedFor` requires a persisted `equipment_training` certification (or `operatorQualifiedTiers`) before any T2/T3 purchase; otherwise `TIER_NOT_QUALIFIED` with `manage_workforce certify` |
| Lease | `lease_machine` (order 68) → `leaseMachineCostCents(monthly, months)`; 315,000 × 36 = 11,340,000 total lease; `leased: true`, `resaleValueCents: 0` (`realisticResaleValueCents`) |
| Cash/inventory/NAV post-once | Single `applyEffects` post; `buyMachine` with `cashAlreadyPosted: true`; idempotent replay guard `equipment_order:<key>:`; `success` back to same tick is `idempotentReplay: true` |
| Observation | `get_machinery_status` (phase `*`) publishes `condition`, `engineHours`, `hoursUntilService`, `delivered`, `availableDay`, `leadTimeDays`-driven delivery state, `calibration` rows, `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `estimatedAgeYears` |
| Invariants | `assertStateInvariants` checks unique machine ids (`invariants.ts` inv-`machine`), non-negative `resaleValueCents` and `purchaseCostCents` |

## Gate verdicts

- **Exposed**: yes — one registry entry each for `buy_machine`, `get_machinery_status`, `lease_machine`; no duplicate `sprayer_self_propelled`.
- **Reachable**: yes in principle — priced purchase advances cash, a T3 operator qualification is an additional gate (`equipment_training` cert or `operatorQualifiedTiers`). New lead 35 days; used immediate.
- **Executed**: yes — dispatcher → `buy_machine` handler → `applyEffects` post → `buyMachine`/`recordPurchaseBasis`.
- **Effective**: yes — machine pushed into `machinery.machines` with delivery stamps; cash debited exactly once.
- **Observable/recoverable**: yes — `get_machinery_status` exposes condition/hours/delivery/NAV basis; `LEAD_TIME_EXCEEDS_HORIZON` names `buy_machine`.
- **Settled/durable**: yes — persisted in `FarmState.machinery.machines` + ledger; survives ticks.
- **Repeatable/economical**: static only — the used-NAV basis gap is SP-01.

## Stage verdict

**Fully functional (static)**. No runtime probe executed.

## Findings

- **SP-01 (Medium)** — used unit's `fullConditionValueCents` is the new price, so its `resaleValueCents` (≈3,045,000¢) is far below the 7,350,000¢ paid. See [findings-and-fixes.md](findings-and-fixes.md).

