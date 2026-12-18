# Stage 6 — Cost settlement

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks).

**Stage verdict: Partially functional.** Contractor bookings have a real immediate/deferred split, a single Night settler, capacity release, deferral, forfeiture and standing effects. But the immediate contractor path can mint duplicate lot ids (HLF-01), custom-crew charges never settle through Night and double up with flower cut labour (HLF-07), next-year bookings are not debited from the pool (HLF-08), and the harvest-summary recap omits contractor/crew fees (HLF-15).

## Evidence matrix

| Gate | Status | Evidence class | Source symbols | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass | source-verified | `hireContractorToolEntry`, `cancel_contractor_booking`, `harvestLogisticsToolEntries` | Cash-moving actions are registered. |
| Reachable | Pass | source-verified | `externalLaborAllowed` | Contractor path hidden only when external labour is disabled. |
| Executed | Pass | source-verified | `bookCustomCrew`, `hireContractorToolEntry`, `settleDueContractorBookings` | Ledger postings go through `postLedgerEntry`, which rejects unbalanced entries. |
| Effective | Partial | source-verified | `settleDueContractorBookings`, `contractorBookingFieldEffect`, `settleBookingForfeiture` | Deferred items are paid and consumed; but the immediate harvest path reuses a fixed order id, and crew booking has no Night life. |
| Observable / recoverable | Pass | source-driven | `CONTRACTOR_*` notices, `observe-alerts.ts` contractor rows | Deferred, expired, window-missed, settled and forfeited bookings each emit a notice; cancellation is a tool. |
| Settled / durable | Partial | source-verified | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | One Night caller; cash and standing post once per item. Duplicate-lot risk undermines durability. |
| Repeatable / economical | Partial | source-verified | `settleBookingForfeiture`; `MAX_CUSTOM_CREWS` | Contractor path repeatable; crew path capped at 8 lifetime bookings. |

## Complete trace

| Aspect | Trace |
| --- | --- |
| Public tool/action and exact schema | `hire_contractor` (`service`/`operation`, `field_id`, `acres`, `start_day`, `end_day`, `book_only`, `cancellation_pct`, `rateCentsPerAcre`); `cancel_contractor_booking` (`booking_id`); `manage_harvest` action `crew` (`crew_id`, `crop_id`, plus unexported `startDay`/`days`/`acres`). |
| Registration / availability predicate | `hireContractorToolEntry` (order 72, `available: externalLaborAllowed`); `cancel_contractor_booking` (72.5); `harvestLogisticsToolEntries` (115.1, no predicate). |
| Handler | `hireContractorToolEntry.invoke`; the cancel handler in `machinery.ts`; `harvestLogisticsToolEntries` → `bookCustomCrew`. |
| Engine mutation | Contractors: scheduled item append / removal, `postLedgerEntry`, `finance.cashCents`, notices, reputation, field effects (`applyCropWorkOrderCompletion`, `applySprayWorkOrder`, `applyFieldOperationCompletion`, `contractorTileInstallEffect`). Crew: `postLedgerEntry` + `finance.cashCents` + `harvestLogistics.crews`. |
| Scheduler / Night caller | `settleDueContractorBookings` from `runNightDomainPasses` (labor system Night pass). No Night caller for crew bookings. |
| Persisted state and invariants | `scheduled` `contractor_booking` rows (amount, quantity crew-days, `contractorSpec`, `effectKind`, `dueYearIndex`), `programsState.funds` deferral counters, notices, reputation, `harvestLogistics.crews`. |
| Observation / alert | Contractor deadline/alert rows in `observe-alerts.ts` with cancellation penalty and enabling tools; `manage_harvest status` lists crews and their stored cost. |
| Ledger / NAV settlement | Crew: immediate `contractor_expense`/`cash`. Contractor: at Night `contractor_expense` (or `structures` for tiling)/`cash`; cancellation/forfeiture 25% penalty (cash or `accounts_payable`); harvest inventory enters NAV. Both reduce profit; only the harvest side adds an asset. |
| Exact source symbols | `bookCustomCrew`, `CUSTOM_CREW_COST_CENTS_PER_DAY`, `settleDueContractorBookings`, `settleBookingForfeiture`, `contractorBookingFieldEffect`, `deferUnharvestedContractorBooking`, `deferAwaitingEnablement`, `cancellationPenaltyFromCostCents`, `CONTRACTOR_CANCELLATION_PCT`. |
| Evidence class | source-verified. |

## Settlement paths

| Path | When cash moves | Once-key / guard | Release |
| --- | --- | --- | --- |
| `manage_harvest crew` | Immediately in the tool | Dispatcher call id only | None (record persists) |
| `hire_contractor` immediate | Immediately in the tool | Ledger post; synthetic order id is **not** unique (HLF-01) | Contractor work order appended complete |
| `hire_contractor` booked | At the due Night | Notice id guard + item removal | Capacity item removed; deferral counters in `programsState.funds` |
| Cancel booked | Immediately in the tool (25%) | Item removal in `settleBookingForfeiture` | Capacity released |
| Forfeit at Night | Night (cash or AP) | Item removal + `NOTICE-CONTRACTOR-FORFEIT-<id>` | Capacity released |

## Duplicate-charge check

- **Owned machine fuel/wear:** none. The contractor path explicitly does not wear or fuel an owned machine, and the appended contractor order has `machineId: null`.
- **Crew charge:** duplicated for flower harvests. `bookCustomCrew` charges `max(45,000 × days, costCentsPerAcre × acres)`; `applyFlowerHarvestCompletion` separately posts `costCentsPerAcre × field.acres / max(0.5, bookedHoursFactor)` as cut labour from the same requirement, with no offset (HLF-07).
- **Contractor charge:** the immediate path posts once; the booked path posts once at settlement. No double post was found. The immediate path's fixed synthetic order id does, however, make a second harvest's lot id collide (HLF-01).

## Reconciliation to NAV

`contractor_expense` is an expense account, so each fee lowers equity one-for-one. Harvested lots enter `inventory` at their value, so a contractor harvest trades cash for an asset at the engine's lot value. Straw and cart records enter neither the ledger nor NAV. The harvest-summary recap computes `netCents = revenueCents − costCents` from the lot value and stand/repair costs only; it does not include the contractor fee or crew booking, so the recap cannot be reconciled to the ledger for those fields (HLF-15).
