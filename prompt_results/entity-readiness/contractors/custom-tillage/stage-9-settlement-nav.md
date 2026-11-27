# Stage 9 — Settlement and ledger/NAV

Stage verdict: **Partially functional**. Cash and `contractor_expense` post exactly once on both hire paths and survive ticks; the durable field effect reaches NAV only through the compaction/soil-quality bucket, and honoured future bookings do not earn the advertised standing gain.

Persona: fixed seed `farmbench`, `standard`, one conventional field, cash available, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Immediate hire posts one balanced `contractor_expense`/`cash` pair at `ratePerAcre × acres` | `src/farmbench/tools/registry/machinery.ts#hire_contractor` :1317-1329 (`costCents` :1213) | source-verified |
| Night booking posts one balanced pair at locked `amountCents` | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` :480-492 | source-verified |
| `postLedgerEntry` enforces balance and safe-integer amounts | `src/farmbench/engine/ledger.ts#postLedgerEntry` :132-191; `#validateEntries` :389-407 | source-verified |
| `finance.cashCents` set from ledger cash balance (no second debit) | `machinery.ts` :1397; `coop-system.ts` :493-499 | source-verified |
| Completion handler posts no second contractor charge for `till` | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1091-1180 (only `bale_straw` posts :1284-1300) | source-verified |
| Optional fuel posting is a separate `fuel`/`cash` pair | `machinery.ts` :1355-1367 | source-verified |
| `scoreFarmRun` reads ledger accounts through `defaultPricers.accountBalance` | `src/farmbench/engine/scoring.ts#defaultPricers` :148-156 | source-verified |
| Compaction/soil quality priced into NAV; residue is not an explicit NAV bucket | `scoring.ts#environmentalQualityBreakdown` :287, :347; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1164-1170 | source-verified |
| Tick checks ledger/cash and safe-integer cash | `src/farmbench/engine/state/invariants.ts` :699, :967-968; `src/farmbench/engine/tick.ts#runTick` :80-105 | source-verified |
| `+2` applied once on immediate hire | `machinery.ts` :1392-1406 | source-verified |
| No `+2` in Night settlement of honoured bookings | `coop-system.ts#settleDueContractorBookings` :402-515 (no `adjustReputation`) | source-verified |
| Design intent: single posting, NAV includes expense and field change, +2 once | `lat.md/finance.md#Ledger` :7-11; `lat.md/scoring.md#NAV and outcomes` :7-19; `lat.md/machinery-labor.md#Contractor capacity` :43-47 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` (phase `M/A/E`) and `cancel_contractor_booking` (phase `M/A/E`), domain `machinery`, action `hire_contractor`/`cancel_booking`, closed generated schemas (`input-schema-fallbacks.json`). `get_contractor_market` and `get_machinery_status` are the read side. **Evidence: source-verified.**
- **Registration/availability predicate.** `machinery.ts#machineryToolEntries` orders 43, 71.9, 72, 72.5; `registry.ts#availableToolsForState` :498-517. **Evidence: source-verified.**
- **Handler.** `machinery.ts#hire_contractor.invoke` :894-1425; `cancel_contractor_booking.invoke` :1437-1503. **Evidence: source-verified.**
- **Engine mutation.** Only one ledger posting per settlement; no duplicate in `applyFieldOperationCompletion` for `till`. Night settlement happens once per booking id, guarded by `NOTICE-CONTRACTOR-BOOKING-${item.id}` (`coop-system.ts` :417-418). **Evidence: source-verified.**
- **Scheduler/Night caller.** Night path via `labor-system.ts#runNightDomainPasses` :606-611. **Evidence: source-verified.**
- **Persisted state + invariants.** `ledger`, `finance.cashCents`, `fields`, `scheduled`, `reputation` are canonical `FarmState` keys checked on each tick (`tick.ts#runTick` :102-104) and on persisted reads. **Evidence: source-verified.**
- **Observation/alert.** Settlement notice `CONTRACTOR_BOOKING_SETTLED` with memo and cost (`coop-system.ts` :503-510); `buildObservation` exposes `contractor.bookings[]` and notices (`observe.ts` :1713, :1756). **Evidence: source-verified.**
- **Ledger/NAV settlement.** Chart account `contractor_expense` is an expense (`src/farmbench/engine/ledger.ts` :90); `accountBalanceCents` returns debit-minus-credit for expense/asset accounts (:208-210), so the debit represents the cost and the cash credit reduces the asset. `scoring.ts#defaultPricers.accountBalance` feeds NAV from the same ledger (:153-155). **Evidence: source-verified.**
- **Exact source symbols.** `machinery.ts#hire_contractor#cancel_contractor_booking`, `coop-system.ts#settleDueContractorBookings`, `ledger.ts#postLedgerEntry#validateEntries#accountBalanceCents`, `scoring.ts#defaultPricers#environmentalQualityBreakdown`, `tick.ts#runTick`, `invariants.ts#assertStateInvariants`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Settlement mutations reachable through two live tools. |
| Reachable | Pass | Cash checked before immediate hire and before Night penalty. |
| Executed | Pass | Single postings verified in source. |
| Effective | Partial | Expense effective; honoured bookings lack +2 (CT-02); residue not an explicit NAV bucket. |
| Observable/recoverable | Pass | Settlement/expiry notices with specific codes. |
| Settled/durable | Pass | Ledger, cash, field, standing and booking changes persist across tick/year boundary. |
| Repeatable/economical | Not verifiable | No authorized 365-day probe; no service-level margin evidence. |

Findings: CT-02, CT-14, CT-16 (see [findings-and-fixes.md](findings-and-fixes.md)).
