# Stage 1 — Orientation

The agent needs auction lots, reserve guidance and hammer estimates before listing. `buildObservation` now publishes a dedicated `sales.auctions` slice — a major improvement over v1 — but the estimate is computed with a different RNG seed and book basis than the settlement that will actually run.

## What works

- `SalesObservation.auctions` declares machine listings with `reserveCents`, `bookCents`, `grossEstimateCents`, `reserveMet` and `enablingTool:'settle_machine_auction'` (`src/farmbench/engine/observe.ts:657-668`), attached via `salesView` at `:1216,1249`.
- `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:482-519`) projects open `state.machineAuctions` listings, computes a hammer with `auctionHammerWithReserve` (`:499-508`) and returns `reserveMet` plus `enablingTool` (`:514-517`).
- `get_machinery_status` exposes condition, hours, resale, full-condition basis and estimated age (`tools/registry/machinery.ts:239-300`), so the hammer inputs are individually visible even though the aggregate estimate is imperfect.
- `list_machine_auction`'s description states the formula and the reserve-failure/relist behaviour (`machinery-auction.ts:33-34`). [[lat.md/events-markets#Events]]

## What is broken or missing for an AI agent

- **Wrong seed in the estimate.** `observe-views.ts:491` calls `energyWeatherSeedForState(state)`, which returns a `canonicalHash` of climate regime + field ids because no source assigns `runConfig.weatherSeed` (`diversified-enterprises.ts:117-129`). Settlement draws on `context.seed` (the run seed; `machinery-auction.ts:174-175`, `dispatcher.ts:553`). The ±10% noise component of `grossEstimateCents` therefore differs from the realized hammer.
- **Wrong book basis in the estimate.** Observation uses `machineBookValueCents(machine)` (`:497-498`) while settlement uses `fullConditionValueCents(machine)` (`machinery-auction.ts:179`); for a used machine bought with options these differ.
- **Failed listings are invisible.** The slice filters only `status === 'open'` (`observe-views.ts:483`); a `not_sold` listing that needs relist never appears, so the agent gets no `enablingTool:'relist_machine_auction'` prompt after a reserve failure.

## How to fix

- Pass the run seed into `buildObservation` (e.g. `options.seed`) and use it for the hammer estimate, or have settlement use `energyWeatherSeedForState(state)` so both derive from the same coordinate.
- Use `fullConditionValueCents(machine)` as the observation book basis, matching settlement.
- Include `not_sold`/`relisted` listings in the slice with a `NEEDS_RELIST` alert carrying `enablingTool:'relist_machine_auction'`.

## Evidence

Source-verified: `observe.ts:657-668,1216,1249`; `observe-views.ts:482-519`; `diversified-enterprises.ts:117-129`; `machinery-auction.ts:174-179`; `dispatcher.ts:553`; `tools/registry/machinery.ts:239-300`. Runtime probe unavailable (F-07).
