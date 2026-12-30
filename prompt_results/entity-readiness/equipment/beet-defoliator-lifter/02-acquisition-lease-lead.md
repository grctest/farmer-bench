# 2. Acquisition: cash, lease, 42-day lead and used condition

## Scope

`buyMachine`, `leaseMachineCostCents`, the 42-day catalog lead, the used-condition 58 / 2000 h path, the late-order refusal and the cash/asset/liability postings and invariants.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Cash buy debits 8,500,000¢ once | `buy_machine` (`src/farmbench/tools/registry/machinery.ts` 874) → `applyEffects` (equipment debit / cash credit) → `buyMachine` with `cashAlreadyPosted: true` (`src/farmbench/engine/equipment-acquisition.ts` 49) | source-verified | Pass — one balanced posting; the replay marker (`equipment_order:<key>:<machineId>` in `programsState.applications`) returns `idempotentReplay: true` |
| 42-day lead applied and persisted | `equipmentLeadTimeDays(equipment)` → `machine.leadTimeDays` + `availableYearIndex/Day`; `machineDelivered` used by `machineCapabilityVerdict` | source-verified | Pass — `delivered = false` until the arrival ordinal, and delivery is published by `get_machinery_status` |
| Order past the year horizon refused | `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts` buy path) | source-verified | Pass — compares `arrivalOrdinal` to `dayOrdinal(yearIndex, 365)`; no cash moves |
| Order after the delivery year's harvest window refused | `liftingWindowRefusal` (`registry/machinery.ts` 194) + `EQUIPMENT_LIFTING_CROP` (139) — sugar beet window run days 204–260 | source-verified | **Fail for year ≥ 2 (BEET-03)** — in `yearIndex = 0` the guard works (purchase on day 219+ → `OUTSIDE_LIFTING_WINDOW`); the comparison uses `dayOrdinal(yearIndex, day) + lead` against the un-year-adjusted `window.endDay = 260`, so every acquisition at `yearIndex ≥ 1` is refused |
| Planting-window guard | `latePlantingWindowVerdict` (`registry/machinery.ts` 513) reads `finalPlantingDayForCrop('sugar_beet') = 130` (`engine/timing-curves.ts` 968) | source-verified | **Fail (BEET-04)** — `sugar_beet` is a single-crop scope with a final planting day of Jan 130 (May 10 = run day 71), so a new 42-day-lead purchase arriving after run day 71 is refused with `LEAD_TIME_AFTER_PLANTING_WINDOW`; only purchases on run days 1–29 succeed |
| Duplicate equipment refused | `duplicateEquipmentAcquisition` (`registry/machinery.ts`) | source-verified | Pass — `DUPLICATE_EQUIPMENT` with `enablingTool: sell_machine` |
| Unique asset id / no caller id | `nextMachineId`; a caller-supplied `machineId` is echoed in `ignoredArgs` | source-verified | Pass |
| Tier qualification (T3) | `machineTierAllowedFor` (`engine/equipment-acquisition.ts` 33) | source-verified | Pass — `TIER_NOT_QUALIFIED` unless `operatorQualifiedTiers` includes T3 or an employed worker holds `equipment_training` (cert path is live) |
| Used condition 58 / 2000 h | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000` (`engine/machinery.ts` 643/646); used price 4,462,500¢ | source-verified | Pass — stamps condition 58 and engineHours/lastServiceEngineHours 2000 (no lead) |
| Used lowers work rate | `machineWorkRateFactor(58) = 0.8 + (58−40)/30 × 0.1 = 0.86` (`engine/machinery.ts` 362) | source-verified | Pass |
| Used raises breakdown hazard | `breakdownHazard(machine, hours) = min(0.25, 0.01 + 0.15 × ((100−condition)/100) × min(1, hours/10))` (`engine/machinery.ts` 288) | source-verified | Pass — rises with (100−58)/100 |
| Used `resaleValueCents` matches the price paid | `realisticResaleValueCents` (`engine/machinery.ts` 569) → `appraisalResaleCents` (`engine/transaction-friction.ts` 122) | source-verified | **Fail (BEET-05)** — 8,500,000 × 0.58 = 4,930,000; wear = min(0.6, 2000/5000) = 0.4; haircut 0.25 → 4,930,000 × 0.6 × 0.75 = 2,218,500¢ stamped NAV vs 4,462,500¢ paid (≈2.24 M¢ immediate loss) |
| Lease costs 191,250¢/month × 12 | `leaseMachineCostCents` (`engine/equipment-acquisition.ts` 159), `lease_machine` (`registry/machinery.ts` 1802) | source-verified | Pass — first month debited now (`rent`/`cash`), 11 monthly payments scheduled (30-day cadence), total 2,295,000¢; leased kit `resaleValueCents: 0`, no buyout |
| Lease observes the same lead | `leaseLeadDays = equipmentLeadTimeDays(equipment)` | source-verified | Pass — same `LEAD_TIME_EXCEEDS_HORIZON` / lifting-window / planting-window gates as `buy_machine` (so BEET-03 and BEET-04 also poison the lease path) |
| Lease expiry repossessed | `leaseExpiryYearIndex/Day` → `repossessExpiredLeases` in `createMachinerySystem` (`engine/machinery-system.ts` 266) and `machineCapabilityVerdict` | source-verified | Pass — an expired lease is refused (`MACHINE_NOT_DELIVERED`, reason `lease_expired`) and removed at Night |
| Ledger + invariants hold on buy/lease | `postLedgerEntry` (`engine/ledger.ts` 150); `assertStateInvariants` (`engine/state/invariants.ts` 256) via dispatcher (`runner/dispatcher.ts:1660`) | source-verified | Pass — cash/equipment double entry; liabilities via scheduled lease payments |
| Financing path exists | `financed: true` → term loan, `INSUFFICIENT_CASH` guard | source-verified | Pass — loan principal posted and amortised by the finance Night pass |

## End-to-end trace

- **Public tool/action**: `buy_machine` (`action: 'buy'`), `lease_machine` (`action: 'lease'`), `cancel_machine_order` (`action: 'cancel_order'`), `get_machinery_status` (`action: 'status'`).
- **Schema**: `buy_machine` accepts `equipmentId`, `used`, `financed`, `options`, `cropId`, `recommendationId` (admitted by `DEALER_HANDLER_ARG_KEYS`, `src/farmbench/tools/input-schema-fallbacks.ts` 1560 — COMMON-06 resolved); `lease_machine` accepts `equipmentId` + options.
- **Handler**: `buy_machine` (874) / `lease_machine` (1802).
- **Engine mutation**: `buyMachine` appends a `MachineState`; `leaseMachineCostCents` prices every lease debit; `withCovenantCapex`; `withEquipmentOwnerHours` (0.25 h).
- **Scheduler/Night**: delivery flags flip when the arrival ordinal is reached; `repossessExpiredLeases`; lease-payment settlement; finance Night pass for financed loans.
- **Persisted state**: `state.machinery.machines[]`, `state.scheduled[]` (lease payments), `state.programsState.applications` (order marker + purchase sequence), `machine.leadTimeDays/availableYearIndex/availableDay`.
- **Observation/alert**: `get_machinery_status` publishes `leadTimeDays`, `queuePosition`, `delivered`, `leaseExpiry*`, `resaleValueCents`, `condition`, `engineHours`.
- **Ledger/NAV**: `equipment` debit / `cash` credit (purchase); `rent` debit / `cash` credit (lease month 1); NAV reads `resaleValueCents`.
- **Invariants**: `assertStateInvariants` after invoke and at tick close.
- **Exact source symbols**: `buyMachine`, `leaseMachineCostCents`, `liftWindowRefusal` internals (`liftingWindowRefusal`, `EQUIPMENT_LIFTING_CROP`), `latePlantingWindowVerdict`, `realisticResaleValueCents`, `machineWorkRateFactor`, `breakdownHazard`.

## Verdict

**Partially functional**.

- Cash buy, lease, 42-day lead stamping, duplicate guard, owner hours, tier gate and ledger balance work.
- `liftingWindowRefusal` works only in crop-year 0; at `yearIndex ≥ 1` it refuses every acquisition (BEET-03).
- `latePlantingWindowVerdict` mis-applies the sugar-beet *planting* deadline to a harvest machine and blocks new purchases after run day 29 (BEET-04).
- Used buying is allowed but stamps a resale basis of ≈2.22 M¢ against a 4.46 M¢ price (BEET-05).
