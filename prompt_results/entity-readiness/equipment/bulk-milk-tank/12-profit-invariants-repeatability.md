# Stage 12 — Profit, invariants and repeatability

**Status: not verifiable (no fixed-seed run); invariants are wired.**
Evidence class: `source-verified` for wiring; `runtime-probed` none.

## Persistence and settlement across ticks

- `runTick` (`src/farmbench/engine/tick.ts:83`) advances the clock, runs the
  system list in fixed order (livestock before machinery), calls
  `assertSummaryInvariants` after every tick and `assertStateInvariants` when
  validation is on (`tick.ts:109-122`).
- `advanceHerdForTick` persists `tankTempC` on the herd every tick; the dairy
  cooling path is part of the livestock system; `createMachinerySystem` runs the
  Night pass (odometer, service, lay-up, cold exposure, lease repossession).
- `postLedgerEntry`/`postOnceKeyedLedgerEntry`
  (`src/farmbench/engine/ledger.ts:150+`) balance every entry; cash is recomputed
  from the ledger (`accountBalanceCents`) in the paid handlers.
- `assertStateInvariants` also runs on post-invoke state in
  `src/farmbench/runner/dispatcher.ts:1660`, so a bad tool state is rejected.
- `tankTempC` is bounded −50..100 by `assertHerdMilkingState`
  (`invariants-livestock.ts:107-109`); the tank machine flows through the
  generic machinery invariants.

## Profit accounting (source trace)

- Purchase: `equipment` debit / `cash` credit once.
- Lease: `rent` debit / `cash` credit month 1, 11 future `lease_payment`
  schedule items, expiry repossesses.
- Repair: `repairs` debit (parts+labour), `cash` credit for labour, `inventory`
  credit for yard parts, once-keyed.
- Lay-up: `repairs` debit / `cash` credit 8,500¢ once per year.
- Dump: `losses` debit / `livestock_sales` credit (net P&L zero; F-TANK-07).
- Sale: `cash` debit, `equipment` credit, `other_income`/`equipment_disposal_loss`
  balancing; auction also subtracts commission and transport.
- NAV (`scoreFarmRun` → `collectRawSums`, `scoring.ts:852-864`) sums machine
  `resaleValueCents`; leased machines carry zero, so no double counting.

## Age / year-boundary persistence

- `applyMachineOdometer` runs every phase in every ruleset
  (`machinery-system.ts:723`), resetting on service.
- `acquisitionYearIndex`/`acquisitionDay` are stamped for the tank so calendar
  age flows into `realisticResaleValueCents` and `auctionRealisedGrossCents`.
- `tankTempC` is not reset at the year boundary; it persists on the herd.
- `calibrationDays` persists across the year; a thermostat calibrated once
  lapses after 180 days.

## Repeatability / economic result

- A second-year cycle is structurally supported: the tank persists, the lease
  can be re-acquired, service/repair/lay-up can repeat.
- **No fixed-seed 365-day run was performed.** The prompt requires explicit
  operator authorization for any runtime probe; none was given. Therefore no
  profitability, terminal-state or no-harness-fault claim is made. Generic
  reference profitability is not evidence for this entity.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Invariants on tick and post-invoke | Pass | `runTick` and `dispatcher.ts:1660`. |
| Ledger balanced, integer cents | Pass | `postLedgerEntry` / once-keyed helpers. |
| NAV includes tank | Pass | `scoring.ts:862`. |
| Persist across tick/year | Pass | `tankTempC`, `calibrationDays`, acquisition age. |
| 365-day surface without harness faults | Not verifiable | No runtime probe. |
| Economic viability | Not verifiable | No fixed-seed run. |

## Finding

- **F-TANK-07 (Low):** the dump ledger pair nets to zero P&L, so the loss is
  visible but does not reduce profit.
