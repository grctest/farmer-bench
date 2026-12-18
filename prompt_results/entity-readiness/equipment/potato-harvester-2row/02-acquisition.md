# Stage 2 — Acquisition: cash, lease, 35-day lead, custom hire and used condition

**Stage verdict: Partially functional.** Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine` / `lease_machine` / `cancel_machine_order` / `get_contractor_market` registered once |
| Reachable | PASS | phase `M/A/E`, tier gate discloses `manage_workforce action:certify`, cash/disclosing codes |
| Executed | PASS | handlers post ledger, call `buyMachine`, persist issued IDs and order markers |
| Effective | PARTIAL | cash/asset/liability move, but used NAV is ~59% below price and the lead guard uses the planting window, not the lifting window |
| Observable and recoverable | PASS | `INSUFFICIENT_CASH`, `LEAD_TIME_EXCEEDS_HORIZON`, `OUTSIDE_LIFTING_WINDOW` (beet only), `TIER_NOT_QUALIFIED`, `DUPLICATE_EQUIPMENT`, `idempotentReplay` |
| Settled and durable | PASS | balanced debit/credit; post-call invariants; lease payments scheduled |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day reconciliation |

## Complete trace

- **Schema/action:** `buy_machine { equipmentId, used?, financed?, options?, recommendationId? }`, `lease_machine { equipmentId, options? }`, `cancel_machine_order { machineId }`. `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor` and normalized from `recommendation_id` (`registry-types.ts#TOOL_ARG_ALIASES`).
- **Registration/availability:** `machineryToolEntries`, `TOOL_REGISTRY`, `providerVisibleTools()`, `availableToolsForState`; `machineTierAllowedFor` requires `operatorQualifiedTiers` or an employed worker with `equipment_training` (T2).
- **Handler:** `buy_machine` validates catalog, tier, used availability, options, `latePlantingWindowVerdict`, `LEAD_TIME_EXCEEDS_HORIZON`, `liftingWindowRefusal`, recommendation freshness, owner hours, financing, cash; issues `machineId` from `nextMachineId`; posts `equipment` debit / `cash` credit; calls `buyMachine(..., {cashAlreadyPosted:true})`; stamps order marker/sequence.
- **Engine mutation:** `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `machinery.ts#equipmentLeadTimeDays` returns 35 from catalog; used stamps `condition: 58`, `engineHours: 2000`, `fullConditionValueCents: purchase_price`, `resaleValueCents: realisticResaleValueCents(...)`.
- **Scheduler/Night:** `applyDeliveryNotices`, `machineDelivered(availableDay)`, lease payment schedule months 2–12; `runScheduledMaintenance` not acquisition.
- **Persisted state/invariants:** one asset record, issued-ID set, order markers, `finance.termLoans`; `assertStateInvariants` post-invoke.
- **Observation/alert:** `get_machinery_status` shows prices/lead/crop scope, queue position, `delivered`; codes above with `enablingTool`.
- **Ledger/NAV:** one purchase posting; lease month 1 `rent` debit/`cash` credit + scheduled payments; NAV via `scoreFarmRun`.
- **Symbols:** `tools/registry/machinery.ts#buy_machine`, `#lease_machine`, `#liftingWindowRefusal`, `#EQUIPMENT_LIFTING_CROP`; `engine/equipment-acquisition.ts#buyMachine`; `engine/machinery.ts#realisticResaleValueCents`.

## Entity-specific checks

- New purchase debits `6,800,000c` once; used debits `3,570,000c` with 0-day lead and pre-worn condition; lease charges `153,000c` via `leaseMachineCostCents`.
- 35-day lead is catalog-driven, arrival ordinal checked against year end; used units deliver immediately.
- Caller `machineId` is echoed in `ignoredArgs`, never authoritative; duplicate equipment refused with `sell_machine` enabling tool.
- Custom hire: no dedicated potato service (see PH-CUSTOM-HIRE); mitigated by `hire_contractor` `combine_harvest` scoped-header fallback that can book a real potato lot.
- Used mint NAV ≈`1,479,000c` vs `3,570,000c` price (PH-USED-NAV). The harvester's single-crop scope makes `latePlantingWindowVerdict` fire with `LEAD_TIME_AFTER_PLANTING_WINDOW` (potato final planting day 140) rather than the lifting-window `OUTSIDE_LIFTING_WINDOW` used for the beet lifter (PH-LIFT-WINDOW-GUARD).

## Resolved since prior audit

COMMON-06 (`recommendationId` admitted) and the lead-window refusal for the beet lifter are resolved; the potato-harvester is instead caught by the planting-window guard, a distinct open gap (PH-LIFT-WINDOW-GUARD).

## Findings

[PH-USED-NAV](findings-and-fixes.md) (Medium), [PH-LIFT-WINDOW-GUARD](findings-and-fixes.md) (Medium), [PH-CUSTOM-HIRE](findings-and-fixes.md) (Medium).

Back to the [index](README.md).
