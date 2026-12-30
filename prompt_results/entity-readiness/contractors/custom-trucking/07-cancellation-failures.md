# Stage 07 — Cancellation, penalties and failure modes

**Status:** Pass with failure-path notes. **Evidence class:** source-verified.

## Intent

- `CONTRACTOR_CANCELLATION_PCT === 0.25`; `cancellationPenaltyCents` =
  25% of the locked cost.
- Cancelling party standing drops by 3; no grain, cash or crew-days are
  minted; a cancelled hire leaves no phantom delivery receivable.
- Failure paths are specific and non-destructive: peak exhaustion, missing
  field, wrong phase, below-quote rate, CDL/axle violation on the real
  delivery, external labour disallowed, and a harness-survivable
  `RangeError` with a rebooking path.

## Evidence matrix

| Failure / check | Code + behaviour | Evidence | Class |
|---|---|---|---|
| Cancellation rate | `CONTRACTOR_CANCELLATION_PCT = 0.25` | `contractor-terms.ts` | source-verified |
| Penalty math | `Math.round(lockedCostCents * 0.25)` | `contractor-capacity.ts#cancellationPenaltyCents`, `contractorForfeitureCents` | source-verified |
| Cancel tool | `cancel_contractor_booking` (M/A/E) finds booking, posts forfeiture, removes item | `machinery.ts` | source-verified |
| Unknown booking | `UNKNOWN_BOOKING`, state unchanged | `machinery.ts` | source-verified |
| Standing on cancel | `-3` applied once in `settleBookingForfeiture` | `coop-system.ts` | source-verified |
| Cash vs payable | penalty debits `cash` if affordable; otherwise `postUncoveredObligation` to `accounts_payable` | `coop-system.ts#settleBookingForfeiture` | source-verified |
| No phantom receivable | no `receivables` posting in forfeiture; `scheduled` item removed | `coop-system.ts` | source-verified |
| Spotless re-cancel | removed item means a second cancel is `UNKNOWN_BOOKING` | `machinery.ts` | source-verified |
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` + notice + `nextAvailableWeek` | `bookContractor`, `hire-contractor.ts` | source-verified |
| Missing field | `UNKNOWN_FIELD` | `hire-contractor.ts` | source-verified |
| Wrong phase | `PHASE_NOT_ALLOWED` (dispatcher) | `dispatcher.ts`, `registry-types.ts` | source-verified |
| Below-quote | `VALIDATION_ERROR` with `quotedRatePerAcre` | `hire-contractor.ts` | source-verified |
| CDL / axle on real delivery | `REGULATORY_BLOCK` / `AXLE_FROST_LIMIT` on the delivery path | `scheduler/index.ts`, `task-assignments.ts` | source-verified |
| External labour off | `EXTERNAL_LABOR_DISABLED` + hidden tool | `dispatcher.ts`, `registry.ts` | source-verified |
| Expiry / missed window | `CONTRACTOR_BOOKING_EXPIRED` / `WINDOW_MISSED` forfeit 25% and −3 | `coop-system.ts#settleDueContractorBookings` | source-verified |
| Deferral cap | 3 deferrals then forfeiture (insufficient cash / untrafficable / no `plant_field` / frozen tile) | `coop-system.ts` | source-verified |
| Immediate trucking lot requirement | F-06: requires `lotId` + `bushels` even though no grain moves | `hire-contractor.ts` | source-verified |

## Complete trace (stage 07)

- **Public tools / actions** — `cancel_contractor_booking`
  (`action: cancel_booking`, `phase: M/A/E`), `hire_contractor`, and the Night
  settlement (no direct tool).
- **Exact schema** — `cancel_contractor_booking` admits
  `bookingId`/`booking_id`/`id`. `hire_contractor` schema in stage 01.
- **Registration / availability** — both are in `EXTERNAL_LABOR_GATED_TOOLS`;
  phase `M/A/E`; `hire_contractor` has `available: externalLaborAllowed`.
- **Handler** —
  - `machinery.ts` cancel handler: validates booking exists and kind is
    `contractor_booking`; computes `lockedCostCents`; calls
    `settleBookingForfeiture`; returns `penaltyCents`, `cancellationPct`.
  - `hireContractorToolEntry`: returns specific codes for every failure listed
    in the matrix; refusal notices via `withContractorRefusalNotice`.
  - `settleDueContractorBookings` (Night): expires stale/window-missed
    bookings, defers unaffordable/untrafficable ones, and forfeits after 3
    deferrals.
- **Engine mutation** — `settleBookingForfeiture` posts the penalty and
  `adjustReputation(..., -3)`; removes the scheduled item; adds a
  `CONTRACTOR_BOOKING_FORFEITED` notice.
- **Scheduler/Night caller** — `labor-system.ts#runNightDomainPasses` calls
  `settleDueContractorBookings`; tick ordering is in `tick.ts#runTick`.
- **Persisted state / invariants** — scheduled list shrinks; reputation record
  persists; invariant hub accepts the resulting state (no scheduled row).
- **Observation / alert** — settlement/forfeiture notices carry
  `enablingTool: 'haul_load'` (via `contractorServiceEnablingTool`) and the
  penalty amount; no trucking-specific alert row (F-03).
- **Ledger / NAV** — penalty is one balanced `contractor_expense`/`cash` (or
  `accounts_payable`) posting; NAV reconciles (stage 09).
- **Exact source symbols** — `CONTRACTOR_CANCELLATION_PCT`,
  `cancellationPenaltyCents`, `cancellationPenaltyFromCostCents`,
  `settleBookingForfeiture`, `settleDueContractorBookings`,
  `cancel_contractor_booking`, `withContractorRefusalNotice`.

## Notes

- `settleBookingForfeiture` posts a `CONTRACTOR_BOOKING_FORFEITED` notice even
  when the penalty is zero (e.g. a 0-cost item cannot occur because
  `assertScheduledItems` requires positive `amountCents`).
- Standing loss on a lapse and on an explicit cancel are the same −3, applied
  once because the scheduled item is removed.
