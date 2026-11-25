# Stage 1 — Orientation (flex crop-share farmer)

## Stage verdict

**Functional.** All four read tools exist, are provider-visible and expose structures, rent, installments, notice/renewal days, auction windows and obligations before deadlines.

## Scope

`get_lease_status`, `get_land_auctions`, `get_observation`, `get_upcoming_obligations`; verify structures, annual rent, installments, notice/renewal days, scheduled shares, auction windows and renegotiation requests are visible before deadlines.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `get_lease_status` phase `*` in `src/farmbench/tools/registry/leases.ts#leasesToolEntries:911`; `get_land_auctions` in `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries:122`; `get_upcoming_obligations` in `src/farmbench/tools/registry/finance.ts#financeToolEntries:663` | source-verified |
| Provider schema / aliases | Read-only closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | Status returns agreements; obligations wall via `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | source-verified |
| Persisted state / invariants | `state.leases.agreements`, `state.scheduled` crop-share items, `programsState` notice keys; `assertStateInvariants` | source-verified |
| Observation | `src/farmbench/engine/observe-alerts.ts` publishes lease notices and deadlines; `src/farmbench/engine/observe.ts#buildObservation` carries cash-flow payables | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` and `scoreFarmRun` read rent obligations | source-verified |

## Positive path

The agent can read each agreement's `structure`, `annualRentCents`, `installments`, `noticeDay`/`renewalDay`, plus scheduled crop-share items and the payable wall, and can see auction lots and renegotiation requests before acting.

## Negative / guard path

Flex/crop-share agreements are excluded from the ordinary rent wall (`payableLeaseInstallmentCents` returns 0 for those structures), so scheduled share items are the only payable signal for them.

## Citations

`src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`, `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`, `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
