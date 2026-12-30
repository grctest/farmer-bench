# Stage 07 — Cancellation, penalties and failure modes

**Stage verdict:** Functional (source-verified) for the cancellation and refusal
contracts; the swath/rain failure gate lives on `manage_forage`, not on the
recorded-only hire (CB-AUD-05).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `cancel_contractor_booking` (`phase:'M/A/E'`, domain machinery) and `hire_contractor` refusal codes; `CONTRACTOR_CANCELLATION_PCT` and `CONTRACTOR_BOOKING_CANCEL_STANDING` in `src/farmbench/engine/contractor-terms.ts`. | source-verified |
| Reachable | A locked `contractor_booking` is required; `UNKNOWN_BOOKING` otherwise; `externalLaborAllowed` hides cancel/hire; phase M/A/E. | source-verified |
| Executed | `cancel_contractor_booking` → `src/farmbench/engine/coop-system.ts#settleBookingForfeiture`; Night expiry uses the same function. | source-verified |
| Effective | `contractorForfeitureCents = Math.round(lockedCost × 0.25)`; `settleBookingForfeiture` debits `contractor_expense`/credits `cash` when affordable, else `postUncoveredObligation`; removes the scheduled item; `adjustReputation(COUNTERPARTY.contractor, −3)`; posts `CONTRACTOR_BOOKING_FORFEITED`. | source-verified |
| Observable | Response includes `bookingId`, `service`, `fieldId`, `lockedCostCents`, `penaltyCents`, `cancellationPct: 0.25`; a notice names the enabling tool (`manage_forage` for baling). | source-verified |
| Recoverable | A second cancel returns `UNKNOWN_BOOKING`; no double charge. A missing/expired booking cannot be mutated. | source-verified |
| Settled | Cash is debited once; unpaid penalty becomes a liability; standing is applied once. No feed/inventory is created. | source-verified |

## Cancellation trace

1. `cancel_contractor_booking` (`src/farmbench/tools/registry/machinery.ts`
   lines ~2118–2160):
   - finds the scheduled item by `bookingId` with
     `item.kind === 'contractor_booking'`; absent → `UNKNOWN_BOOKING`
   - calls `settleBookingForfeiture(state, item, state.clock,
     'Contractor booking <id> cancelled')`.
2. `settleBookingForfeiture` (coop-system.ts):
   - `penaltyCents = contractorBookingCancellationCents(item.amountCents ?? 0)`
     → 25% of the locked cost (`contractorForfeitureCents`)
   - affordable: balanced ledger `contractor_expense` debit / `cash` credit;
     not affordable: `postUncoveredObligation(..., 'contractor_expense')`
   - removes the item from `scheduled`; appends a
     `NOTICE-CONTRACTOR-FORFEIT-<id>` with `CONTRACTOR_BOOKING_FORFEITED`
     and `enablingTool` resolved by `contractorServiceEnablingTool`
   - applies `CONTRACTOR_BOOKING_CANCEL_STANDING = −3` through
     `adjustReputation`.
3. Expiry path (`settleDueContractorBookings`):
   - `now − dueStamp > 7` → forfeiture, `CONTRACTOR_BOOKING_EXPIRED`;
   - insufficient cash with 3 deferrals → forfeiture;
   - `specEndDay` passed (`now > dueYear*365 + min(365, specEndDay)`) →
     forfeiture, `CONTRACTOR_BOOKING_WINDOW_MISSED`;
   - the `NOTICE-CONTRACTOR-BOOKING-<id>` guard prevents a second settlement
     of the same item across Night ticks.

## Specific failure paths

| Path | Code | State effect | Evidence |
|---|---|---|---|
| Peak exhaustion / 0% pool | `CONTRACTOR_UNAVAILABLE` | no booking; notice; `nextAvailableWeek` when one exists | source-verified |
| Multi-week window shortage | `CONTRACTOR_UNAVAILABLE` | no booking; `neededCrewDays`/`availableCrewDays` | source-verified |
| Missing field | `UNKNOWN_FIELD` | no mutation | source-verified |
| Wrong phase (night) | `PHASE_NOT_ALLOWED` | dispatcher refusal | source-verified |
| Below-quote offer | `VALIDATION_ERROR` | no mutation, `quotedRatePerAcre` | source-verified |
| External labour disabled | `EXTERNAL_LABOR_DISABLED` (`EXTERNAL_LABOR_GATED_TOOLS`) + hidden tool | no mutation | source-verified |
| Rain-ruined swath | `PREREQUISITE` / `WET_BALING_COMBUSTION_RISK` on `baleForage` | windrow retained; no lot/cash | source-verified |
| Direct engine 0% rate | `RangeError('CONTRACTOR_UNAVAILABLE')` from `contractorRate` | caller-preempted in tool paths | source-verified |
| Fractional acres | `VALIDATION_ERROR` | no mutation | source-verified |
| Cancelled booking | `OK`, 25% penalty, −3 standing, item removed | no feed; cash/payable posted once | source-verified |

## Phantom feed check

- `settleBookingForfeiture` touches only `ledger`, `finance`, `scheduled`,
  `notices`, `reputation`.
- `settleDueContractorBookings` for baling takes the recorded-only branch and
  does not call `contractorBookingFieldEffect`'s trial/field branches.
- `hire_contractor` for baling has no branch that calls `baleForage` or
  `applyFieldOperationCompletion`.
- **Result:** a cancelled baling hire cannot leave phantom hay inventory.

## Findings escalated

- CB-AUD-05 (Medium): the baling hire does not expose/swath-check the curing
  window; the only swath failure gate is on the farmer's `manage_forage` path.
- CB-AUD-04 (Medium): a settled (honoured) booking releases its crew-day
  reservation for the rest of the week.
