# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional** (catalog identity/prices/lead/pairing all source-verified; two acquisition-NAV defects are carried as economic findings BH-USED-NAV / BH-NEW-NAV-JUMP and do not block the mechanical loop).

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `buy_machine` (order 44, phase `M/A/E`, domain `machinery`, action `buy`); `lease_machine` (order 68); `sell_machine` (order 45); `get_machinery_status` (order 43, phase `*`) exporting the equipment catalog. Generated schemas: `buy_machine` admits `equipmentId`, `used`, `financed`, `options`, `optionIds`, `option_ids`, `recommendationId` (+ alias `recommendation_id`), `machineId` (echoed ignored). | source-verified |
| Registration / availability | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (sorted, `TOOL_BY_NAME` throws on duplicate names at load), `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` (phase + domain filter). No placeholder/shadow bale tool. `machineTierAllowedFor` gates T2/T3 only; baler is T1 (open). | source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` buy/lease/sell handlers. | source-verified |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents` (monthly × months). | source-verified |
| Scheduler / Night caller | Acquisition is tool-driven, not tick-driven. Lead delivery observed by `src/farmbench/engine/machinery-system.ts#applyDeliveryNotices` (Night, once-keyed `MACHINE_DELIVERED`); `machineDelivered`/`machineAvailableOrdinal` gate binding. | source-verified |
| Persisted state / invariants | `state.machinery.machines[]` record with `equipmentId`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `leadTimeDays`, `availableYearIndex/Day`. `assertStateInvariants` (dispatcher post-invoke + tick) enforces machine-id uniqueness and money bounds. | source-verified |
| Observation / alert | `get_machinery_status` publishes catalog prices, `leadTimeDays`, `delivered`, `queuePosition`, condition/hours/resale; `applyDeliveryNotices` emits `MACHINE_DELIVERED`. | source-verified |
| Ledger / NAV settlement | Buy posts balanced `equipment` debit / `cash` credit once (`cashAlreadyPosted: true`); lease posts `rent` debit / `cash` credit for month 1 plus 11 `lease_payment` scheduled items; NAV fold `scoring.ts#collectRawSums` sums `machine.resaleValueCents`. | source-verified |

## Gate assessment

- **Exposed** ✅ — exactly one `baler_hay_equipment` catalog row; both `bale_straw` and `bale_forage` are distinct entries in `EQUIPMENT_OPERATIONS` (not aliases); no duplicate tool registration.
- **Reachable** ✅ — T1 needs no certification; opening fleet has `utility_tractor_75` (75 hp) and `row_crop_tractor_150`; cash check INSUFFICIENT_CASH names `borrow_operating_line`; `LEAD_TIME_EXCEEDS_HORIZON` guards late orders.
- **Executed** ✅ — buy/lease debit once, stamp the machine, and activate only after `availableDay` (`machineDelivered`); used units mint condition 58 / 2,000 h and deliver immediately.
- **Effective** ✅ — catalog truth: new 3,500,000¢, used 1,837,500¢, lease 78,750¢/month, 7-day lead, 75 hp required, 1.5 m width, no onboard fuel (`fuel_capacity_l: null`).
- **Observable/recoverable** ✅ — catalog and order status published; `cancel_machine_order` reverses an undelivered order (balanced loan/purchase reversal, no cash minted).
- **Settled/durable** ✅ — one balanced posting per acquisition; idempotency via `equipmentOrderKey` marker; lease expiry persisted and repossessed at Night.
- **Repeatable/economical** ⚠️ — mechanic repeatable; economic viability **not established** (no fixed-seed run). See BH-USED-NAV / BH-NEW-NAV-JUMP.

## Evidence matrix

| Claim | Value | Source |
|---|---|---|
| ID / display / kind / tier / mount | `baler_hay_equipment` / "Baler + hay equipment" / `baler` / `T1` / `tractor` | `equipment.json:385–389` (committed-artifact) |
| Capabilities | `["bale_straw","bale_forage"]` distinct | `equipment.json:402`, `equipment.ts#EQUIPMENT_OPERATIONS` (source-verified) |
| Prices | 3,500,000 / 1,837,500 / 78,750¢ | `equipment.json:399–401` (committed-artifact) |
| Lead / power / width | 7 d, required 75 hp, 1.5 m | `equipment.json:391–392,408` (committed-artifact) |
| Used mint | condition 58, 2,000 h | `machinery.ts#USED_MACHINE_CONDITION`, buy handler (source-verified) |
| Parse validates once | unique IDs, no orphan implements (a ≥75 hp tractor exists), operation coverage | `equipment.ts#parseEquipmentCatalog`, `#assertNoOrphanImplements`, `#assertOperationCoverage` (source-verified) |

## Findings

- BH-USED-NAV, BH-NEW-NAV-JUMP — acquisition NAV discontinuities (see `findings-and-fixes.md`).
- **Resolved since prior audit:** COMMON-06 (`recommendationId` admitted on closed schema via `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` + `registry-types.ts` alias `recommendation_id → recommendationId`).

Back to the [pack index](README.md).
