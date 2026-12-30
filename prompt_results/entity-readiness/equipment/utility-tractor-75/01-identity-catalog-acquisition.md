# 1. Identity, catalog and acquisition

## Scope

`utility_tractor_75` identity (display name `Utility tractor (75 hp)`, tractor, tier T1, 75 hp, `transport_machine`), catalog loading, `validateMachine`, status exposure, and the three acquisition outlets (`buy_machine` new/used at 2,800,000¢ / 1,470,000¢, `lease_machine` at 63,000¢/month) with 0-day lead, used mint condition 58 / 2000 h, monthly lease recurrence and cash/NAV posting.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Catalog row matches ID/name/tier/hp | `src/farmbench/catalog/data/equipment.json` entry; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | source-verified | Pass |
| `transport_machine` is a published operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` (line 8; `transport_machine` at line 27) | source-verified | Pass |
| Catalog validates the row (tier/kind/power/speed) | `src/farmbench/catalog/equipment.ts#validateMachine` (line 227) | source-verified | Pass (kind tractor, mount self_propelled, power_hp 75, working_speed_kph 30) |
| Unique machine ids; starting fleet references resolve | `parseEquipmentCatalog` | source-verified | Pass |
| Status read exposes condition and hours | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status`, order 43, phase `*`) | source-verified | Pass (`condition`, `engineHours`, `hoursUntilService`, `odometerKm`, `grounded`, `resaleValueCents`) |
| New price 2,800,000¢; used 1,470,000¢; lease 63,000¢/mo; lead 0 d | `equipment.json`; `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (line 663) | source-verified | Pass |
| Used mint fixed at condition 58 / 2000 engine hours, not caller input | `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (643), `#USED_MACHINE_ENGINE_HOURS` (646); `machineryToolEntries` buy_machine (line 874) | source-verified | Pass |
| Lease monthly cost recurs | `lease_machine` schedules 11 `lease_payment` items; `src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight` | source-verified | Pass |
| Cash / asset / NAV post once | `buyMachine` (line 49), `sellMachine` (line 132), `recordPurchaseBasis`, `applyEffects` post in handler; `src/farmbench/engine/scoring.ts#scoreFarmRun` machinery bucket | source-verified | Pass (new: 2,800,000¢ NAV; lease: 0 NAV) |
| Used NAV basis equals its price | `realisticResaleValueCents` (569) + `appraisalResaleCents` | source-derived arithmetic | **Fail — 609,000¢ NAV vs 1,470,000¢ paid (F-UT75-01)** |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `get_machinery_status` (read, `*`); `buy_machine` (M/A/E; generated closed schema from `fallbackArgKeysFor('buy_machine')` — accepts `equipmentId`/`equipment_id`, `used`, `financed`, `options`/`optionIds`, `recommendationId`, plus shared keys); `lease_machine` (M/A/E, same generated schema minus `used`/`financed`); `sell_machine` (M/A/E). |
| Registration / availability | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`: status order 43, buy 44, sell 45, schedule_maintenance 47, lease 68. `availableToolsForState` applies phase + agent-admission only (no domain prerequisite). |
| Handler | `buy_machine` resolves the catalog row, rejects unknown `equipmentId` (`UNKNOWN_EQUIPMENT`), rejects T2/T3 without `equipment_training` (`TIER_NOT_QUALIFIED`), refuses duplicate equipment (`DUPLICATE_EQUIPMENT`), checks cash (`INSUFFICIENT_CASH`), issues `nextMachineId`, posts `equipment`/`cash`, calls `buyMachine(cashAlreadyPosted:true)`. `lease_machine` posts month 1 to `rent`/`cash`, schedules months 2–12. |
| Engine mutation | Adds a `MachineState` with `equipmentId`, `condition 100|58`, `engineHours 0|2000`, `fuelCapacityL 70`, `fuelTankL 70`, `winterDiesel false`, `resaleValueCents`, `fullConditionValueCents`, `leadTimeDays` (omitted when 0). `lease_machine` sets `leased: true`, `purchaseCostCents: 0`, `resaleValueCents: 0`, `leaseExpiryYearIndex/Day`. |
| Scheduler / Night caller | `machineryLeaseNight` settles due `lease_payment` items once-keyed (`settlement:machinery-lease:<id>:<year>`); `attach` not needed here. `repossessExpiredLeases` (machinery-system Night) removes leased kit at expiry. |
| Persisted state & invariants | `state.machinery.machines[]`, `state.scheduled[]`, `state.ledger`, `state.finance.cashCents`. `assertStateInvariants` checks unique machine ids, condition 0..100, non-negative money, `lastServiceEngineHours <= engineHours`, machine seam bounds (`invariants-foundation.ts#assertMachineSeams`, `invariants-extra.ts#assertConditions`), and post-invoke state from the dispatcher. |
| Observation / alert | `get_machinery_status` publishes the full fleet with condition/hours/cold/fuel/calibration/resale; `get_observation` publishes fuel reserve rows and `MACHINE_COLD_EXPOSURE`/`FUEL_RESERVE_LOW`/`SERVICE_DUE` notices (alerts map to enabling tools). |
| Ledger / NAV settlement | `applyEffects` post `equipment` debit / `cash` credit (buy) and `rent` debit / `cash` credit (lease month 1 + monthly); `scoreFarmRun` adds `machine.resaleValueCents` to the machinery bucket (level 0); `forcedLiquidation` applies the 0.75 haircut to machinery. |
| Exact source symbol(s) | `catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#EQUIPMENT_OPERATIONS`; `engine/equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `#sellMachine`; `tools/registry/machinery.ts` (`buy_machine`, `lease_machine`, `get_machinery_status`); `engine/machinery.ts#equipmentLeadTimeDays`, `#realisticResaleValueCents`; `engine/finance/obligations-night.ts#machineryLeaseNight`. |

## Detail

- **Used mint** — `buy_machine` sets `condition: used ? USED_MACHINE_CONDITION : 100` and `engineHours: used ? USED_MACHINE_ENGINE_HOURS : 0`; `lastServiceEngineHours` equals that, so a used unit is due no service until 100 h more. There is no caller path to `condition`/`engineHours`.
- **Lead time** — the catalogue row has `lead_time_days: 0`; `equipmentLeadTimeDays` returns 0 and `delivered: true` on the same tick; the horizon guard (`LEAD_TIME_EXCEEDS_HORIZON`) is not triggered.
- **Lease recurrence** — month 1 is posted inside `lease_machine`; months 2–12 are persisted in `state.scheduled` and settled by `machineryLeaseNight` (keyed by `settlement:machinery-lease:<itemId>:<year>`). Lease term is 12 months (`MACHINE_LEASE_MONTHS`) and the machine is repossessed automatically at expiry.
- **NAV** — new purchase carries 2,800,000¢; lease carries 0 (leased assets have no NAV); used purchase carries 609,000¢ (see F-UT75-01). Cash moves once per acquisition (no `buyMachine` double-debit because of `cashAlreadyPosted`). No inventory lot is minted by an acquisition.
- **Idempotency** — `equipmentOrderKey` + `withEquipmentOrderMarker` return the same `machineId` on a replay; a second same-day identical order is a no-op.

## Finding

- **F-UT75-01 (Medium)** — used purchase NAV basis 609,000¢ vs 1,470,000¢ price (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage status

**Partially functional** (source-verified): the catalog/acquisition loop is real and round-trips cash/ledger/NAV once; the used-tractor NAV basis is materially wrong. No runtime probe.
