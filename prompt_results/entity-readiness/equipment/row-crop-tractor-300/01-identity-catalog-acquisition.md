# Stage 1: Identity, catalog and acquisition

**Stage verdict: Partially functional** — evidence class **source-verified** (catalog row is **committed-artifact**; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine`, `lease_machine`, `get_machinery_status` registered once, provider-visible (`tools/registry/machinery.ts`); schema admits `used`, `options`, `recommendationId` via `input-schema-fallbacks.ts#fallbackArgKeysFor`. |
| Reachable | PARTIAL | Tier gate `machineTierAllowedFor` requires an employed worker with `equipment_training` cert (or `operatorQualifiedTiers`, which has no writer); on a no-labour opening the agent must hire+certify first. Reachable, but material friction. |
| Executed | PASS | Buy/lease handlers resolve the catalog row and route to `buyMachine` with `cashAlreadyPosted: true`. |
| Effective | PARTIAL | Cash/inventory/machines post once; used-unit NAV ≈59% below price (RT3-USED-NAV). |
| Observable and recoverable | PASS | `get_machinery_status` lists owned machines only; catalog row shows prices/lead; `LEAD_TIME_EXCEEDS_HORIZON`, `TIER_NOT_QUALIFIED`, `INSUFFICIENT_CASH` name enabling tools. |
| Settled and durable | PASS | One ledger posting (equipment debit / cash credit), `recordPurchaseBasis`, dispatcher invariant check. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; idempotent replay via `equipment_order` marker is source-wired. |

## Trace

- **Public tools / exact schema.** `buy_machine` (`machinery.ts#machineryToolEntries` line 831, phase `M/A/E`, domain `machinery`, action `buy`) reads `equipmentId`, `used`, `options`, `machineId` (ignored), `financing`, `recommendationId`. `lease_machine` (line 1681) reads `equipmentId`, `options`. `get_machinery_status` (line 638, phase `*`) is a read.
- **Registration / availability.** All three are in `TOOL_REGISTRY`; uniqueness asserted at `tools/registry.ts:911–913`; `providerVisibleTools` filters `placeholder`/`agentSafe`. Machinery tools have no `prerequisite` domain gate in `availableToolsForState`.
- **Handler.** `buy_machine` resolves `context.catalog.equipment.machines` by `equipmentId`; applies `machineTierAllowedFor`; `costCents = used ? used_price_cents : purchase_price_cents` (catalog 16,000,000¢ / 8,400,000¢; no caller price); `leadTimeDays = used ? 0 : equipmentLeadTimeDays(equipment)` → 21 for new/lease; refuses `LEAD_TIME_EXCEEDS_HORIZON` when arrival ordinal > day 365. Used mint: `condition = USED_MACHINE_CONDITION` 58, `engineHours = 2000`, `fullConditionValueCents = purchase_price_cents`, `resaleValueCents = realisticResaleValueCents(...)` (lines 1162–1196). `lease_machine` uses catalog `lease_cents_per_month` 360,000¢ and the same 21-day lead.
- **Engine mutation.** `buyMachine`/`sellMachine`/`leaseMachineCostCents` in `engine/equipment-acquisition.ts`; `recordPurchaseBasis` for tax.
- **Scheduler/Night caller.** `machinery-system.ts#applyDeliveryNotices` emits `MACHINE_DELIVERED` at arrival ordinal; `machineDelivered` gates binding (predicate-based).
- **Persisted state / invariants.** Machine record added to `state.machinery.machines`; unique machine ids and work-order machine references checked in `state/invariants.ts` (lines 1363, 934–940); `assertStateInvariants` invoked post-invoke at `runner/dispatcher.ts:1620`.
- **Observation/alert.** `get_machinery_status.machines` maps only `state.machinery.machines`; `equipmentCatalog` publishes catalog rows incl. this ID's prices/lead; `MACHINE_DELIVERED` enabling tool `get_machinery_status`.
- **Ledger/NAV.** One `post` of `equipment` debit / `cash` credit for `costCents`; `buyMachine(..., {cashAlreadyPosted: true})` avoids a second cash debit; `scoring.ts#computeDetailedNav` sums `machine.resaleValueCents`.
- **Exact symbols.** `catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#EQUIPMENT_OPERATIONS`; `catalog/data/equipment.json#row_crop_tractor_300` and `starting_fleet`; `equipment-acquisition.ts#machineTierAllowedFor`, `#buyMachine`; `tools/registry/machinery.ts#machineryToolEntries`; `machinery.ts#equipmentLeadTimeDays`, `#USED_MACHINE_CONDITION`, `#realisticResaleValueCents`; `input-schema-fallbacks.ts#fallbackArgKeysFor`.

## Entity-specific checks

- Catalog row: `id=row_crop_tractor_300`, `name=Row-crop tractor (300 hp)`, `kind=tractor`, `tier=T3`, `power_hp=300`, `working_speed_kph=30`, `fuel_l_per_hour=26`, `fuel_capacity_l=500`, `capabilities=["transport_machine"]`, `lead_time_days=21`, prices 16M/8.4M/360k — **committed-artifact**, source-verified.
- `parseEquipmentCatalog` rejects duplicate ids, validates via `MachineSchema` and `validateMachine`, and checks `starting_fleet` references; `row_crop_tractor_300` is absent from `starting_fleet` (10 machines, none this ID) — source-verified. `EQUIPMENT_OPERATIONS` includes `transport_machine`; `assertOperationCoverage` admits it.
- Used unit minted at condition 58 / 2000 engine hours — source-verified.
- 21-day lead delays `availableYearIndex/Day` by 21 from order day and cannot be bypassed (used units are the only immediate path, at 8.4M). Ordering after day 344 is refused with `LEAD_TIME_EXCEEDS_HORIZON` — source-verified.
- Tier gate: T3 requires `operatorQualifiedTiers` (no writer in `src/`) or an employed worker with `equipment_training`; `manage_workforce action=certify` (via `CERT_EXAM_IDS`) is the live enabling path — source-verified.

## Resolved since prior audit

COMMON-06 (`recommendationId` schema) and the starting-fleet/certification/lead claims are resolved; see `findings-and-fixes.md#Resolved-since-prior-audit`.

## Findings

- `RT3-USED-NAV` **Medium** — used purchase mints NAV far below its price (Open).

Back to the [pack index](README.md).
