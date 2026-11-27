# Stage 4 — First booking

## Question

Does `bookContractor` commit a reservation and deduct crew days from the shared pool, with a quoted rate and a locked cancellation penalty?

## Intended contract (docs)

`lat.md/machinery-labor.md#Contractor capacity` (45–47): "`bookContractor` reserves crew days against `contractorPoolCrewDays`, `contractorQuotedRateCents` quotes the job, and `applyContractorBookings` posts the bookings." `lat.md/finance.md#Ledger` (7–11) requires every money movement to be a balanced posting. `lat.md/state-seams.md#Field and records` (9–11) places scheduled obligations in operational state.

## What works

- Probe 2's first spec'd booking (`hire_contractor` with `service: 'tiling'`, `field_id: 'F-001'`, `acres: 10`, `startDay: 15`, `endDay: 22`) returned `OK`, `crewDays: 1`, `weekIndex: 2`, `bookingId: CONTRACTOR-tiling-15-1`, `lockedCostCents: 12000`, `penaltyCents: 3000`, `cancellationPct: 0.25`, and appended exactly one `contractor_booking` to `state.scheduled` (`drawnAfter: 1`).
- `bookContractor` rejects rather than silently shrinking: `contractor-capacity.ts:283-300` only returns `ok: true` when `crewDays <= availableCrewDays`; otherwise it returns the published `CONTRACTOR_UNAVAILABLE` code (`toolStatusForCode` maps it to `rejected`, per `lat.md/error-model.md#Tool result codes`).
- The rate is engine-derived from remaining capacity: probe 2's B2 and B3 quoted `lockedCostCents` 12150 and 12600 as capacity fell (90.91% and 81.82%), consistent with `contractorQuotedRateCents` rising with scarcity; a caller cannot simply pay more to create crews (`contractor-capacity.ts:258-264`).

## What is broken or missing for an AI agent

- **`bookContractor` itself is pure and mutates no pool.** `contractor-capacity.ts#bookContractor:265-318` reads a quote, returns an `ok` result, and never writes state. The only "reservation" is the `contractor_booking` scheduled item constructed by the tool handler at `machinery.ts:1067-1082`. `lat.md/machinery-labor.md#Contractor capacity`'s wording "reserves crew days against `contractorPoolCrewDays`" therefore oversells a pure checker.
- **The first booking holds no cash and posts no ledger.** Probe 4 recorded `ledger.postings.length: 1` and `cashCents: 10_000_000` both before and after booking, while `lockedCostCents` was 48000. The booking is an unbacked scheduled item, not a locked commitment, so the agent's NAV/cash view cannot reflect that capacity was bought.
- **`booking.cancellationPenaltyCents` is dead data.** `contractor-capacity.ts:296` computes `cancellationPenaltyCents(rateCents, crewDays)` into `ContractorBooking` (interface field at 191–199), but no production caller reads it. `hire_contractor` charges `cancellationPenaltyFromCostCents(lockedCostCents)` instead (`machinery.ts:1105-1106`, `:1369`). A caller reading the `bookContractor` result would see a penalty that is not the one later charged.
- **The reported `remainingCapacityPct` is pre-booking.** Probe 2's B1 returned `remainingCapacityPct: 100` even though it drew the first crew day; the value is computed from `contractorContext(state, ...)` before the new booking is appended (`machinery.ts:1100-1103`). An agent that books repeatedly sees each success quote the availability *before* its own action.

## Fix

1. Post a balanced ledger entry (or an explicit escrow/receivable seam) for `lockedCostCents` when a spec'd booking is created, and reverse it on cancellation; keep `finance.cashCents` derived from the ledger as `lat.md/finance.md#Ledger` requires.
2. Have the tool return the *post-booking* adjusted remaining percentage, recomputed from the state after the scheduled item is appended.
3. Delete the unused `ContractorBooking.cancellationPenaltyCents` field or make `cancel_contractor_booking` charge exactly that stored value, so the published and charged penalties cannot diverge.

## Evidence citations

`src/farmbench/engine/contractor-capacity.ts#bookContractor:265-318`, `#ContractorBooking:191-199`, `:296`; `src/farmbench/tools/registry/machinery.ts#hire_contractor:934-1108`, booking item at `:1067-1082`, post-booking fields at `:1084-1107`; `--seed 1` probe fields `bookingSequence[0]`, `afterBook`, `probe4.before`, `probe4.afterBook`.
