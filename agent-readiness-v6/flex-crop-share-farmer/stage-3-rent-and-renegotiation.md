# Stage 3 — Rent and renegotiation (flex crop-share farmer)

## Stage verdict

**Functional.** Day-1/day-215 installments, flex/crop-share exclusion from ordinary rent, accepted/refused offers, parcel rent synchronization and shortfall detection are live and wired.

## Scope

`request_rent_renegotiation`, `leaseRentNight`, `payableLeaseInstallmentCents`; day-1/day-215 installments, flex/crop-share exclusion, offers, parcel synchronization, improvement compensation and shortfall handling.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `request_rent_renegotiation` lives in `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries:567` (public name verified), M/A/E | source-verified |
| Provider schema / aliases | Requires lease id; offer terms passed to engine | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | Delegates to `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent` | source-verified |
| Engine mutation | `payableLeaseInstallmentCents` returns 0 for flex/crop_share; `leaseRentNight` posts `rent`/`cash` on days 1/215 and records a `lease_rent` shortfall candidate | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` via `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | `agreement.installments`, `renewalYearIndex`, parcel `annualRentCents`; `assertStateInvariants` | source-verified |
| Observation | `get_upcoming_obligations`, `get_lease_status` | source-verified |
| Ledger / NAV / scoring | Balanced posting; `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | source-verified |

## Positive path

Fixed leases post each installment on day 1 and 215; flex/crop-share leases post no ordinary rent and settle through scheduled shares. A renegotiation offer updates agreement and parcel rent, and insufficient cash produces a `lease_rent` shortfall candidate rather than an unbalanced ledger.

## Negative / guard path

Terminated agreements skip rent; non-integer or non-positive installments are skipped. `leaseImprovementCompensationCents` and `leaseEarlyTerminationCents` exist but have no callers (F3-80-5), so improvement compensation is not actually applied.

## Citations

`src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`, `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents`, `src/farmbench/engine/lease-engine.ts#leaseRentDueToday`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/lease-engine.ts#leaseImprovementCompensationCents`, `src/farmbench/engine/lease-engine.ts#leaseEarlyTerminationCents`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F3-80-5 — Medium — improvement compensation and early-termination refund helpers are dead; wire them into the renegotiation/termination handler or remove them from the advertised surface.
