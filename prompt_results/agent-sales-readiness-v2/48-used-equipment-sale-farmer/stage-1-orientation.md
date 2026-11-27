# Stage 1 — Orientation

The agent needs machine condition, book value and resale estimate before deciding to sell. The public surface improved substantially since v1: `get_machinery_status` and the `sales.assetSales` slice now expose quote, book, condition, hours, full-condition basis and estimated age. The gap is that the observation's asset quote is the sale quote, while NAV uses a different basis (Stage 7).

## What works

- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:239-300`) returns `condition`, `engineHours`, `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears` and `conditionAtResaleCents` for every machine (`:242-299`).
- `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:310`) publishes `assetSales.machines` with `quoteCents = machineSaleQuoteCents(machine)`, `bookCents = machineBookValueCents(machine)` and `enablingTool:'sell_machine'` (`:810-822`), attached via `salesView` (`observe.ts:1216,1249`).
- `get_action_capacity` and the four-phase clock remain live; `sell_machine` is phase M/A/E (`tools/registry/machinery.ts:511-514`). [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]

## What is broken or missing for an AI agent

- **No full-condition basis in `buildObservation` itself.** `infrastructureView.machines` still exposes only `coldStartRiskPct`, `laidUp`, `freezing` and `mudWorkHours` (`observe-views.ts:1075-1084`); the valuation numbers live in the separate `sales.assetSales` slice and the status tool.
- **No gain/loss preview.** Observation shows quote and book but not the commission/transport net or the gain/loss that will be posted; the agent must compute `auctionSettlement` itself from undocumented constants.
- **`get_machinery_status` is not dry-run-wrapped**; only the machinery domain wrapper applies `dry_run` to mutation tools (`registry.ts:370-376,396`), so read-only previews must use the plain tool.

## How to fix

- Fold `condition`, `engineHours`, `resaleValueCents`, `fullConditionValueCents` and `estimatedAgeYears` into `infrastructureView.machines` so a single observation read is sufficient.
- Add `netProceedsCents`, `expectedGainCents` and `expectedLossCents` to `assetSales.machines`, computed from `auctionSettlement` and `machineBookValueCents`.

## Evidence

Source-verified: `tools/registry/machinery.ts:239-300,511-514`; `observe-views.ts:810-822,1075-1084`; `observe.ts:1216,1249`; `registry.ts:370-376,396`. Runtime probe unavailable (F-08).
