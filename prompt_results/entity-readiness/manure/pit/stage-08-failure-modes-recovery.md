# Stage 8 — Failure modes and recovery (`pit`)

All statements **source-verified**; no runtime probe.

## Evidence matrix

| Failure | Specific / non-destructive behavior | Next enabling tool & recovery | Exact source symbol | Result |
|---|---|---|---|---|
| Overflow | `MANURE_OVERFLOW` notice with facility id, day/year; fine 12,000c (pit) posted once per episode via `manureOverflowMarks`; mark clears below 90% fill. | `manage_manure` (haul/sell/pile to free headroom). Lawful cure reduces `levelKg`; no nutrient mint. | `manure-storage.ts#advanceManureStorageNight` `:590-623`; `observe-alerts.ts:4512`. | Pass |
| Missed collection | `COLLECTION_MISSED` notice with last pickup and due day; stamped once per due ordinal in `programsState.applications`. | `collect_waste`; registered and checked by `get_waste_status`. | `waste-system.ts#advanceWasteNightTick` `:499-540`; `observe-alerts.ts:4516`; `tools/registry/operations.ts:226`. | Pass |
| Expired dead-stock deadline | Night inspection computes `deadStockDeadlineHours(0.5)` = 48 h from the 24–72 h band, charges `dead_stock` duty once/day via `chargeWasteDuty`, emits `WASTE_INSPECTION`; separate `DEAD_STOCK_OVERDUE` notice from predation. | `get_waste_status` / `manage_predation`; disposal via `husbandry_task dispose` retires the record. | `waste-system.ts#deadStockDeadlineHours` `:379-389`, `#advanceWasteNightTick` `:679-755`; `predation.ts:1043`; `observe-alerts.ts:4520`. | Pass |
| Setback breach | `manureSetbackCheck` returns specific `setback_breach:*` warnings; application still commits at 0.5 efficacy and records `manure_runoff` for the lottery. | `get_manure_applications` / `get_mmp_status`; agent may move to a compliant field or accept the priced risk. | `manure-application.ts#manureSetbackCheck` `:646-703`; `manure.ts:559-598`. | Pass |
| Winter ban | `manureWinterSpreadAssessment` gives `snow_covered_ground`/`frozen_ground` reasons; 0.5 efficacy + `manure_window` violation; caller boolean ignored and echoed. | `get_waste_status`/`get_mmp_status` readouts; **the sole state-issued exemption (`emergency_dnr_variance`) has no writer — H-01**. | `manure-application.ts#manureWinterSpreadAssessment` `:204-280`, `#manureVarianceActive` `:182-192`; `manure.ts:471-515`, `:479-482`. | **Partial (H-01)** |
| Insufficient spreader / haul capacity | `INSUFFICIENT_INVENTORY` when `kg > facility.levelKg`; `CAPACITY_EXCEEDED` when `acres > field.acres`; `RECORD_CAP_EXCEEDED` at 24 hauls/year and 12 windrows; `INSUFFICIENT_FUNDS` with `borrow_operating_line`. State unchanged on every refusal. | `manage_manure` with a smaller whole-kg quantity, another field/later day, or borrow. | `manure-storage.ts#haulManure` `:764-786`, `#buildCompostPile` `:876-886`; `manure.ts:264-277`; `compliance.ts#fileManureManagementPlan` `:147-158`. | Pass |
| Caller-forged nutrient value | No caller nutrient number is read; profile/species/units come from state + catalog; `validateManureProfile`, `validateManureApplicationRecordUnits` and the record invariant reject bad identities; forged `animal_unit_capacity`/variance/weather are echoed in `ignoredArgs`. | Re-call with valid ids/method; state unchanged on validation failure. | `manure.ts:418-447`, `:453-495`, `:681-701`; `manure-application.ts:348-430`; `manure-invariants.ts#assertManureApplicationRecords` `:27-125`. | Pass |

## Complete trace

- **Public tool / exact schema.** Same tools as stages 1/3/5 plus `collect_waste`, `contain_spill`, `file_report`, `borrow_operating_line`, `get_waste_status`, `get_mmp_status`; all are admitted registry entries. **source-verified.**
- **Registration / availability predicate.** Refusal paths execute inside the handler after dispatcher validation; idempotency stamps live in `programsState.applications` and `manureOverflowMarks`. **source-verified.**
- **Handler / engine mutation on refusal.** `ManureResult` failures return the original `state` object (e.g., `manure-storage.ts:750-786`); `applyManure` validation failures return `{ state, code, data }` without writing soil/records; the one intentional `throw` is after unit validation of an internally built record (`:697-701`), a fail-closed guard, not caller-driven state corruption. **source-verified.**
- **Scheduler / Night caller.** Waste/MMP penalties and notices post in `finance/lending-night.ts:126,168`; overflow/cure in `finance-system.ts:186`; all use once-per-coordinate stamps. **source-verified.**
- **Persisted state / invariants.** `manureOverflowMarks` must name live facilities (`invariants-extra.ts:1419-1426`); `lastHerdKg ≥ 0` (`:1406-1414`); application records must satisfy nutrient and date identities (`manure-invariants.ts:27-125`). **source-verified.**
- **Observation / alert.** All failure notices carry codes mapped by `noticeEnablingTool` (`observe-alerts.ts:4512-4521`); `manage_manure status` returns specific result codes and alert ids. **source-verified.**
- **Ledger / NAV settlement.** Fines/duties debit `fines`/`utilities` and credit `cash` once per stamp; no path mints cash or nutrients on a rejection. **source-verified.**

## Verdict

**Partial.** Six of seven failure/recovery paths are specific, non-destructive and recoverable. The winter-ban "sole exemption" is unreachable (H-01), so a compliant agent cannot lift that efficacy cut in-run.

## Resolved since prior audit

Prior "Pass" row covered these guards; current source confirms them. H-01 is newly identified from the absence of any `manureVariances` writer and was not in the prior report. **historical** lead only.
