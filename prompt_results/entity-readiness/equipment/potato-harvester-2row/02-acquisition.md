# 2. Acquisition: cash, lease, 35-day lead, custom hire and used condition

## Scope

`buyMachine`, `leaseMachineCostCents`, the 35-day catalog lead, the used-condition 58 / 2000 h path, the custom-hire alternative, and the cash/asset/liability postings and invariants.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Cash buy debits 6,800,000¢ once | `buy_machine` (`src/farmbench/tools/registry/machinery.ts` 874) → `applyEffects` post (equipment debit / cash credit) → `buyMachine` with `cashAlreadyPosted: true` (`src/farmbench/engine/equipment-acquisition.ts#buyMachine` 49) | source-verified | Pass — one balanced posting; replay marker (`equipment_order:<key>:<machineId>` in `programsState.applications`) returns `idempotentReplay: true` |
| 35-day lead applied and persisted | `equipmentLeadTimeDays` (`machinery.ts` 663) → machine stamp `leadTimeDays`, `availableYearIndex/Day` (registry 1264–1272) | source-verified | Pass; `delivered = false` until `availableOrdinal` |
| New order past year horizon refused | `LEAD_TIME_EXCEEDS_HORIZON` (registry 1010–1025) | source-verified | Pass, no cash moves |
| 35-day lead past lifting window refused | `liftingWindowRefusal` (`registry/machinery.ts` 194) + `EQUIPMENT_LIFTING_CROP` (138) | source-verified | **Fail for this machine** — `EQUIPMENT_LIFTING_CROP` only lists `beet_defoliator_lifter` (HARV-03) |
| Planting-window guard | `latePlantingWindowVerdict` (513) reads `finalPlantingDayForCrop('potato') = 140` | source-verified | Applies coincidentally: a new 35-day-lead purchase is refused after run-day ~105 with `LEAD_TIME_AFTER_PLANTING_WINDOW`; blocks valid May–July orders (HARV-03) |
| Duplicate equipment refused | `duplicateEquipmentAcquisition` (registry 598) | source-verified | Pass — `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine` |
| Unique asset id / no caller id | `nextMachineId`; caller `machineId` echoed in `ignoredArgs` | source-verified | Pass |
| Used condition 58 / 2000 h | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (`machinery.ts` 643/646) | source-verified | Pass — used price 3,570,000¢, condition 58, engineHours/lastServiceEngineHours 2000 |
| Used lowers work rate / raises hazard | `machineWorkRateFactor(58) = 0.86` (`machinery.ts` 362); `breakdownHazard` rises with (100−58)/100 | source-verified | Pass |
| Lease costs 153,000¢ × 12 | `leaseMachineCostCents` (`equipment-acquisition.ts` 159); `lease_machine` (`registry/machinery.ts` 1802) | source-verified | Pass — month-1 `rent` debit/cash credit 153,000; months 2–12 scheduled every 30 days; `totalLeaseCents = 1,836,000`; no buyout |
| Lease observes lead and expiry | `leaseLeadDays = equipmentLeadTimeDays`; `leaseExpiryYearIndex/Day` | source-verified | Pass; `repossessExpiredLeases` in `createMachinerySystem` |
| T2 operator qualification gate | `machineTierAllowedFor` (`equipment-acquisition.ts` 33) | source-verified | `TIER_NOT_QUALIFIED` unless `operatorQualifiedTiers` includes T2 or an employed worker holds `equipment_training`. `operatorQualifiedTiers` is never written by a tool (HARV-07) |
| Ledger + invariants hold on buy/lease | `postLedgerEntry` (`ledger.ts` 150); `assertStateInvariants` (`invariants.ts` 256) via dispatcher 1660 | source-verified | Pass |
| Custom-hire alternative exists | `hire_contractor` (`machinery/hire-contractor.ts` 231), `CONTRACTOR_SERVICES` (`registry/machinery.ts` 417) | source-verified | Only `combine_harvest` (grain-named, one 3,500¢/ac rate) books a `harvest`; a scoped header fallback can pick the potato lifter row, but there is no named potato-lift service or potato rate (HARV-01) |
| Hiring out this harvester pays only for work done | No tool pays the farm to run its own harvester for a neighbour (`hire_contractor` books *contractor* capacity only) | source-verified | Not implemented — no "custom work for others" harvester revenue path |

## End-to-end trace

- **Public tool/action**: `buy_machine` (`action: 'buy'`), `lease_machine` (`action: 'lease'`), `cancel_machine_order` (`action: 'cancel_order'`), `hire_contractor` (`action: 'hire_contractor'`), `get_machinery_status` (`action: 'status'`).
- **Schema**: `buy_machine` accepts `equipmentId`, `used`, `financed`, `options`, `cropId`, `recommendationId`, `machineId` (admitted by fallback keys); `lease_machine` accepts `equipmentId`; `hire_contractor` requires `service`.
- **Handler**: `buy_machine` (registry 874) / `lease_machine` (1802) / `hire_contractor` (231).
- **Engine mutation**: `buyMachine` appends a `MachineState`; `recordPurchaseBasis`; `applyCovenantCapex`; `withEquipmentOwnerHours` (0.25 h); `lease_machine` appends `scheduled` lease payments and a leased machine (`resaleValueCents: 0`, `leased: true`).
- **Scheduler/Night**: `applyDeliveryNotices` (delivery), `repossessExpiredLeases` (lease return), `settleDueContractorBookings` for contractor capacity.
- **Persisted state**: `state.machinery.machines[]`, `state.scheduled[]` (lease payments), `state.programsState.applications` (order marker + purchase sequence), `machine.leadTimeDays/availableDay/availableYearIndex`.
- **Observation/alert**: `get_machinery_status` publishes `leadTimeDays`, `queuePosition`, `delivered`, `leaseExpiry*`, `contractor` market rows.
- **Ledger/NAV**: `equipment` debit / `cash` credit (new or used price); `rent` debit / `cash` credit (lease month 1); lease liability is the scheduled payments. Used `resaleValueCents` is written from `realisticResaleValueCents` (≈1,479,000¢ vs 3,570,000¢ paid) — HARV-04.
- **Invariants**: `assertStateInvariants` after invoke via dispatcher (line 1660) and at tick close (`tick.ts` 122).

## Verdict

**Partially functional**.

- Cash buy, lease, lead time, duplicate guard, owner hours and ledger balance all work.
- Acquiring a *new* unit is blocked after mid-April by a planting-window gate (HARV-03) and the lifting-window refusal is not registered for this machine.
- Used buying is allowed but the stamped resale basis causes an immediate ~2.09 M¢ NAV loss (HARV-04).
- The custom-hire comparison exists only through the grain-named `combine_harvest` service (HARV-01); there is no harvester earning path.
