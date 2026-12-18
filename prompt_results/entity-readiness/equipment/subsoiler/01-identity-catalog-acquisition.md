# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** — all acquisition gates pass, but the used-unit NAV signal is materially misleading (SUB-USED-NAV). Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | exactly one `buy_machine` entry (`machineryToolEntries`, order 44); no shadow registration |
| Reachable | PASS | domain `machinery` active with opening fleet; phase `M/A/E`; T1 needs no certification |
| Executed | PASS | `buy_machine` → `equipmentDealerQuote` → `applyEffects` → `buyMachine` → order marker |
| Effective | PARTIAL | cash/inventory/activation correct; used resale NAV minted far below price paid |
| Observable and recoverable | PASS | `get_machinery_status` exposes catalog prices, lead, delivered, NAV; `cancel_machine_order` reverses undelivered orders |
| Settled and durable | PASS | balanced equipment/cash ledger posting; `recordPurchaseBasis`, once-keyed order marker |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed; see SUB-USED-NAV for the economic signal |

## Trace

`parseEquipmentCatalog` (`catalog/equipment.ts`) loads exactly one `subsoiler`: T1, `tillage`, `mount: tractor`, `required_power_hp: 150`, `working_width_m: 3`, `working_speed_kph: 5`, `capabilities: ['till']`, `purchase_price_cents: 900000`, `used_price_cents: 472500`, `lease_cents_per_month: 20250`, `lead_time_days: 7`, `fuel_capacity_l: null` (`catalog/data/equipment.json`). `EQUIPMENT_OPERATIONS` includes `till`; `assertOperationCoverage` and `assertNoOrphanImplements` pass (a ≥150 hp tractor exists). `machineTierAllowedFor` admits T1 unconditionally.

`buy_machine` (`tools/registry/machinery.ts:831`) resolves the catalog row, charges 900,000c new / 472,500c used / 20,250c-per-month lease via `leaseMachineCostCents`, mints used units at `USED_MACHINE_CONDITION = 58` with 2,000 engine hours, stamps a 7-day `availableYearIndex`/`availableDay` for new units (used = immediate), and verifies `machineDelivered` before binding. `buyMachine`/`sellMachine` (`engine/equipment-acquisition.ts`) debit/credit cash once; the cash leg is posted through `applyEffects` so the helper runs with `cashAlreadyPosted: true`. `equipmentOrderKey` + `withEquipmentOrderMarker` make same-day identical intents idempotent; `nextMachineId` ignores caller-forged ids (`ignoredArgs`). Late orders fail with `LEAD_TIME_EXCEEDS_HORIZON`; `TIER_NOT_QUALIFIED`, `USED_UNAVAILABLE`, `INSUFFICIENT_CASH` are specific and non-destructive. A lease is a `leased` machine whose `realisticResaleValueCents` is 0 and which `repossessExpiredLeases` (`machinery-system.ts:1618`) removes at expiry, so it never becomes a free permanent asset.

## Entity-specific checks

- Used purchase NAV: `fullConditionValueCents = 900,000` (new price), condition 58, 2,000 h, haircut 0.25 → `resaleValueCents ≈ 195,750c` on a 472,500c purchase. See [SUB-USED-NAV](../findings-and-fixes.md).
- `recommendationId` is admitted by `DEALER_HANDLER_ARG_KEYS.buy_machine` (`input-schema-fallbacks.ts`) with `recommendation_id` normalized (`registry-types.ts`) — COMMON-06 resolved.
- Scope guard: the subsoiler is **absent** from the opening fleet, so acquisition is a real prerequisite, not a pre-granted asset.

## Resolved since prior audit

COMMON-06 (`recommendationId` in `buy_machine` schema) — **Resolved**; re-derived from current source. The prior SUB-USED-NAV finding remains open (re-framed above).

## Findings

- [SUB-USED-NAV](../findings-and-fixes.md) — Medium, open.

Back to the [pack index](../README.md).
