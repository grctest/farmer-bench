# Stage 2 — Acquisition: cash, lease and used condition

**Stage verdict: Partially functional.** Evidence classes: `source-verified` (handlers, ledger, arithmetic), `committed-artifact` (catalog prices). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine` and `lease_machine` each registered once, provider-visible. |
| Reachable | PASS | Phase `M/A/E`; tier/used/price/options/cash gates all read persisted or catalog truth. |
| Executed | PASS | `buyMachine`/`applyEffects` run synchronously; `leaseMachineCostCents` prices month 1 and schedules months 2–12. |
| Effective | PARTIAL | All mutations land, but the used unit's minted NAV is ~58.6% below the price paid (RH-USED-NAV). |
| Observable and recoverable | PASS | `INSUFFICIENT_CASH` → `borrow_operating_line`, `DUPLICATE_EQUIPMENT` → `sell_machine`, `USED_UNAVAILABLE`, `LEASE_UNAVAILABLE`, `LEAD_TIME_EXCEEDS_HORIZON`, `TIER_NOT_QUALIFIED` → `manage_workforce`. |
| Settled and durable | PASS | Balanced ledger, once-key idempotency, post-call invariants. |
| Repeatable and economical | NOT RE-PROBED / IMPAIRED | RH-USED-NAV materially distorts used-entry economics; no seeded season run. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `buy_machine` / `lease_machine` at `machinery.ts#machineryToolEntries`; `recommendationId` admitted via `input-schema-fallbacks.ts#fallbackArgKeysFor`. |
| Registration / availability | `providerVisibleTools()` → `TOOL_REGISTRY`; `machineTierAllowedFor` (`equipment-acquisition.ts`) gates T2/T3 only (row_hoe T1 passes). |
| Handler | `buy_machine.invoke` lines 837–1311: resolves catalog row, `used = input.used === true`, `costCents = used ? used_price_cents : purchase_price_cents + optionsAdjust.priceCents`, `leadTimeDays = used ? 0 : equipmentLeadTimeDays`. |
| Engine mutation | `buyMachine(state, machine, costCents, {cashAlreadyPosted:true})`; `lease_machine` posts `rent`/`cash` for month 1 and queues 11 `LEASE-${machineId}-N` scheduled payments. |
| Scheduler / Night | Delivery notice via `applyDeliveryNotices`; lease expiry stamped (`leaseExpiryYearIndex/Day`) and read by `parlorLeaseExpired`/`machineCapabilityVerdict`. |
| Persisted state / invariants | `machineId` from `nextMachineId(state)` (persisted high-water), `purchaseCostCents`, `condition`, `engineHours`, `resaleValueCents`, `fullConditionValueCents`; `assertStateInvariants` after invoke. |
| Observation / alert | `get_machinery_status` publishes condition, hours, due-in-hours, lease flag/expiry, catalog prices. |
| Ledger / NAV settlement | `applyEffects` → `postLedgerEntry({equipment debit, cash credit})` for buy; `{rent debit, cash credit}` for lease. Post-invoke `assertStateInvariants` in `dispatcher.ts`. |

## Entity-specific checks

- **New cash price:** `buyMachine` debits 400,000¢ once (`costCents`); `duplicateEquipmentAcquisition` refuses a second `row_hoe` with `DUPLICATE_EQUIPMENT` → `sell_machine`, and `DUPLICATE_MACHINE` guards the issued id. Caller `machineId` is echoed in `ignoredArgs`.
- **Lease:** `leaseMachineCostCents(9000, 1) = 9000` charged through the ledger; zero-day lead from catalog; 11 further 9,000¢ payments scheduled; leased unit carries `resaleValueCents = 0`, cannot be sold or auctioned (`LEASED_MACHINE`), repossessed at expiry.
- **Used condition 58 / 2,000 h genuinely lowers price/work-rate and raises hazard:** price 210,000¢; `machineWorkRateFactor(58) = 0.86` (vs 1.0 at new); `breakdownHazard(58, 10) = 0.073` (vs 0.01 at condition 100). Mint stamps `USED_MACHINE_CONDITION`, `engineHours: 2000`, `lastServiceEngineHours: 2000` (so `machineHoursUntilService = 100`, not overdue).
- **Balanced transaction:** `postLedgerEntry` enforces debits === credits; `buyMachine` with `cashAlreadyPosted` owns only the asset side so no double cash mutation.

### RH-USED-NAV — source-verified arithmetic (open, Medium)

At acquisition the mint (lines 1162–1196) stamps `fullConditionValueCents = equipment.purchase_price_cents = 400,000`, `condition = 58`, `engineHours = 2,000`, and `resaleValueCents = realisticResaleValueCents(...)`. Through `resaleValueAtCondition` (232,000¢) → `appraisalResaleCents` (`transaction-friction.ts`): hours wear `min(0.6, 2000/5000)=0.40`, age `floor(2000/1000)=2 → min(0.4, 0.10)=0.10`, haircut 0.25 → **87,000¢**. The agent pays 210,000¢ for an asset booked at 87,000¢ — a ~123,000¢ (58.6%) instantaneous NAV gap not disclosed by the 400,000/210,000/9,000 price triplet. See `findings-and-fixes.md#RH-USED-NAV`.

## Resolved since prior audit

- Used-market immediacy and hazard/rate effects are **not** defects: source confirms used units arrive same tick, slower and more failure-prone.
- `recommendationId` schema admission (COMMON-06) resolved — see stage 1.

## Findings

- **RH-USED-NAV (Medium, open)** — used purchase mints NAV ~58.6% below its 210,000¢ price. Exact fix and paired regression scenarios in `findings-and-fixes.md`.

Back to the [pack index](README.md).
