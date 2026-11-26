# Stage 9 — Settlement and ledger/NAV (§3.9)

**Stage verdict: Partially functional. Single `contractor_expense`/cash posting at Night is source-verified; honouring does not post a second time at `plant_field`, but expense can post with no stand and the full-cost charge is not protected against an uncaught field-effect throw. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| `postLedgerEntry` debits `contractor_expense` and credits `cash` once per booking | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (480–492); notice-id dedupe at 417–418; `src/farmbench/engine/ledger.ts#postLedgerEntry` (132–191) | source-verified | Settled | pass |
| Cash synced from ledger after posting | `coop-system.ts` (493–499) uses `accountBalanceCents(ledger,'cash')`; `ledger.ts#accountBalanceCents` (194–211) | source-verified | Settled | pass |
| Enabling planting does not charge a second contractor fee | `registry-work-order-planting.ts#createPlantingWorkOrder` (272–381) posts seed only; no contractor posting | source-verified | Settled | pass |
| `scoreFarmRun` counts expense and stand/seed drawdown in NAV | `src/farmbench/engine/scoring.ts#defaultPricers` (148–156), `nav` cash at 508, `#cropAssetValues` (951–962), inventory bucket; `state/finance.cashCents` | source-verified | Settled | pass |
| +2 honouring applied once | Only immediate non-plant path: `machinery.ts` (1392–1406). Booked plant path: no `adjustReputation` in `coop-system.ts#settleDueContractorBookings` | source-verified | Settled | **fail (CP-04)** |
| Booking/stand/expense/reputation survive next tick and year boundary | `state.scheduled` persists until Night settlement; `reputation.counterparties.contractor` persists in state (`reputation.ts#adjustReputation` 142–150); `field.cropStand` persists; `runTick` calls `assertStateInvariants` (`tick.ts` 80–106). `dueYearIndex` set from `startDay` (`machinery.ts` 1131–1134) | source-verified | Settled / durable | pass with CP-11 year-blind drawdown caveat |
| Full cost charged with no stand when effect inputs are absent | `coop-system.ts` (365–366 no-op, 479 charge) | source-verified | Effective / Settled | **fail (CP-01)** |
| Uncaught throw can bypass settlement entirely | `coop-system.ts` (479, no try/catch) → `crop-completion.ts#applyPlantCompletion` throws TypeError (458, 464, 475, 485) → `tick.ts#runTick` (99–104) has no handler | source-verified | Settled / repeatable | **fail (CP-02)** |
| Fractional `acres` → fractional `amountCents` → ledger throw | `machinery.ts` (1003, 1130) → `ledger.ts#validateEntries` (402–406); immediate path `machinery.ts` (1213, 1317–1329) | source-verified | Settled / repeatable | **fail (CP-03)** |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` booked (`startDay`/`bookOnly`, `rateCentsPerAcre`); `cancel_contractor_booking`; `plant_field`. No settlement tool — settlement is automatic at Night.
- **Registration / availability predicate.** `machinery.ts#machineryToolEntries` (180); `registry.ts#availableToolsForState` (498–517).
- **Handler.** `machinery.ts#hire_contractor.invoke` booked branch (1016–1190) creates the liability; immediate branch posts expense (1317–1329) and +2 (1392–1406); `cancel_contractor_booking` posts penalty (1459–1475).
- **Engine mutation.** Night: `coop-system.ts#settleDueContractorBookings` (402–515) — due filter (409–414), expiry/deferral (421–478), field effect (479), ledger post (480–492), cash sync + item removal (493–500), notice (501–511).
- **Scheduler / Night caller.** `labor-system.ts#runNightDomainPasses` (582–614) calls settlement at 606–611; `systems.ts` (195–197) supplies catalog; `tick.ts#runTick` (80–106) runs and invariant-checks.
- **Persisted state + invariants.** `scheduled` booking carries locked cost; ledger postings are append-only with sequential ids (`ledger.ts` 181–190); `assertLedgerBalanced` (`ledger.ts` 214–...) and global `assertStateInvariants` (`state/invariants.ts`) run on the tick.
- **Observation / alert.** `CONTRACTOR_BOOKING_SETTLED`/`DEFERRED`/`EXPIRED` notices (`coop-system.ts` 417, 464–474, 434–444); booking in `observe.ts#Observation.contractor` (1503–1513); no honouring notice with reputation delta.
- **Ledger / NAV settlement.** Accounts `contractor_expense`, `cash` (`ledger.ts#CHART_OF_ACCOUNTS` 90); scoring NAV cash (`scoring.ts` 508), crop value (951–962), inventory; reputation deliberately not valued (`reputation.ts` 1–8).
- **Exact source symbols.** `coop-system.ts#settleDueContractorBookings`, `#contractorBookingFieldEffect`; `machinery.ts#hire_contractor`, `#cancel_contractor_booking`; `ledger.ts#postLedgerEntry`, `#validateEntries`, `#accountBalanceCents`; `scoring.ts#scoreFarmRun`, `#defaultPricers`; `tick.ts#runTick`.

## Findings

CP-01, CP-02, CP-03, CP-04, CP-11. Runtime not re-probed.
