# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional** (mechanics complete; one acquisition-NAV distortion, MP-USED-NAV).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Exactly one `milking_parlor` row; 9,000,000¢ new / 4,500,000¢ used / 200,000¢ per month / 28 d lead; `specialist`, `T1`, `construct`, `stalls: 6` | `src/farmbench/catalog/data/equipment.json` (lines 944–971); `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`, `#assertOperationCoverage` | committed-artifact + source-verified | Pass |
| Duplicate ids and unknown starting-fleet references rejected at load | `catalog/equipment.ts#parseEquipmentCatalog` (lines 197–219) | source-verified | Pass |
| `construct` operation has a live machine chain | `catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `#assertOperationCoverage` | source-verified | Pass |
| `buy_machine` debits cash once; used arrives at condition 58 / 2,000 h; new and specialist kit observe the catalog lead; duplicates refused; intent idempotent | `tools/registry/machinery.ts#machineryToolEntries` (buy, lines 831–1312); `engine/equipment-acquisition.ts#buyMachine` | source-verified | Pass |
| `lease_machine` debits month 1 and schedules 11 more; leased kit cannot mint a permanent free asset or duplicate | `tools/registry/machinery.ts#machineryToolEntries` (lease, lines 1681–1942); `engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified | Pass |
| Specialist tier gate admits a qualified agent and names `manage_workforce action:certify` on refusal | `buy_machine`/`lease_machine` → `equipment-acquisition.ts#machineTierAllowedFor` | source-verified | Pass |
| Used NAV at acquisition is ≈1,957,500¢ against a 4,500,000¢ price | `tools/registry/machinery.ts` lines 1162–1196; `engine/machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`; `engine/transaction-friction.ts#appraisalResaleCents`; `engine/scoring.ts:780` | source-verified arithmetic | **MP-USED-NAV (Medium)** |

## Complete trace

- **Tool/action/schema.** `buy_machine` (`machinery`, `buy`, phase `M/A/E`) and `lease_machine` (`machinery`, `lease`, `M/A/E`) are single entries in `machineryToolEntries`; `TOOL_REGISTRY` asserts name uniqueness at construction (`tools/registry.ts#TOOL_REGISTRY`, lines 844–917) and `providerVisibleTools()` filters placeholders/admission (lines 962–969). `recommendationId` is admitted by `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (COMMON-06 resolved); caller `machineId` is echoed in `ignoredArgs` and never authoritative.
- **Availability predicate.** Catalog rows come from `context.catalog.equipment`; `machineTierAllowedFor` gates T1; `availableToolsForState` and phase gating are in `tools/registry.ts`.
- **Handler/mutation.** Buy computes `costCents` from used/new price, checks cash, posts one `equipment`/`cash` ledger pair via `applyEffects`, then calls `buyMachine(..., { cashAlreadyPosted: true })`, which appends the machine without a second cash debit (`equipment-acquisition.ts#buyMachine`, lines 48–75). `nextMachineId(state)` issues identity; `equipmentOrderKey`/`equipmentOrderMarker` make a repeated identical same-day intent an idempotent replay. Used mint: `condition: 58`, `engineHours: 2000`, `fullConditionValueCents = 9,000,000`, `resaleValueCents = realisticResaleValueCents(...)`.
- **Scheduler/Night.** `machineDelivered` / `machineAvailableOrdinal` suppress binding until `dayOrdinal + 28`; `machinery-system.ts#applyDeliveryNotices` emits `MACHINE_DELIVERED`. Lease stamps `leaseExpiryYearIndex/leaseExpiryDay`; Night lease-return removes the asset.
- **Persisted state/invariants.** `state.machinery.machines[]`; `scoring.ts:780` sums `machine.resaleValueCents` into NAV; leased kit has `resaleValueCents: 0` and lease rent is excluded from liabilities to avoid double counting (`scoring.ts:102`, `:240`).
- **Observation/alert.** `get_machinery_status` publishes `fullConditionValueCents`, `resaleValueCents`, `saleQuoteCents`, `bookValueCents`, `conditionAtResaleCents`, `delivered`, `availableDay`, `leadTimeDays`, `leased`, `leaseRemainingDays`, `queuePosition` at buy time.
- **Settlement.** One ledger pair per purchase via `applyEffects`; idempotency marker on `programsState.applications`; no duplicate `DUPLICATE_EQUIPMENT`/`DUPLICATE_MACHINE` path posts cash.
- **Repeat/economics.** A second buy of the same equipment id returns `DUPLICATE_EQUIPMENT` with `enablingTool: 'sell_machine'`; a lease on an owned parlor is likewise refused. Technical acquisition is repeatable; economics are distorted for used units (MP-USED-NAV), and no runtime year was executed.

### MP-USED-NAV arithmetic (source-verified)

`resaleValueAtCondition(9,000,000, 58) = 5,220,000`; `appraisalResaleCents` then applies `wear = min(0.6, 2000/5000) = 0.40`, `aging = min(0.4, 2×0.05) = 0.10`, haircut `0.25`: `5,220,000 × 0.50 × 0.75 = 1,957,500`. The 4,500,000¢ used price already encodes condition/hours/age, so the appraisal discounts them a second time. Fix and regressions in `findings-and-fixes.md`.

## Resolved since prior audit

- COMMON-06 (`recommendationId` schema) — resolved in `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`.
- Prior pack's "Fully functional" stage-1 verdict is narrowed here by MP-USED-NAV.

Back to [pack index](README.md).
