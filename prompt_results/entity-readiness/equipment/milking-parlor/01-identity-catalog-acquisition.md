# Identity, catalog and acquisition

## Scope

Verify the `milking_parlor` catalog identity ("Milking parlor (6-stall)"), its
specialist T1 `construct` classification, 9,000,000¢ new / 4,500,000¢ used /
200,000¢ lease / 28-day lead, the used arrival state (condition 58, 2,000 h),
single debit/activation after lead time, specialist gating, and that a lease
cannot mint a permanent free asset or a duplicate row.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `src/farmbench/catalog/data/equipment.json` carries exactly one `"id": "milking_parlor"` row: `name: "Milking parlor (6-stall)"`, `kind: "specialist"`, `tier: "T1"`, `mount: "self_propelled"`, `capabilities: ["construct"]`, `stalls: 6`, `purchase_price_cents: 9000000`, `used_price_cents: 4500000`, `lease_cents_per_month: 200000`, `lead_time_days: 28`. `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` rejects duplicate ids and validates via `MachineSchema` (which admits `stalls` 1–100). `EQUIPMENT_OPERATIONS` includes `construct`. Evidence: source-verified. |
| Reachable | Pass | `machineryToolEntries` registers `buy_machine`, `lease_machine`, `sell_machine`, `configure_machine`, `schedule_maintenance`; `buy_machine`/`lease_machine` are provider-visible machinery tools. `machineTierAllowedFor` admits T1 without a certificate. `duplicateEquipmentAcquisition` blocks a second parlor with `DUPLICATE_EQUIPMENT` and `enablingTool: 'sell_machine'`. Evidence: source-verified. |
| Executed | Pass | `buy_machine` issues `machineId` from `nextMachineId` (caller `machineId` is ignored and echoed), charges `used ? used_price_cents : purchase_price_cents`, posts one balanced `equipment`/`cash` ledger entry via `applyEffects`, then calls `buyMachine(posted, machine, costCents, { cashAlreadyPosted: true })` so cash is debited exactly once. `lease_machine` posts month 1 and schedules months 2–12 from `leaseMachineCostCents`, stamps `leased: true`, `leaseExpiry*` and `fullConditionValueCents`; `repossessExpiredLeases` removes it at expiry. Evidence: source-verified. |
| Effective | Pass | `used` purchase stamps `condition: USED_MACHINE_CONDITION` (58) and `engineHours: USED_MACHINE_ENGINE_HOURS` (2000) in the `buy_machine` handler; `resaleValueCents` is `realisticResaleValueCents(...)`. Lead time stamps `availableYearIndex/Day`; `machineDelivered` gates delivery. `parlorLeaseExpired` refuses collect after the lease term. Evidence: source-verified. |
| Observable & recoverable | Pass | Acquisition data returns `purchasePriceCents`, `used`, `leadTimeDays`, `delivered`, `queuePosition`, `ownerHours`; lease returns `monthlyCents`, `totalLeaseCents`, `leaseExpiry*`. `sell_machine`/`manage_dairy` expose the unbind path for a herd-bound parlor. Evidence: source-verified. |
| Settled & durable | Pass | One ledger posting; `recordPurchaseBasis` records the basis. Machine survives ticks in `state.machinery.machines`. `scoreFarmRun` sums `machine.resaleValueCents` into NAV (leased machines carry 0 resale). Evidence: source-verified. |
| Repeatable | Pass (source) | A second acquisition after selling the first passes the duplicate gate; a lease cannot be sold (`LEASED_MACHINE`) and is repossessed at expiry. Evidence: source-verified. |

## Trace

`buy_machine`/`lease_machine` (`src/farmbench/tools/registry/machinery.ts`) →
`equipmentLeadTimeDays`/`machineTierAllowedFor` (`equipment-acquisition.ts`) →
`applyEffects` post → `buyMachine` or `machinery.machines` append → persisted
`MachineState` with `parlorStalls: 6`, `fullConditionValueCents`, availability
stamp → `machineDelivered` gate read by `collect` and scheduler capacity →
`scoreFarmRun` NAV (`engine/scoring.ts` line ~862 sums `resaleValueCents`).

## Verdict

**Fully functional** (source-verified). No finding specific to this stage.

## Notes

- `specialist` is not a qualification tier in `machineTierAllowedFor`; the only
  gate is T2/T3. Since the parlor is T1 it is admitted to any agent without a
  certificate, which matches the current tier rule rather than a
  specialist-domain qualification gate.
- `used` purchase is immediate (`leadTimeDays = 0`), so the 28-day lead applies
  to new and leased units only — as documented in the buy/lease descriptions.

