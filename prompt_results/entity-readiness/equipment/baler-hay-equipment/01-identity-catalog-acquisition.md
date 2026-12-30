# 1. Identity, catalog and acquisition

## Scope

`baler_hay_equipment` identity (display name "Baler + hay equipment", kind `baler`, tier T1, mount `tractor`, `required_power_hp` 75, `working_width_m` 1.5, capabilities `bale_straw` + `bale_forage`), catalog loading/validation, and the three acquisition outlets (`buy_machine` new 3,500,000¢ / used 1,837,500¢, `lease_machine` 78,750¢/month) with a 7-day new lead, used mint condition 58 / 2000 h, cash/NAV posting and idempotency.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Catalog row matches id/name/kind/tier/mount/hp/width | `src/farmbench/catalog/data/equipment.json` (`baler_hay_equipment`, lines 385–410); `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (191), `#validateMachine` (227) | source-verified | Pass (kind `baler`, tier T1, mount `tractor`, `required_power_hp` 75, `working_width_m` 1.5, `power_hp` null, `fuel_capacity_l` null) |
| Prices: 3,500,000 new / 1,837,500 used / 78,750 lease | `equipment.json`; `#EQUIPMENT_OPERATIONS`; `#parseEquipmentCatalog` → `loadEquipmentCatalog` | source-verified | Pass (exact integers; 52.5% used ratio) |
| 7-day lead on new purchase | `equipment.json` `lead_time_days: 7`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (663) | source-verified | Pass (`leadTimeDays = 7`, used = 0, `availableOrdinal = today + 7`) |
| Both bale operations are distinct published ops | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (`bale_straw` line 22, `bale_forage` line 25) | source-verified | Pass — two distinct literals, no alias collapses them |
| Exactly one catalog entry, op coverage | `#parseEquipmentCatalog`, `#assertOperationCoverage` (283), `#assertNoOrphanImplements` (262) | source-verified | Pass (duplicate id throws; 75 hp tractors satisfy orphan check) |
| Used mint fixed at condition 58 / 2000 h, not caller input | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (643), `#USED_MACHINE_ENGINE_HOURS` (646); `buy_machine` (874) | source-verified | Pass (`condition: 58`, `engineHours: 2000`, `lastServiceEngineHours: 2000`) |
| Buy debits cash once and registers the asset | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (49); `buy_machine` posts `equipment` debit / `cash` credit with `cashAlreadyPosted: true` | source-verified | Pass |
| Replay idempotency | `equipmentOrderKey` + `withEquipmentOrderMarker` in `buy_machine` | source-verified | Pass (same-day identical order returns same `machineId`, `idempotentReplay: true`) |
| Lead-time horizon guard | `buy_machine` (`LEAD_TIME_EXCEEDS_HORIZON` when `today + lead > 365`) | source-verified | Pass — a baler ordered after day 358 is refused |
| Lease: 12 months, 1 now + 11 scheduled, 78,750¢ each | `lease_machine` (1802); `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` (159); `MACHINE_LEASE_MONTHS = 12` | source-verified | Pass |
| Used NAV basis equals its price | `realisticResaleValueCents` (569) + `appraisalResaleCents` | source-derived arithmetic | **Fail — 761,250¢ NAV vs 1,837,500¢ paid (F-BAL-02)** |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `buy_machine` (M/A/E, order 44, closed fallback schema from `fallbackArgKeysFor('buy_machine')` incl. `equipmentId`/`equipment_id`, `used`, `financed`, `options`, `recommendationId`); `lease_machine` (order 68); `get_machinery_status` (order 43, `*`, publishes catalog `equipmentCatalog` with leadTimeDays/prices/capabilities and per-machine `condition`/`engineHours`/`grounded`/`resaleValueCents`); `sell_machine` (order 45), `list_machine_auction`/`settle_machine_auction` (45.5/45.6). |
| Registration / availability | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`. `availableToolsForState` applies phase + agent admission only; no domain prerequisite for `buy_machine`. |
| Handler | `buy_machine` resolves the catalog row (rejects unknown with `UNKNOWN_EQUIPMENT`), applies `machineTierAllowedFor` (T1 exempt), checks cash (`INSUFFICIENT_CASH`), issues `nextMachineId`, posts `equipment`/`cash` once via `applyEffects`, calls `buyMachine(cashAlreadyPosted: true)`. `lease_machine` posts month 1 to `rent`/`cash` and schedules months 2–12. |
| Engine mutation | Adds a `MachineState` with `equipmentId: baler_hay_equipment`, `condition 100|58`, `engineHours 0|2000`, `fullConditionValueCents` 3,500,000 (used also), `resaleValueCents` (new: cost; used: 761,250), `leadTimeDays: 7`, `availableYearIndex/Day`; lease stamps `leased: true`, `resaleValueCents: 0`, `leaseExpiryYearIndex/Day`. |
| Scheduler / Night caller | `machineryLeaseNight` settles due `lease_payment` items once-keyed; `applyDeliveryNotices` on Night emits `MACHINE_DELIVERED` when `machineAvailableOrdinal` matches today; `repossessExpiredLeases` removes leased kit at expiry. `machineDelivered` gates binding until the 7-day lead elapses. |
| Persisted state & invariants | `state.machinery.machines[]`, `state.scheduled[]`, `state.ledger`, `state.finance.cashCents`. `assertStateInvariants` validates unique machine ids, machine seams and non-negative money. |
| Observation / alert | `get_machinery_status` publishes delivery state (`delivered`, `availableDay`), condition, hours, `hoursUntilService`, `calibration`, resale; `get_observation` publishes service/grounded/fuel alerts. |
| Ledger / NAV settlement | `applyEffects` posts one equipment debit; `scoreFarmRun` sums `machine.resaleValueCents` into the machinery NAV bucket. |
| Exact source symbol(s) | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#EQUIPMENT_OPERATIONS`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#sellMachine`; `src/farmbench/tools/registry/machinery.ts` (`buy_machine`, `lease_machine`, `get_machinery_status`); `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, `#realisticResaleValueCents`, `#USED_MACHINE_CONDITION`. |

## Detail

- **Identity** — the catalog row is valid and the two bale ops are distinct published operations. The 1.5 m width and the 75 hp requirement are catalog-authoritative.
- **Lead** — a new baler is ordered with a 7-day lead; a used baler is yard-immediate. `delivered` is `true` only once `dayOrdinal >= availableOrdinal`.
- **Used NAV** — the arithmetic gives 761,250¢ of NAV for a 1,837,500¢ used purchase (F-BAL-02).
- **Idempotency** — a replay returns the same machine without a second debit.

## Finding

- **F-BAL-02 (Medium)** — used purchase NAV basis 761,250¢ vs 1,837,500¢ price.

## Stage status

**Partially functional** (source-verified): catalog + acquisition loop is real and round-trips cash/ledger/NAV once; the used-baler NAV basis is materially wrong. No runtime probe.
