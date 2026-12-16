# Findings and fixes - machinery auction

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and its caller chain. No runtime probe was executed; the seed convention is `--seed 1`.

## High

### F49-1 - Observation hammer estimate does not match settlement
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1490-1516`) estimates the hammer with `machineBookValueCents(machine)`, no acquisition date and `energyWeatherSeedForState(state)`.
- `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (`:208-233`) settles with `fullConditionValueCents(machine)`, `machineAgeYearsAt(machine, clock)` (calendar age when stamped) and the run seed.
- Effect: displayed `bookCents`, `grossEstimateCents` and `reserveMet` can all disagree with the hammer; an agent can set a reserve from a number that settlement never reproduces.
- Fix: add `auctionQuoteForMachine(...)` to `src/farmbench/engine/machinery.ts` and call it from both sites.

## Medium

### F49-2 - Auction has no time dimension
- `machinery-auction.ts:105-112` persists `listedYearIndex`/`listedDay`, but nothing reads them; `settle_machine_auction` accepts a listing created in the same phase.
- `machinery.ts#auctionRealisedGrossCents` (`:1976-1984`) keys market noise on the settlement day, so an agent can re-time settlement to redraw noise.
- Fix: key noise on listing id plus listed day and refuse settlement until `clock` is past the listed day (or an explicit auction day).

### F49-3 - Machine book value is shared across the fleet
- `machinery.ts#machineBookValueCents` (`:1902-1917`) caps basis at the whole `equipment` ledger balance; `machinery-auction.ts:265-268` passes `accountBalanceCents(state.ledger,'equipment')`.
- Effect: gain/loss on the first sale consumes the shared balance, inflating later gains; equipment credit is not per machine.
- Fix: persist per-machine carrying value or allocate the equipment balance by machine book share.

## Low

### F49-4 - Net proceeds floored at zero hides unpaid transport
- `machinery.ts#auctionSettlement` (`:2102-2107`) returns `netCents = max(0, gross - commission - transport)`; the machine is still removed when the hammer cannot cover the 15,000c transport.
- Fix: post the shortfall as an expense/obligation rather than clamping.

### F49-5 - Relist fee posted to contractor_expense
- `machinery-auction.ts:476-493` debits `contractor_expense`. Fix: use a dedicated auction/marketing fee account.

### F49-6 - `not_sold` listings invisible but slot-counted
- `observe-views.ts:1482` filters `status === 'open'`; `machinery-auction.ts:79` caps on the full `machineAuctions` array.
- Fix: include `not_sold`/`relisted` rows with their relist state.

## Passing checks (no finding)

- Reserve failure blocks settlement and posts no cash (`machinery-auction.ts:230-260`).
- `MACHINE_IN_USE` enforced at list/settle/relist (`machinery-auction.ts:57`, `:181`, `:417`).
- Lien guard enforced before sale (`machinery-auction.ts:192`, `:428`).
- Caller price args echoed as `ignoredArgs`; no price parameter exists.
- Seeded hammer is stateless and stream-isolated (`machinery.ts:1976`).
