# 02 — Acquisition: cash, lease, lead time and used condition

## Verdict for this stage

**Fully functional** on the source path (not runtime-probed).

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Cash purchase handler | `buy_machine` tool (`src/farmbench/tools/registry/machinery.ts`, `order: 44`) | finds catalog row, checks tier, used, options, cash | source-verified |
| Cash debit once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | appends asset and subtracts `costCents` from cash unless `cashAlreadyPosted` | source-verified |
| Seven-day lead | `equipment.json` `lead_time_days:7`; `equipmentLeadTimeDays` in tool | new units stamp `availableOrdinal = day + 7`; used units lead 0 | source-verified |
| Lead past horizon | `buy_machine` handler | returns `LEAD_TIME_EXCEEDS_HORIZON` when arrival ordinal > day 365 | source-verified |
| Lease handler | `lease_machine` tool (`order: 68`) | checks `lease_cents_per_month`, charges month 1, schedules months 2–12 | source-verified |
| Lease helper | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | `monthlyLeaseCents * months`; month-1 debit and scheduled months use it | source-verified |
| Lease lead time | `lease_machine` handler | `leaseLeadDays = equipmentLeadTimeDays(equipment)`; `LEAD_TIME_EXCEEDS_HORIZON` refused | source-verified |
| Lease liability/status | `machine.leased`, `leaseExpiryYearIndex/Day`; repossessed at Night | leased kit is barred from auction and cannot be sold | source-verified |
| Used condition | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (`machinery.ts`) | used purchase stamps condition 58 and 2000 h | source-verified |
| Used lowers rate | `machineWorkRateFactor(58)` = 0.86 (see stage 07) | lower than new (100 → 1.0) | source-verified |
| Used raises hazard | `breakdownHazard(machine, h)` at condition 58 = 0.01 + 0.15·0.42·min(1,h/10) | higher than new | source-verified |
| Balance | `postLedgerEntry` (`ledger.ts:150`) + `assertStateInvariants` (`invariants.ts:256`) | purchase uses `applyEffects` cash/equipment entries; invariants run post-invoke in `runner/dispatcher.ts` | source-verified |
| Duplicate protection | `duplicateEquipmentAcquisition` / `DUPLICATE_MACHINE` | one `flower_cutter` asset; repeat acquisition refused with `sell_machine` remedy | source-verified |
| Caller-forged id | `nextMachineId`, caller `machineId` disclosed as `ignoredArgs` | caller cannot mint an asset id | source-verified |
| Owner time | `EQUIPMENT_ACQUISITION_OWNER_HOURS.buy/lease = 0.25` | charged against 16 h/day ceiling; `NO_OPERATOR` past it | source-verified |
| Lead-time notice | `machinery-system.ts#applyDeliveryNotices` | emits `MACHINE_DELIVERED` with `leadTimeDays` once | source-verified |

## Trace

1. Agent calls `buy_machine { equipmentId: "flower_cutter" }`.
2. Handler looks up `equipment.json` row, confirms `tier: "T1"` is allowed by
   `machineTierAllowedFor`, reads price `850000`, lead `7`.
3. Lead check computes `arrivalOrdinal = day + 7`; if it exceeds 365, returns
   `LEAD_TIME_EXCEEDS_HORIZON` with `enablingTool: "buy_machine"`.
4. `buyMachine` appends the `MachineState` (`equipmentId:"flower_cutter"`,
   `condition:100`, `engineHours:0`, `availableYearIndex/Day`) and `recordPurchaseBasis`
   records the cost basis; the cash leg is posted once by `applyEffects`.
5. Used path: `used:true` reads `used_price_cents = 450000`, skips lead (`leadTimeDays 0`),
   stamps `condition:58`, `engineHours:2000`, and recomputes a realistic resale value.
6. Lease path: `lease_machine` posts month 1 (`rent` debit / `cash` credit) through
   `applyEffects`, schedules months 2–12 at 30-day intervals, stamps `leased:true`
   and expiry; lead time still applies (`leaseLeadDays = 7`).
7. Dispatch excerpt: `availableOperatorIds` puts `W-owner` first. Acquisition itself
   is not owner-gated on the upgrade side; `machineTierAllowedFor` only blocks
   T2/T3.

## Notes

- The lease path charges the same monthly figure for month 1 and the 11 scheduled
  months via `leaseMachineCostCents`, so a rate change cannot desynchronise them.
- No runtime probe was run; the lead-time rejection and balance invariants are
  source-derived claims.
