# Stage 2 — Acquisition: cash, lease, lead time and used condition

**Stage verdict: Fully functional (with a Medium economic caveat, LM-USED-NAV).** Evidence: source-verified. No runtime probe.

`buy_machine` debits the price exactly once through a balanced ledger posting, applies the 7-day lead, and refuses an order that cannot clear the horizon. `lease_machine` charges 54,000¢ in month 1 and schedules 11 more, with the same 7-day lead and no equity. Used condition 58 / 2,000 h lowers price, lowers `machineWorkRateFactor` (0.86) and raises `breakdownHazard` (≈0.073 vs 0.01 new), as advertised. Caveat: the used unit's minted NAV is ≈522,000¢ (see LM-USED-NAV).

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/machinery.ts#machineryToolEntries` (buy 44, lease 68, cancel 44.5, sell 45) | source-verified | Exact schemas; `used`, `financed`, `options`, `machineId` all handler-recognized. |
| Reachable | Pass | `machineTierAllowedFor` (equipment-acquisition.ts 33–45); `machineHoursUntilService`/`cash` gates | source-verified | T1 needs no certification; insufficient cash returns `INSUFFICIENT_CASH` with `borrow_operating_line`. |
| Executed | Pass | `buy_machine.invoke` 837–1313; `lease_machine.invoke` 1687–1943 | source-verified | Uses catalog truth only; caller `machineId` echoed in `ignoredArgs`. |
| Effective | Pass | `applyEffects` ledger posts 1250–1267 / 1814–1831 | source-verified | Debit `equipment`/`rent`, credit `cash`, balanced; `buyMachine` runs with `cashAlreadyPosted: true`. |
| Observable/recoverable | Pass | `get_machinery_status` `delivered`, `availableDay`, `queuePosition`, `leadTimeDays` | source-verified | Lead observable pre-purchase; late order refused `LEAD_TIME_EXCEEDS_HORIZON` with `availableDay`. |
| Settled/durable | Pass | `equipment-acquisition.ts#buyMachine`/`#sellMachine`/`#leaseMachineCostCents`; `scoring.ts` NAV sum | source-verified | One posting; asset added/removed; leased kit barred from sale. |
| Repeatable/economical | Partial (economic) | LM-USED-NAV | source-verified | Technical repeatability holds; used-NAV economics flagged. |

## Complete trace

- **Public tool/action + exact schema.** `buy_machine` (`machinery`, `buy`, `M/A/E`): handler reads `equipmentId`, `used`, `options`/`optionIds`/`option_ids`, `financed`, `machineId`, `recommendationId`; fallback keys at `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` 1367–1373. `lease_machine` (`machinery`, `lease`, `M/A/E`) reads the same option keys and `equipmentId`.
- **Registration and availability.** As Stage 1; buy/lease not state-gated beyond phase, tier qualification and cash.
- **Handler.** Buy: catalog lookup (840), tier gate (853), used-price check (868–876), `parseAcquisitionOptions` + capability check (879–889), `latePlantingWindowVerdict` (894), id from `nextMachineId` (906), idempotent replay marker (923–957), duplicate id/asset guards (959–969), lead/horizon refusal (970–985), lifting-window refusal (986), recommendation freshness/match (999–1045), owner-hour cap (1046), financing (1071–1145), cash gate (1146), machine stamp incl. `fullConditionValueCents` and used `resaleValueCents` (1162–1249), one ledger post (1250–1267), `buyMachine(posted, ..., cashAlreadyPosted: true)` (1268). Lease: monthly from catalog + option share via `leaseMachineCostCents` (1716–1745), 7-day lead/horizon (1766–1780), month-1 ledger post (1814–1831), 11 scheduled `LEASE-<id>-<n>` rows (1835–1852), leased machine stamp with `leaseExpiry*` and zero resale (1858–1911).
- **Engine mutation.** `equipment-acquisition.ts#buyMachine` (48–75) appends machine and records purchase basis; `#sellMachine` (78–99) removes it; `#leaseMachineCostCents` (102–107) = `monthly × months`; `#recordPurchaseBasis` in `tax.ts`.
- **Scheduler/Night caller.** `applyDeliveryNotices` emits `MACHINE_DELIVERED`; `machineDelivered` gates activation/dispatch; `repossessExpiredLeases` in Night pass handles lease expiry.
- **Persisted state and invariants.** Machine fields `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day`, `purchaseCostCents`, `condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `leased`, `leaseExpiry*`, `configure.installedOptions`. `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` returns `delivered`, `availableDay`, `queuePosition`, `leadTimeDays`, `purchasePriceCents`, `used`, `optionsApplied/optionsPriceCents`, `financing`.
- **Ledger/NAV settlement.** One balanced `Equipment purchase` / `Equipment lease (month 1/12)` posting; `finance.cashCents` recomputed from the ledger via `applyEffects`; NAV counts the machine's `resaleValueCents` (scoring.ts 780–783).
- **Exact source symbols.** `src/farmbench/engine/equipment-acquisition.ts#buyMachine`/`#sellMachine`/`#leaseMachineCostCents`/`#machineTierAllowedFor`; `src/farmbench/tools/registry/machinery.ts` (637–1313, 1458–1606, 1679–1943); `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`/`#dayOrdinal`/`#machineAvailableOrdinal`/`#machineDelivered`/`#realisticResaleValueCents`/`#USED_MACHINE_CONDITION`/`#machineWorkRateFactor`/`#breakdownHazard`.
- **Evidence class.** source-verified; arithmetic on committed catalog literals for the used-unit caveat.

## Findings / resolved

- **LM-USED-NAV** (Medium, open): used unit mints ≈522,000¢ NAV against 1,260,000¢ paid. Fix and scenarios in `findings-and-fixes.md`.
- Resolved: COMMON-06 (`recommendationId`), invariants post-invoke — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
