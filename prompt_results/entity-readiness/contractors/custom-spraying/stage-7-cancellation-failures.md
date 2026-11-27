# Stage 7 — Cancellation, penalties, and failure modes

**Stage verdict: Partially functional.** The 25% penalty, −3 standing, non-destructive refusal codes and specific failure messages are implemented. Guard paths fail safely in source, except the fractional-acres crash and the missing `+2` honouring path; the schema gap prevents a conformant provider from reaching most guards in the first place.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | `contractor-capacity.ts:71`; alias `coop-system.ts:233` | source-verified |
| Penalty = 25% of locked cost | `contractor-capacity.ts:343-354` (`rate*crewDays*0.25`), `:359-363` wrapper; `machinery.ts:1451` `cancellationPenaltyFromCostCents(item.amountCents)` | source-verified |
| Cancelling drops standing by 3 | `machinery.ts:1477-1492` `adjustReputation(...,-3,'contractor booking cancelled')` | source-verified |
| No chemical effect / crew-days minted on cancel | `machinery.ts:1477-1488` only removes scheduled item and posts penalty | source-verified |
| Peak exhaustion → `CONTRACTOR_UNAVAILABLE` | `contractor-capacity.ts:283-317`; `machinery.ts:1100-1110,1201-1210` | source-verified |
| Missing field → `UNKNOWN_FIELD` | `machinery.ts:994-997` | source-verified |
| Wrong phase blocked | `machinery.ts:891`, `registry.ts:498-517` | source-verified |
| Below-quote rate → `VALIDATION_ERROR` | `machinery.ts:1115-1129` | source-verified |
| Immediate use → `ENABLING_TOOL_REQUIRED` | `machinery.ts:974-993` | source-verified |
| Label/PHI/pollinator rejection at enabling step | Normal `spray_field` only (`registry-work-orders.ts:1108-1127`); night contractor path ungated (CS-01) | source-verified |
| External labour disallowed → hidden + dispatcher rejection | `registry.ts:510`, `dispatcher.ts:966-979`, `tool-codes.ts:95-100` | source-verified |
| Harness-survivable retry/rebook | Refusals return unchanged state (`rejected` status); `nextAvailableWeek` offered (`machinery.ts:1104-1108`); 3-day deferral then expiry (`coop-system.ts:425-477`) | source-verified |
| Fractional acres crashes harness | CS-02 | source-verified (arithmetic) |

## Full trace

**Public tool/action + exact schema.** `cancel_contractor_booking` (`machinery.ts:1428-1505`) action `cancel_booking`, phase M/A/E; `bookingId|booking_id|id` (schema alias `booking_id→bookingId` is **not** in `TOOL_ARG_ALIASES`, `registry-types.ts:206-245`, but the handler reads all three directly at `:1439`).

**Registration/availability predicate.** Single registration order 72.5 (`machinery.ts:1429`); phase M/A/E. No external-labour gate on cancellation.

**Handler.** `machinery.ts:1437-1503`: lookup `:1440-1449`, penalty `:1450-1458`, ledger `:1459-1475`, state update and −3 reputation `:1476-1499`, non-destructive `UNKNOWN_BOOKING` `:1443-1449`.

**Engine mutation.** Removes exactly one scheduled item by index (`machinery.ts:1485-1487`); debits `contractor_expense`, credits cash; writes reputation record. No field, inventory or work-order mutation.

**Scheduler/Night caller.** Cancellation is synchronous; Night settlement excludes removed items (`coop-system.ts:409-414` filters current `state.scheduled`).

**Persisted state + invariants.** Ledger balance and `finance.cashCents` kept in sync (`machinery.ts:1480-1484` uses `state.finance.cashCents - penaltyCents` and posts the same amount); `assertStateInvariants` checks ledger cash equality. Booking id uniqueness via `nextSequenceNumber`-style loop (`machinery.ts:1135-1143`).

**Observation/alert.** Cancellation returns `lockedCostCents`, `penaltyCents`, `cancellationPct`, `service`, `fieldId` (`machinery.ts:1494-1501`). No notice emitted; `buildObservation` bookings view drops cancelled items naturally (stage 11).

**Ledger/NAV settlement.** Penalty posts once. Full locked cost is never charged for a cancelled booking. NAV decreases by the penalty through cash; no receivable remains.

**Findings:** CS-02 (Critical), CS-03 (High), CS-04 (High), CS-09 (Medium).
