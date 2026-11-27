# Stage 9 — Settlement and ledger/NAV

**Stage verdict: Partially functional.** The locked cost posts exactly once at Night to `contractor_expense`/`cash`, cancellation posts only the 25% penalty, and `scoreFarmRun` reads the resulting cash. The enabling application does not charge a second contractor fee. Fractional acres break the posting invariant, and the honouring bonus is missing.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `postLedgerEntry` debits `contractor_expense`, credits cash once at `ratePerAcre×acres` | `coop-system.ts:480-492` (booking settlement); `machinery.ts:1317-1329` (immediate non-spray services) | source-verified |
| Enabling application does not charge a second contractor fee | `crop-operations.ts:510-529` posts chemistry valuation only; no contractor account in spray completion | source-verified |
| `scoreFarmRun` counts expense and crop-quality change in NAV | `scoring.ts:813` and `:635` `computeNav` read cash/ledger and growing-crop value; spray changes quality at `crop-operations.ts:530-690` | source-verified |
| `+2` honouring applied once | Immediate path only `machinery.ts:1392-1406`; spraying immediate path is rejected at `:974-993`; Night settlement has no `adjustReputation` (`coop-system.ts:402-514`) | source-verified |
| Booking/application/expense survive next tick and year boundary | Booking in `state.scheduled`, ledger postings in `state.ledger`, cash in `state.finance`; `runTick` checks invariants after each tick (`tick.ts:80`); year rollover is clock-only | source-verified |
| Cash after posting kept consistent | `coop-system.ts:493-500` sets `finance.cashCents = accountBalanceCents(ledger,'cash')`; `machinery.ts:1393-1401` same for immediate path | source-verified |
| Insufficient cash defers then expires | `coop-system.ts:425-477` (3 deferrals, then `CONTRACTOR_BOOKING_EXPIRED`) | source-verified |
| Fractional locked cost crashes posting | `machinery.ts:1130`; `coop-system.ts:419,480`; `ledger.ts:176`; `core/money.ts:22-27` | source-verified (arithmetic) |

## Full trace

**Public tool/action + exact schema.** No settlement tool: it is a Night side effect of `hire_contractor` booking. `cancel_contractor_booking` posts the penalty synchronously. `get_machinery_status` / observation expose the locked cost.

**Registration/availability predicate.** Booking requires phase M/A/E and external labour (stage 1); settlement runs at Night regardless of phase availability.

**Handler.** `settleDueContractorBookings` (`coop-system.ts:402-514`), called from `runNightDomainPasses` (`labor-system.ts:606-611`).

**Engine mutation.** `contractorBookingFieldEffect` (`:321-399`) then `postLedgerEntry` (`:480-492`) then remove scheduled item (`:500`) and append `CONTRACTOR_BOOKING_SETTLED` notice (`:501-511`). Cash is set from ledger balance (`:493-500`).

**Scheduler/Night caller.** `createLaborSystem` (`labor-system.ts:623`) composed by `createStandardSystems` (`systems.ts:157,195`) and ordered by `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`, `runTick` `:80`).

**Persisted state + invariants.** `assertStateInvariants` (`invariants.ts`) checks ledger cash vs `finance.cashCents`, scheduled id uniqueness, and integer ledger account totals (`invariants.ts:932-945`). `amountCents` on scheduled items is not integer-checked (CS-02), so a fractional booking survives until Night posting throws.

**Observation/alert.** `CONTRACTOR_BOOKING_SETTLED` / `DEFERRED` / `EXPIRED` notices are written to `state.notices` (`coop-system.ts:417-511`) and surface through `buildObservation` notices. `buildObservation` contractor view lists bookings with `amountCents` (`observe-views.ts:2372-2384`). No alert ties settlement to the application that ran.

**Ledger/NAV settlement.** One `contractor_expense` debit and `cash` credit per settled booking; cancellation posts 25% of locked cost only. `scoreFarmRun` (`scoring.ts:813`) includes cash and crop value; no separate contractor receivable is created.

**Findings:** CS-04 (High), CS-02 (Critical), CS-01 (Critical).
