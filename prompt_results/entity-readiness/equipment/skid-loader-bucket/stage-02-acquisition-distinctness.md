# Stage 2 - Acquisition and distinctness

Verdict: **Pass** (source-verified). New, used and lease paths read the bucket's
own catalog prices, a used unit mints at condition 58 / 2,000 hours, and ids are
engine-issued so an attachment cannot be obtained as a free relabel of the base
loader through the acquisition tools.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| `buy_machine` accepts `skid_loader_bucket` at 150,000c new | `src/farmbench/tools/registry/machinery.ts#buy_machine` (order 44): catalog lookup by `equipmentId`, `costCents = purchase_price_cents + options` | source-verified |
| Used purchase is 75,000c and mints condition 58 / 2,000 h | same handler: `usedPrice = equipment.used_price_cents`, `condition: used ? USED_MACHINE_CONDITION : 100`, `engineHours: used ? 2000 : 0`; constants `#USED_MACHINE_CONDITION` (58) | source-verified |
| Lease is 4,000c/month for 12 months, first month now | `src/farmbench/tools/registry/machinery.ts#lease_machine` (order 68) reads `equipment.lease_cents_per_month` through `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |
| Cash moves once and is ledger-backed | purchase posts `equipment` debit / `cash` credit then `buyMachine(...,{cashAlreadyPosted:true})`; lease posts the monthly debit through the same ledger | source-verified |
| Machine id cannot be caller-forged | `nextMachineId(state.machinery.machines)`; caller `machineId` is echoed in `ignoredArgs` | source-verified |
| Cannot stack a second unit of the same equipment | `duplicateEquipmentAcquisition` (registry machinery.ts:606) refuses with `DUPLICATE_EQUIPMENT` unless the id is in the opening fleet (the bucket is not) | source-verified |
| Distinct from the loader | fleet record carries `equipmentId: 'skid_loader_bucket'`; the base loader record carries `skid_loader`; nothing rewrites one into the other | source-verified |

## Trace

`buy_machine`/`lease_machine` (`machineryToolEntries`, domain `machinery`,
phase `M/A/E`) -> tier gate `machineTierAllowedFor` (T1 passes for everyone) ->
lead-time/horizon checks (`equipmentLeadTimeDays` = 0 for the bucket, so delivery
is same-tick) -> cash check -> `applyEffects` ledger posting ->
`buyMachine` (`src/farmbench/engine/equipment-acquisition.ts#buyMachine`) appends
the fleet record and `recordPurchaseBasis` records the tax basis.
Night/scheduler: a 0-day lead means `machineDelivered` is true immediately; a
leased unit persists `leased`, expiry stamps and is barred from sale/auction
(`sell_machine` returns `LEASED_MACHINE`; auction refuses leased kit).
Observation: `get_machinery_status` shows the record with `leased`,
`leaseExpiryYearIndex/Day`, `leasedRemainingDays`, prices and resale basis.
Ledger/NAV: cash decreases once; `computeNav` counts the machine at
`resaleValueCents` (leased kit is zero by `realisticResaleValueCents`).
Invariants: unique machine ids are asserted by
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Gaps

No acquisition-tool gap for this entity. The label-only configuration path is a
configuration-stage finding (stage 3, `EQ-M1`), not an acquisition-tool gap: an
explicit `attachmentId` at activation requires an owned fleet record
(`src/farmbench/tools/registry-work-order-activation.ts#resolveMachineBinding`
returns `UNKNOWN_MACHINE` for an unowned attachment).
